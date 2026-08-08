import { useState } from 'react';
import { AlertCircle, HelpCircle, LogOut, Volume2, VolumeX, X } from 'lucide-react';
import { GAME_VIEWS, type GameViewProps } from '../games/registry';
import { ChatPanel } from './ChatPanel';
import { GameLogs } from './GameLogs';
import { isSoundMuted, setSoundMuted } from '../utils/sound';
import type { ChatMessage } from '../types/game';
import { TourModal } from './tour/TourModal';
import { TOUR_SCRIPTS, coTour } from '../games/tourRegistry';

interface Props extends GameViewProps {
  gameId: string;
  title: string;
  roomCode: string;
  chats: ChatMessage[];
  sendChat: (msg: string) => void;
  errorMsg: string | null;
  clearError: () => void;
}

/**
 * Khung chung cho mọi game KHÔNG phải Cờ Tỷ Phú: header, cột chat/log, và chỗ cắm
 * màn hình riêng của từng game.
 */
export function MiniGameScreen(props: Props) {
  const { gameId, title, roomCode, chats, sendChat, errorMsg, clearError, ...viewProps } = props;
  const [muted, setMuted] = useState(isSoundMuted());
  const [moTour, setMoTour] = useState(false);
  const toggleMute = () => { const v = !muted; setSoundMuted(v); setMuted(v); };

  const View = GAME_VIEWS[gameId];
  const logs = (viewProps.view.logs as string[]) ?? [];

  return (
    <div className="h-[100dvh] w-screen bg-slate-950 text-slate-100 flex flex-col overflow-hidden select-none">
      {errorMsg && (
        <div role="alert" className="fixed top-4 right-4 left-4 md:left-auto z-[70] max-w-sm bg-red-950/90 border border-red-500/30 text-red-200 px-4 py-3.5 rounded-2xl shadow-2xl flex items-center justify-between gap-3 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="text-red-400 shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold">{errorMsg}</span>
          </div>
          <button onClick={clearError} aria-label="Đóng thông báo lỗi" className="text-red-400 hover:text-red-200 p-1">
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      <header className="h-14 border-b border-slate-900 flex items-center justify-between px-6 shrink-0 bg-slate-950/80 backdrop-blur-md z-50">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <h1 className="text-sm font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400 uppercase">
            {title}
          </h1>
        </div>
        <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-wider text-slate-400">
          {coTour(gameId) && (
            <button
              onClick={() => setMoTour(true)}
              aria-label="Mở hướng dẫn chơi"
              title="Hướng dẫn chơi"
              className="p-1.5 rounded-lg hover:bg-slate-800"
            >
              <HelpCircle size={16} aria-hidden="true" />
            </button>
          )}
          <button onClick={toggleMute} aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'} className="p-1.5 rounded-lg hover:bg-slate-800">
            {muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
          </button>
          <span>Phòng: <span className="text-cyan-400 font-extrabold">{roomCode}</span></span>
        </div>
      </header>

      <div className="flex-1 overflow-hidden flex flex-col md:flex-row gap-4 p-4">
        <main className="flex-1 overflow-auto rounded-3xl border border-slate-900 bg-slate-950 p-4">
          {View ? <View {...viewProps} /> : (
            <p className="text-slate-400 text-sm">Chưa có giao diện cho game "{gameId}".</p>
          )}
        </main>

        <aside className="w-full md:w-[280px] flex flex-col gap-3 shrink-0 overflow-hidden">
          <div className="flex-[3] overflow-hidden">
            <GameLogs logs={logs} />
          </div>
          <div className="flex-[4] overflow-hidden flex flex-col">
            <ChatPanel chats={chats} sendChat={sendChat} />
          </div>
          <button
            onClick={() => {
              try { localStorage.removeItem('ctp_token'); localStorage.removeItem('ctp_room'); } catch { /* ignore */ }
              window.location.reload();
            }}
            className="w-full py-2.5 shrink-0 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-500 rounded-xl text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-2"
          >
            <LogOut size={12} aria-hidden="true" /> Thoát ra Sảnh
          </button>
        </aside>
      </div>

      {moTour && coTour(gameId) && (
        <TourModal
          script={TOUR_SCRIPTS[gameId]}
          onDong={() => setMoTour(false)}
          canhBao="Ván vẫn đang chạy — đồng hồ không dừng."
        />
      )}
    </div>
  );
}
