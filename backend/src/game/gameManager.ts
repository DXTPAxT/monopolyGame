import { Room, Player, DEFAULT_ROOM_SETTINGS } from './types';
import type { BaseGameState } from '../platform/types';
import { generateRoomCode, getPlayerColor, pushLog } from '../utils/helpers';
import { getGameModule } from '../platform/registry';

function makePlayer(id: string, name: string, index: number): Player {
  return {
    id,
    name,
    money: 1500,
    position: 0,
    isBankrupt: false,
    inJail: false,
    jailTurns: 0,
    color: getPlayerColor(index),
    getOutOfJailCards: 0,
    tokenSkin: 'default',
  };
}

const rooms = new Map<string, Room>();
const socketToRoomMap = new Map<string, string>(); // socketId -> roomCode

export function getRoom(roomCode: string): Room | undefined {
  return rooms.get(roomCode.toUpperCase());
}

export function createRoom(hostPlayerName: string, hostSocketId: string): { room: Room; hostId: string } {
  const roomCode = generateRoomCode(4);
  
  const hostPlayer: Player = makePlayer(hostSocketId, hostPlayerName, 0);

  const room: Room = {
    roomCode,
    players: [hostPlayer],
    hostId: hostSocketId,
    gameStarted: false,
    gameState: null,
    settings: { ...DEFAULT_ROOM_SETTINGS },
  };

  rooms.set(roomCode, room);
  socketToRoomMap.set(hostSocketId, roomCode);

  return { room, hostId: hostSocketId };
}

export function joinRoom(roomCode: string, playerName: string, socketId: string): { room: Room; player: Player } | { error: string } {
  const code = roomCode.toUpperCase();
  const room = rooms.get(code);

  if (!room) {
    return { error: 'Không tìm thấy phòng với mã này!' };
  }

  if (room.gameStarted) {
    return { error: 'Trận đấu trong phòng này đã bắt đầu!' };
  }

  const mod = getGameModule(room.settings.gameId);
  if (room.players.length >= mod.maxPlayers) {
    return { error: `Phòng đã đầy (tối đa ${mod.maxPlayers} người chơi)!` };
  }

  // Tránh trùng tên hiển thị
  const nameExists = room.players.some(p => p.name.trim().toLowerCase() === playerName.trim().toLowerCase());
  const finalName = nameExists ? `${playerName} (${room.players.length + 1})` : playerName;

  const newPlayer: Player = makePlayer(socketId, finalName, room.players.length);

  room.players.push(newPlayer);
  socketToRoomMap.set(socketId, code);

  return { room, player: newPlayer };
}

export function startGame(roomCode: string, hostSocketId: string):
  { gameState: BaseGameState } | { error: string } {
  const code = roomCode.toUpperCase();
  const room = rooms.get(code);

  if (!room) {
    return { error: 'Không tìm thấy phòng!' };
  }

  if (room.hostId !== hostSocketId) {
    return { error: 'Chỉ có chủ phòng mới có quyền bắt đầu trận đấu!' };
  }

  const mod = getGameModule(room.settings.gameId);
  if (room.players.length < mod.minPlayers) {
    return { error: `Cần ít nhất ${mod.minPlayers} người chơi để bắt đầu trận đấu!` };
  }
  if (room.players.length > mod.maxPlayers) {
    return { error: `Game này chỉ chơi được tối đa ${mod.maxPlayers} người!` };
  }

  room.gameStarted = true;
  // Dùng biến cục bộ rồi mới gán: `mod.init(...)` trả kiểu `any` (vì mod là
  // GameModule<any>) nên TS không thể tự thu hẹp `room.gameState` (khai báo
  // BaseGameState | null) về non-null nếu đọc lại qua property ngay sau khi gán.
  const gameState = mod.init(code, room.players, room.settings);
  room.gameState = gameState;

  return { gameState };
}

export function restartGame(roomCode: string, hostSocketId: string): { room: Room } | { error: string } {
  const code = roomCode.toUpperCase();
  const room = rooms.get(code);

  if (!room) {
    return { error: 'Không tìm thấy phòng!' };
  }

  if (room.hostId !== hostSocketId) {
    return { error: 'Chỉ có chủ phòng mới có quyền khởi động lại trận đấu!' };
  }

  // Khởi tạo lại thông tin người chơi về mặc định phòng chờ
  room.players = room.players.map((p, idx) => ({
    ...makePlayer(p.id, p.name, idx),
    tokenSkin: p.tokenSkin || 'default',
  }));
  
  room.gameStarted = false;
  room.gameState = null;

  return { room };
}

/**
 * Gắn lại một người chơi rớt mạng với socket id mới: cập nhật mọi tham chiếu tới id cũ
 * (phòng, gameState, tiles, pendingPayment) sang id mới.
 */
export function relinkPlayer(roomCode: string, oldId: string, newId: string): boolean {
  const room = rooms.get(roomCode.toUpperCase());
  if (!room) return false;

  socketToRoomMap.delete(oldId);
  socketToRoomMap.set(newId, room.roomCode);
  if (room.hostId === oldId) room.hostId = newId;
  room.players.forEach((p) => { if (p.id === oldId) p.id = newId; });

  const gs = room.gameState;
  if (gs) {
    getGameModule(room.settings.gameId).relinkPlayer(gs, oldId, newId);
  }
  return true;
}

export function leaveRoom(socketId: string): {
  roomCode: string;
  roomEmpty: boolean;
  playersLeft: Player[];
  wasHost: boolean;
  newHostId?: string;
  gameStateUpdate?: BaseGameState | null;
} | null {
  const roomCode = socketToRoomMap.get(socketId);
  if (!roomCode) return null;

  socketToRoomMap.delete(socketId);
  const room = rooms.get(roomCode);
  if (!room) return null;

  const wasHost = room.hostId === socketId;

  // Nếu game đã bắt đầu, để module tự quyết cách xử lý người rời đi
  // (Cờ Tỷ Phú: phá sản; game khác: loại khỏi ván…).
  let gameStateUpdate: BaseGameState | null = null;
  if (room.gameStarted && room.gameState) {
    const mod = getGameModule(room.settings.gameId);
    const moTa = mod.onPlayerLeave(room.gameState, socketId);
    if (moTa) pushLog(room.gameState, moTa);
    gameStateUpdate = room.gameState;

    // Ván không thể tiếp tục → cả phòng về sảnh.
    if (mod.shouldAbort(room.gameState)) {
      room.gameStarted = false;
      room.gameState = null;
      gameStateUpdate = null;
    }
  }

  // Xóa khỏi danh sách phòng chờ/người chơi của room
  room.players = room.players.filter(p => p.id !== socketId);

  // Nếu không còn ai trong phòng
  if (room.players.length === 0) {
    rooms.delete(roomCode);
    return {
      roomCode,
      roomEmpty: true,
      playersLeft: [],
      wasHost
    };
  }

  // Nếu host thoát ra, đổi host cho người đầu tiên còn lại
  let newHostId = room.hostId;
  if (wasHost) {
    room.hostId = room.players[0].id;
    newHostId = room.hostId;
  }

  return {
    roomCode,
    roomEmpty: false,
    playersLeft: room.players,
    wasHost,
    newHostId,
    gameStateUpdate
  };
}
