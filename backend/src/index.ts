import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import {
  createRoom,
  joinRoom,
  leaveRoom,
  startGame,
  restartGame,
  getRoom,
  relinkPlayer
} from './game/gameManager';
import { getGameModule } from './platform/registry';
import { RoomSettings, GameState } from './game/types';
import { ReconnectRegistry } from './realtime/reconnect';
import { pushLog } from './utils/helpers';

const reconnectRegistry = new ReconnectRegistry();
const GRACE_MS = 60_000;

// Quản lý đồng hồ lượt (auto-pass) & reconnect
const turnTimers = new Map<string, ReturnType<typeof setTimeout>>();
const graceTimers = new Map<string, ReturnType<typeof setTimeout>>();
const socketToToken = new Map<string, string>();

/** roomCode -> số dòng log đã broadcast cho phòng đó. */
const logCursor = new Map<string, number>();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.send({ status: 'OK', message: 'Monopoly game backend is running.' });
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*', // Cho phép mọi nguồn kết nối (thuận tiện chạy dev)
    methods: ['GET', 'POST']
  }
});

// Đặt/đặt-lại đồng hồ lượt cho phòng; hết giờ thì hỏi module xử lý (nếu trạng thái đơn giản).
function armTurnTimer(roomCode: string) {
  const code = roomCode.toUpperCase();
  const old = turnTimers.get(code);
  if (old) { clearTimeout(old); turnTimers.delete(code); }

  const room = getRoom(code);
  if (!room || !room.gameState) return;

  const mod = getGameModule(room.settings.gameId);
  if (mod.isFinished(room.gameState)) return;

  const sec = mod.timerSeconds(room.gameState);
  if (!sec) return;

  const timer = setTimeout(() => {
    const r = getRoom(code);
    if (!r || !r.gameState) return;
    const m = getGameModule(r.settings.gameId);
    if (m.isFinished(r.gameState)) return;

    const event = m.onTimeout(r.gameState);
    io.to(code).emit('turn_timeout', {});
    broadcastState(code, event ?? 'Hết giờ.');
  }, sec * 1000);
  turnTimers.set(code, timer);
}

/**
 * Phát state cho từng người chơi (mỗi người một view riêng) VÀ lùi hạn giờ lượt.
 * Đây là NƠI DUY NHẤT trong file được phép emit 'game_state_update'.
 */
function broadcastState(roomCode: string, event: string) {
  const code = roomCode.toUpperCase();
  const room = getRoom(code);
  if (!room || !room.gameState) return;

  const mod = getGameModule(room.settings.gameId);
  const total = room.gameState.logs.length;
  const sent = logCursor.get(code) ?? 0;
  // Nếu server đã cắt trần log thì `sent` có thể lớn hơn total — gửi lại từ đầu.
  const from = sent > total ? 0 : sent;

  for (const p of room.players) {
    const view = mod.viewFor(room.gameState, p.id);
    io.to(p.id).emit('game_state_update', {
      gameId: mod.id,
      // Chỉ kèm phần log MỚI; FE tự nối vào mảng cục bộ.
      gameState: { ...view, logs: view.logs.slice(from) },
      lastEvent: event,
      logsFrom: from,
      logsTotal: total,
    });
  }
  logCursor.set(code, total);
  armTurnTimer(code);
}

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // 1. Tạo phòng mới
  socket.on('create_room', ({ playerName }) => {
    if (!playerName || playerName.trim() === '') {
      socket.emit('error_message', { message: 'Tên hiển thị không được bỏ trống!' });
      return;
    }
    
    const { room, hostId } = createRoom(playerName.trim(), socket.id);
    socket.join(room.roomCode);

    const hostToken = reconnectRegistry.generateToken();
    reconnectRegistry.register(hostToken, room.roomCode, socket.id);
    socketToToken.set(socket.id, hostToken);
    socket.emit('room_created', { roomCode: room.roomCode, playerId: socket.id, playerToken: hostToken });
    
    // Đồng bộ trạng thái phòng
    io.to(room.roomCode).emit('room_state_update', {
      players: room.players,
      hostId: room.hostId,
      gameStarted: room.gameStarted
    });

    console.log(`Room created: ${room.roomCode} by ${playerName}`);
  });

  // 2. Tham gia phòng sẵn có
  socket.on('join_room', ({ roomCode, playerName }) => {
    if (!playerName || playerName.trim() === '') {
      socket.emit('error_message', { message: 'Tên hiển thị không được bỏ trống!' });
      return;
    }
    if (!roomCode || roomCode.trim() === '') {
      socket.emit('error_message', { message: 'Mã phòng không được bỏ trống!' });
      return;
    }

    const cleanRoomCode = roomCode.trim().toUpperCase();
    const result = joinRoom(cleanRoomCode, playerName.trim(), socket.id);

    if ('error' in result) {
      socket.emit('error_message', { message: result.error });
      return;
    }

    const { room, player } = result;
    socket.join(room.roomCode);

    const joinToken = reconnectRegistry.generateToken();
    reconnectRegistry.register(joinToken, room.roomCode, socket.id);
    socketToToken.set(socket.id, joinToken);
    socket.emit('room_joined', { roomCode: room.roomCode, playerId: socket.id, players: room.players, playerToken: joinToken });

    // Thông báo cho phòng có người mới tham gia
    io.to(room.roomCode).emit('room_state_update', {
      players: room.players,
      hostId: room.hostId,
      gameStarted: room.gameStarted
    });

    // Phát sự kiện chat thông báo
    io.to(room.roomCode).emit('chat_message', {
      sender: 'Hệ thống',
      message: `${player.name} đã tham gia phòng.`,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    });

    console.log(`User ${playerName} joined Room ${room.roomCode}`);
  });

  // 3. Bắt đầu trận đấu
  socket.on('start_game', ({ roomCode }) => {
    const result = startGame(roomCode, socket.id);
    if ('error' in result) {
      socket.emit('error_message', { message: result.error });
      return;
    }
    const code = roomCode.toUpperCase();
    const room = getRoom(code)!;
    const mod = getGameModule(room.settings.gameId);

    for (const p of room.players) {
      io.to(p.id).emit('game_started', {
        gameId: mod.id,
        gameState: mod.viewFor(result.gameState, p.id),
      });
    }
    logCursor.set(code, result.gameState.logs.length);
    armTurnTimer(code);
    console.log(`Game started in Room ${code} (${mod.id})`);
  });

  // ---- Router hành động trong ván: MỌI game dùng chung một sự kiện ----
  socket.on('game_action', ({ roomCode, action }: { roomCode: string; action: { type: string } }) => {
    const room = getRoom(roomCode);
    if (!room || !room.gameState || !room.gameStarted) {
      socket.emit('error_message', { message: 'Trận đấu chưa bắt đầu hoặc không tồn tại phòng!' });
      return;
    }
    if (!action || typeof action.type !== 'string') return;

    const mod = getGameModule(room.settings.gameId);
    const res = mod.handleAction(room.gameState, socket.id, action);

    if (!res.ok) {
      // error rỗng = từ chối im lặng (giữ đúng hành vi cũ của skip_flight / pass_upgrade_hotel).
      if (res.error) socket.emit('error_message', { message: res.error });
      return;
    }
    broadcastState(roomCode, res.event);
  });

  // 9. Gửi tin nhắn chat
  socket.on('send_chat', ({ roomCode, message }) => {
    if (!message || message.trim() === '') return;
    const room = getRoom(roomCode);
    if (!room) return;

    const player = room.players.find(p => p.id === socket.id);
    const senderName = player ? player.name : 'Vô danh';

    io.to(roomCode.toUpperCase()).emit('chat_message', {
      sender: senderName,
      message: message.trim(),
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    });
  });

  // 10. Chơi lại (Restart)
  socket.on('restart_game', ({ roomCode }) => {
    const result = restartGame(roomCode, socket.id);
    if ('error' in result) {
      socket.emit('error_message', { message: result.error });
      return;
    }

    const room = result.room;
    // Báo cho các client quay về màn hình chờ lobby
    io.to(room.roomCode).emit('game_restarted');
    io.to(room.roomCode).emit('room_state_update', {
      players: room.players,
      hostId: room.hostId,
      gameStarted: room.gameStarted
    });

    // Phát chat thông báo
    io.to(room.roomCode).emit('chat_message', {
      sender: 'Hệ thống',
      message: `Chủ phòng đã khởi động lại game. Hãy sẵn sàng!`,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    });

    console.log(`Game restarted in Room ${room.roomCode}`);
  });

  // ============================================================
  // WS-2: Handlers cho cơ chế mới (quản lý tài sản, đấu giá, giao dịch)
  // ============================================================

  // --- Cấu hình phòng (host) & chọn skin ---
  socket.on('update_room_settings', ({ roomCode, settings }: { roomCode: string; settings: Partial<RoomSettings> }) => {
    const room = getRoom(roomCode);
    if (!room) return;
    if (room.hostId !== socket.id) {
      socket.emit('error_message', { message: 'Chỉ chủ phòng được đổi cấu hình.' });
      return;
    }
    if (room.gameStarted) {
      socket.emit('error_message', { message: 'Không thể đổi cấu hình khi trận đã bắt đầu.' });
      return;
    }
    room.settings = {
      ...room.settings,
      ...settings,
      houseRules: { ...room.settings.houseRules, ...(settings.houseRules || {}) },
    };
    // Khi đổi game mode → áp preset (host có thể tinh chỉnh lại từng toggle sau đó)
    // Nếu host đồng thời gửi startingMoney tùy chỉnh thì giữ nguyên, không ghi đè preset
    if (settings.gameMode) {
      const keepCustomMoney = settings.startingMoney !== undefined;
      if (settings.gameMode === 'fast') {
        if (!keepCustomMoney) room.settings.startingMoney = 1000;
        room.settings.houseRules.turnTimerSec = 30;
      } else if (settings.gameMode === 'chaos') {
        if (!keepCustomMoney) room.settings.startingMoney = 2000;
        room.settings.houseRules.freeParkingJackpot = true;
        room.settings.houseRules.doubleGo = true;
      } else {
        if (!keepCustomMoney) room.settings.startingMoney = 2000;
        room.settings.houseRules = {
          ...room.settings.houseRules,
          freeParkingJackpot: false,
          doubleGo: false,
          turnTimerSec: null,
        };
      }
    }
    // Bất biến: Ô Máy Bay và hũ Bãi Đỗ Xe dùng chung ô 20. Bật sân bay thì hũ
    // PHẢI tắt, nếu không tiền thuế cứ dồn vào hũ mà không ai thu được nữa
    // (preset "chaos" ở trên bật hũ vô điều kiện nên phải chặn ở đây, sau preset).
    if (room.settings.houseRules.airportMode) {
      room.settings.houseRules.freeParkingJackpot = false;
    }
    io.to(roomCode.toUpperCase()).emit('room_state_update', {
      players: room.players, hostId: room.hostId, gameStarted: room.gameStarted, settings: room.settings,
    });
  });

  socket.on('select_skin', ({ roomCode, tokenSkin }) => {
    const room = getRoom(roomCode);
    if (!room) return;
    const player = room.players.find((p) => p.id === socket.id);
    if (player) player.tokenSkin = tokenSkin;
    io.to(roomCode.toUpperCase()).emit('room_state_update', {
      players: room.players, hostId: room.hostId, gameStarted: room.gameStarted, settings: room.settings,
    });
  });

  // 12. Vào lại phòng sau khi rớt mạng (reconnect)
  socket.on('rejoin', ({ playerToken }: { playerToken: string }) => {
    const entry = reconnectRegistry.get(playerToken);
    if (!entry) {
      socket.emit('error_message', { message: 'Phiên chơi đã hết hạn, không thể vào lại.' });
      return;
    }
    const oldId = entry.playerId;
    const updated = reconnectRegistry.reconnect(playerToken, socket.id, Date.now(), GRACE_MS);
    if (!updated) {
      socket.emit('error_message', { message: 'Đã quá thời gian vào lại phòng.' });
      return;
    }

    const gt = graceTimers.get(playerToken);
    if (gt) { clearTimeout(gt); graceTimers.delete(playerToken); }

    const code = entry.roomCode;
    relinkPlayer(code, oldId, socket.id);
    socketToToken.set(socket.id, playerToken);
    socket.join(code);

    const room = getRoom(code);
    if (!room) {
      socket.emit('error_message', { message: 'Phòng không còn tồn tại.' });
      return;
    }

    const mod = getGameModule(room.settings.gameId);
    socket.emit('rejoined', {
      roomCode: code,
      playerId: socket.id,
      players: room.players,
      gameId: mod.id,
      // Người vào lại chưa có log cũ → gửi TOÀN BỘ log, không cắt.
      gameState: room.gameState ? mod.viewFor(room.gameState, socket.id) : null,
    });
    io.to(code).emit('room_state_update', {
      players: room.players, hostId: room.hostId, gameStarted: room.gameStarted, settings: room.settings,
    });
    if (room.gameState) {
      logCursor.set(code, room.gameState.logs.length);
      broadcastState(code, 'Một người chơi đã vào lại phòng.');
    }
  });

  // 11. Mất kết nối
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    const token = socketToToken.get(socket.id);
    socketToToken.delete(socket.id);

    // Nếu đang trong ván & người chơi chưa phá sản → cho thời gian grace để vào lại
    // Ghi chú: đồng hồ chờ (grace period) hiện chỉ có ý nghĩa với Cờ Tỷ Phú (dựa vào
    // winnerId/isBankrupt đặc thù game này) — ép kiểu cục bộ để giữ đúng hành vi cũ,
    // vì GameModule chưa có hook tổng quát cho "người chơi này còn khả năng vào lại không".
    if (token) {
      const entry = reconnectRegistry.get(token);
      const liveRoom = entry ? getRoom(entry.roomCode) : undefined;
      const gs = liveRoom?.gameState as GameState | undefined;
      if (liveRoom && liveRoom.gameStarted && gs && !gs.winnerId) {
        const p = gs.players.find((pp) => pp.id === socket.id);
        if (p && !p.isBankrupt) {
          reconnectRegistry.markDisconnected(token, Date.now());
          pushLog(gs, `${p.name} mất kết nối — chờ tối đa ${GRACE_MS / 1000}s để vào lại...`);
          broadcastState(liveRoom.roomCode, `${p.name} mất kết nối.`);
          const t = setTimeout(() => {
            reconnectRegistry.remove(token);
            graceTimers.delete(token);
            const res = leaveRoom(socket.id);
            if (res && !res.roomEmpty) {
              io.to(res.roomCode).emit('room_state_update', {
                players: res.playersLeft, hostId: res.newHostId, gameStarted: getRoom(res.roomCode)?.gameStarted || false,
              });
              if (res.gameStateUpdate) {
                broadcastState(res.roomCode, 'Người chơi rớt mạng quá lâu, tự động phá sản.');
              }
            } else if (res && res.roomEmpty) {
              // Phòng đã bị xoá — dọn con trỏ log để không rò bộ nhớ.
              logCursor.delete(res.roomCode);
            }
          }, GRACE_MS);
          graceTimers.set(token, t);
          return;
        }
      }
    }

    // Mặc định: rời phòng ngay (đang ở lobby hoặc đã phá sản)
    const result = leaveRoom(socket.id);
    if (result) {
      const { roomCode, roomEmpty, playersLeft, newHostId, gameStateUpdate } = result;
      if (!roomEmpty) {
        io.to(roomCode).emit('room_state_update', {
          players: playersLeft,
          hostId: newHostId,
          gameStarted: getRoom(roomCode)?.gameStarted || false
        });
        if (gameStateUpdate) {
          broadcastState(roomCode, 'Một người chơi đã mất kết nối và tự động tuyên bố phá sản.');
        }
      } else {
        // Phòng đã bị xoá — dọn con trỏ log để không rò bộ nhớ.
        logCursor.delete(roomCode);
      }
    }
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
