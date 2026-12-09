import React, { useState } from 'react';
import { UserCandidate } from '../types/quiz';
import {
  ArrowLeft,
  ExternalLink,
  HelpCircle,
  RotateCcw,
  Wrench,
  X,
  Gamepad2
} from 'lucide-react';

interface Props {
  candidate: UserCandidate;
  onBackToModeSelect: () => void;
}

const DRONE_CRAFTS = [
  { key: 'quad5', label: '01 · Quadcopter Freestyle 5-inch (Betaflight)' },
  { key: 'whoop', label: '02 · Tiny Whoop 65 mm (AIO 1S)' },
  { key: 'cinewhoop', label: '03 · Cinewhoop 3-inch (Khung bảo vệ)' },
  { key: 'longrange', label: '04 · Long Range 7-inch (GPS Rescue)' },
  { key: 'racing', label: '05 · Racing Quad (Stretched-X)' },
  { key: 'gpscamera', label: '06 · GPS Camera Drone (ArduPilot)' },
  { key: 'delivery', label: '07 · Drone Giao Hàng Tự Động (Pixhawk 6C)' },
  { key: 'agrihex', label: '08 · Hexacopter Nông Nghiệp (RTK 10L)' },
  { key: 'flyingwing', label: '09 · Cánh Bằng FPV 900mm (INAV)' },
  { key: 'tiltrotor', label: '10 · VTOL Tiltrotor (QuadPlane)' },
  { key: 'crazyflie', label: '11 · Crazyflie Swarm Nano (Mocap)' },
  { key: 'tricopter', label: '12 · Tricopter 3 Cánh (Servo Yaw)' },
  { key: 'octocopter', label: '13 · Octocopter Tải Nặng 8 Cánh' },
  { key: 'sprig', label: '14 · SPRIG ESP32-C3 Campus Drone' },
];

export const DroneAssemblySimScreen: React.FC<Props> = ({
  candidate,
  onBackToModeSelect,
}) => {
  const [selectedCraft, setSelectedCraft] = useState<string>('quad5');
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);

  const iframeSrc = `/drone-engineer/index.html#${selectedCraft}`;

  return (
    <div className="flex flex-col h-screen bg-[#020617] text-slate-100 overflow-hidden">
      {/* Compact Command Header */}
      <div className="px-3 py-1.5 border-b border-slate-800 bg-slate-900 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 shrink-0 shadow-lg">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackToModeSelect}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <Wrench className="w-4 h-4 text-amber-400 shrink-0 hidden sm:block" />
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-extrabold text-amber-400 uppercase tracking-wide italic truncate">
                MÔ PHỎNG THIẾT KẾ, LẮP RÁP &amp; BAY THỬ UAV 3D
              </h2>
              <p className="text-[9px] text-slate-400 uppercase font-medium truncate hidden 2xl:block">
                Học viên: {candidate.fullName} · {candidate.unit} · 14 cấu hình UAV kỹ thuật thực hành
              </p>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 shrink-0">
          <select
            value={selectedCraft}
            onChange={(e) => {
              setSelectedCraft(e.target.value);
              setReloadNonce((n) => n + 1);
            }}
            aria-label="Chọn cấu hình UAV"
            className="px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 focus:outline-none focus:border-amber-500 cursor-pointer max-w-[230px]"
          >
            {DRONE_CRAFTS.map((craft) => (
              <option key={craft.key} value={craft.key}>
                {craft.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setIsHelpOpen(true)}
            className="px-2.5 py-1 bg-amber-700 hover:bg-amber-600 rounded-md text-[11px] border border-amber-500 font-bold uppercase text-white cursor-pointer flex items-center gap-1 whitespace-nowrap"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Phím bay</span>
          </button>

          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded-md text-[11px] border border-slate-600 font-bold uppercase text-slate-200 cursor-pointer flex items-center gap-1 whitespace-nowrap"
            title="Làm mới bàn kỹ thuật"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Làm mới</span>
          </button>

          <a
            href={iframeSrc}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded-md text-[11px] border border-slate-700 font-semibold text-sky-300 flex items-center gap-1 whitespace-nowrap"
          >
            <ExternalLink className="w-3 h-3" />
            <span className="hidden sm:inline">Mở tab riêng</span>
          </a>
        </div>
      </div>

      {/* Embedded Standalone Drone Lab Workbench */}
      <iframe
        key={`${selectedCraft}-${reloadNonce}`}
        src={iframeSrc}
        title="Phần mềm mô phỏng thiết kế & lắp ráp UAV 3D"
        className="w-full flex-1 border-0 bg-[#f2efe7]"
      />

      {/* Flight Controls Quick Reference Modal */}
      {isHelpOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsHelpOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-slate-900 border border-amber-500/40 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-amber-400 uppercase flex items-center gap-2">
                <Gamepad2 className="w-4 h-4" />
                <span>Hướng dẫn điều khiển bay thử (Fly)</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsHelpOpen(false)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-300">
              <div className="flex justify-between p-2 rounded-lg bg-slate-800/70">
                <span className="font-mono font-bold text-amber-300">W / S</span>
                <span>Tăng / giảm ga (Throttle) hoặc Pitch</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-800/70">
                <span className="font-mono font-bold text-amber-300">A / D</span>
                <span>Xoay hướng (Yaw) trái / phải</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-800/70">
                <span className="font-mono font-bold text-amber-300">↑ / ↓ / ← / →</span>
                <span>Điều khiển góc chúi / nghiêng (Pitch &amp; Roll)</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-800/70">
                <span className="font-mono font-bold text-amber-300">Space / C / M / R</span>
                <span>Boost ga · Đổi FPV (C) · Đổi Angle/Acro (M) · Reset (R)</span>
              </div>
              <p className="text-[11px] text-slate-400 pt-1">
                Hỗ trợ tay cầm USB (Gamepad API) và 2 cần gạt cảm ứng trực tiếp trên màn hình bay thử.
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setIsHelpOpen(false)}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
