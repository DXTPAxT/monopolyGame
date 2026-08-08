import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import type { Player, ChatMessage, RoomSettings } from '../types/game';
import { playClickSound } from '../utils/sound';
import { mergeLogs } from '../utils/mergeLogs';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export type GameId = 'monopoly' | 'nothanks' | 'skull';

/** State game đã lọc theo người xem. Hình dạng cụ thể tuỳ từng game. */
export interface GameView {
  logs: string[];
  [key: string]: unknown;
}

export function useRoom() {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [playerId, setPlayerId] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [players, setPlayers] = useState<Player[]>([]);
  const [hostId, setHostId] = useState('');
  const [gameStarted, setGameStarted] = useState(false);
  const [gameId, setGameId] = useState<GameId | null>(null);
  const [gameView, setGameView] = useState<GameView | null>(null);
  const [chats, setChats] = useState<ChatMessage[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [roomSettings, setRoomSettings] = useState<RoomSettings | null>(null);
  const [lastEvent, setLastEvent] = useState<string | null>(null);

  useEffect(() => {
    const socket = io(BACKEND_URL, { autoConnect: true, transports: ['websocket'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      setPlayerId(socket.id || '');
      try {
        const token = localStorage.getItem('ctp_token');
        if (token) socket.emit('rejoin', { playerToken: token });
      } catch { /* ignore */ }
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('room_created', ({ roomCode, playerId, playerToken }) => {
      setRoomCode(roomCode); setPlayerId(playerId);
      if (playerToken) {
        try { localStorage.setItem('ctp_token', playerToken); localStorage.setItem('ctp_room', roomCode); } catch { /* ignore */ }
      }
      setErrorMsg(null);
    });

    socket.on('room_joined', ({ roomCode, playerId, players, playerToken }) => {
      setRoomCode(roomCode); setPlayerId(playerId); setPlayers(players);
      if (playerToken) {
        try { localStorage.setItem('ctp_token', playerToken); localStorage.setItem('ctp_room', roomCode); } catch { /* ignore */ }
      }
      setErrorMsg(null);
    });

    socket.on('room_state_update', ({ players, hostId, gameStarted, settings }) => {
      setPlayers(players); setHostId(hostId); setGameStarted(gameStarted);
      if (settings) setRoomSettings(settings);
    });

    socket.on('game_started', ({ gameId, gameState }) => {
      setGameId(gameId); setGameView(gameState); setGameStarted(true); setChats([]);
    });

    socket.on('game_state_update', ({ gameId, gameState, lastEvent, logsFrom }) => {
      setGameId(gameId);
      setGameView((prev) => ({
        ...gameState,
        logs: mergeLogs(prev?.logs ?? [], gameState.logs, logsFrom),
      }));
      if (lastEvent) setLastEvent(lastEvent);
    });

    socket.on('chat_message', (chat: ChatMessage) => setChats((prev) => [...prev, chat]));

    socket.on('game_restarted', () => {
      setGameView(null); setGameStarted(false); setGameId(null);
    });

    socket.on('rejoined', ({ roomCode, playerId, players, gameId, gameState }) => {
      setRoomCode(roomCode); setPlayerId(playerId); setPlayers(players);
      if (gameState) { setGameId(gameId); setGameView(gameState); setGameStarted(true); }
      setErrorMsg(null);
    });

    socket.on('error_message', ({ message }) => {
      setErrorMsg(message);
      setTimeout(() => setErrorMsg((prev) => (prev === message ? null : prev)), 5000);
    });

    return () => { socket.disconnect(); };
  }, []);

  /** Gửi một hành động trong ván. Dùng cho MỌI game. */
  const sendAction = (type: string, payload: Record<string, unknown> = {}) => {
    if (!roomCode) return;
    playClickSound();
    socketRef.current?.emit('game_action', { roomCode, action: { type, ...payload } });
  };

  const emitRoom = (event: string, payload: Record<string, unknown> = {}) => {
    playClickSound();
    socketRef.current?.emit(event, { roomCode, ...payload });
  };

  return {
    connected, playerId, roomCode, players, hostId, gameStarted, gameId, gameView,
    chats, errorMsg, roomSettings, lastEvent,
    sendAction,
    createRoom: (playerName: string) => { playClickSound(); socketRef.current?.emit('create_room', { playerName }); },
    joinRoom: (code: string, playerName: string) => { playClickSound(); socketRef.current?.emit('join_room', { roomCode: code, playerName }); },
    startGame: () => emitRoom('start_game'),
    restartGame: () => emitRoom('restart_game'),
    sendChat: (message: string) => { if (message.trim()) emitRoom('send_chat', { message }); },
    updateRoomSettings: (settings: Partial<RoomSettings>) => emitRoom('update_room_settings', { settings }),
    selectSkin: (tokenSkin: string) => emitRoom('select_skin', { tokenSkin }),
    clearError: () => setErrorMsg(null),
  };
}
