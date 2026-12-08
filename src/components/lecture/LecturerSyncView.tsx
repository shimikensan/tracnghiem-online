import React, { useEffect, useRef, useState } from 'react';
import { SLIDE_REGISTRY } from '../../slides/slideRegistry';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Lightbulb,
  MessageSquareMore,
  Radio,
} from 'lucide-react';

export interface LectureSyncPayload {
  type: 'STATE_SYNC';
  slideId: number;
  step: number;
  totalElapsedSec: number;
  chapterElapsedSec: number;
}

export interface LectureSyncCommand {
  type: 'CMD_NAV';
  action: 'next-step' | 'prev-step' | 'next-slide' | 'prev-slide' | 'goto' | 'request-sync';
  slideId?: number;
}

export const LECTURE_SYNC_CHANNEL = 'uav-lecture-sync';
const TOTAL_COURSE_SECONDS = 12 * 3600; // 1.5 ngày = 12 giờ giảng

export function formatDurationHMS(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const LecturerSyncView: React.FC = () => {
  const [syncState, setSyncState] = useState<LectureSyncPayload>({
    type: 'STATE_SYNC',
    slideId: 0,
    step: 0,
    totalElapsedSec: 0,
    chapterElapsedSec: 0,
  });
  const [connected, setConnected] = useState(false);
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(LECTURE_SYNC_CHANNEL);
    channelRef.current = ch;

    ch.onmessage = (event: MessageEvent<LectureSyncPayload>) => {
      if (event.data && event.data.type === 'STATE_SYNC') {
        setSyncState(event.data);
        setConnected(true);
      }
    };

    const req: LectureSyncCommand = { type: 'CMD_NAV', action: 'request-sync' };
    ch.postMessage(req);

    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, []);

  const sendCommand = (cmd: LectureSyncCommand) => {
    channelRef.current?.postMessage(cmd);
  };

  const slide = SLIDE_REGISTRY[syncState.slideId] || SLIDE_REGISTRY[0];
  const nextSlide = SLIDE_REGISTRY[Math.min(SLIDE_REGISTRY.length - 1, slide.id + 1)];
  const remainingSec = Math.max(0, TOTAL_COURSE_SECONDS - syncState.totalElapsedSec);

  return (
    <div className="min-h-screen bg-[#070D19] text-slate-100 p-5 sm:p-6 flex flex-col gap-5 font-sans">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400">
            <Radio className={`w-4 h-4 ${connected ? 'text-emerald-400' : 'text-amber-400'}`} />
            <span>
              CỬA SỔ GIẢNG VIÊN ĐỒNG BỘ ·{' '}
              {connected ? 'ĐÃ KẾT NỐI MÀN HÌNH CHIẾU' : 'ĐANG CHỜ TÍN HIỆU TỪ MÀN HÌNH CHÍNH'}
            </span>
          </div>
          <h1 className="text-xl font-bold text-white mt-1">
            Slide {slide.id} / {SLIDE_REGISTRY.length - 1}: {slide.title}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {slide.chapter} · {slide.section} · Bước {syncState.step + 1}/{Math.max(1, slide.stepsCount)}
          </p>
        </div>

        {/* Timers */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-[10px] uppercase text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3 text-cyan-400" />
              <span>Thời gian chương hiện tại</span>
            </div>
            <div className="font-mono font-bold text-base text-cyan-300 tabular-nums">
              {formatDurationHMS(syncState.chapterElapsedSec)}
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-[10px] uppercase text-slate-400">
              Tổng khóa 1,5 ngày (còn lại)
            </div>
            <div className="font-mono font-bold text-base text-amber-300 tabular-nums">
              {formatDurationHMS(syncState.totalElapsedSec)} / -{formatDurationHMS(remainingSec)}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1">
        {/* Left: Lecturer Notes & Prompt Question */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-amber-500/40">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
              Ghi chú giảng dạy (Lời dẫn chi tiết)
            </div>
            <p className="text-base text-slate-100 leading-relaxed whitespace-pre-line">
              {slide.notes}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-cyan-950/30 border border-cyan-500/40">
            <div className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-2 flex items-center gap-1.5">
              <MessageSquareMore className="w-4 h-4" />
              <span>Câu hỏi gợi mở tương tác lớp học</span>
            </div>
            <p className="text-base font-medium text-cyan-100 leading-relaxed">
              {slide.promptQuestion}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-emerald-950/25 border border-emerald-500/30 text-sm text-emerald-200 flex items-start gap-2.5">
            <Lightbulb className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-emerald-300">Ghi nhớ cốt lõi trên slide: </strong>
              {slide.remember}
            </div>
          </div>
        </div>

        {/* Right: Current bullets + Next Slide preview + Controls */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Nội dung hiển thị cho học viên (Bước {syncState.step + 1}/{slide.stepsCount})
            </div>
            <ul className="space-y-2 text-sm">
              {slide.bullets.map((b, i) => (
                <li
                  key={i}
                  className={`p-2 rounded-lg border ${
                    i <= syncState.step
                      ? 'bg-slate-800/70 border-cyan-500/40 text-white'
                      : 'bg-slate-950/40 border-slate-800/60 text-slate-500'
                  }`}
                >
                  {i + 1}. {b}
                </li>
              ))}
            </ul>
          </div>

          {nextSlide && nextSlide.id !== slide.id && (
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
              <div className="text-[11px] font-mono uppercase text-slate-400 mb-1">
                Slide kế tiếp: Slide {nextSlide.id}
              </div>
              <div className="text-sm font-semibold text-slate-200">{nextSlide.title}</div>
            </div>
          )}

          {/* Remote Controls */}
          <div className="mt-auto p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => sendCommand({ type: 'CMD_NAV', action: 'prev-slide' })}
              className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Slide trước</span>
            </button>
            <button
              type="button"
              onClick={() => sendCommand({ type: 'CMD_NAV', action: 'prev-step' })}
              className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              Lùi 1 bước
            </button>
            <button
              type="button"
              onClick={() => sendCommand({ type: 'CMD_NAV', action: 'next-step' })}
              className="flex-1 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Tiến 1 bước / Tiếp tục</span>
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => sendCommand({ type: 'CMD_NAV', action: 'next-slide' })}
              className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <span>Slide sau</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
