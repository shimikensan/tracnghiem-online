import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import {
  ArrowLeft,
  BookOpen,
  Box,
  ChevronRight,
  Crosshair,
  FileText,
  Layers,
  Map,
  MapPin,
  Radar,
  Radio,
} from 'lucide-react';

interface Props {
  onSelect2D: () => void;
  onSelect3D: () => void;
  onBackToModeSelect: () => void;
}

export const TacticalCombatHubScreen: React.FC<Props> = ({
  onSelect2D,
  onSelect3D,
  onBackToModeSelect,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.tactical-hub-card',
        { opacity: 0, y: 24, scale: 0.98 },
        { opacity: 1, y: 0, scale: 1, duration: 0.65, stagger: 0.12, ease: 'power2.out' }
      );
    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="max-w-5xl mx-auto px-4 py-8 sm:py-12 relative z-10">
      {/* Top Bar: Back Button + Section Title */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 tactical-hub-card">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Nội dung (4)</span>
            <span aria-hidden="true">·</span>
            <span>Mô phỏng tác chiến UAV</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Chọn môi trường Mô phỏng tác chiến UAV
          </h2>
        </div>

        <button
          type="button"
          onClick={onBackToModeSelect}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer shrink-0 whitespace-nowrap self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại chọn nội dung</span>
        </button>
      </div>

      {/* Two Sub-Mode Cards: 2D & 3D */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {/* 4.1 Mô phỏng tác chiến 2D */}
        <div className="bg-[#091224]/82 border border-emerald-500/30 hover:border-emerald-400/65 rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-all shadow-2xl tactical-hub-card">
          <div>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
                <Map className="w-6 h-6" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-emerald-300 text-right leading-snug">
                Mô phỏng tác chiến 2D
              </h3>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              Sa bàn bản đồ số chiến thuật bố trí đội hình khí tài C-UAS theo địa hình thực tế, vẽ vùng cấm bay và giả lập kịch bản đánh chặn bầy đàn UAV xâm nhập mục tiêu bảo vệ.
            </p>

            <div className="space-y-3 pt-4 border-t border-slate-800/80 text-xs text-slate-300 mb-8">
              <div className="flex items-start gap-2.5">
                <Radio className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Triển khai trực quan <strong className="text-white">Radar AESA, Cảm biến RF (TDOA), Camera EO/IR</strong> và các tổ hợp gây nhiễu, giả lập GNSS, chiếm quyền</span>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>Công cụ tác nghiệp bản đồ: vẽ vùng bảo vệ, thước đo cự ly, ghi chú tọa độ, thả bầy đàn UAV &amp; cảnh báo C2</span>
              </div>
              <div className="flex items-start gap-2.5">
                <BookOpen className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>Tích hợp tài liệu lý thuyết C-UAS và lưu/quản lý phương án tác chiến trực tuyến</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onSelect2D}
            className="w-full py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-lg shadow-emerald-600/20"
          >
            <Crosshair className="w-4 h-4" />
            <span>Mở Mô phỏng tác chiến 2D</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* 4.2 Mô phỏng tác chiến 3D */}
        <div className="bg-[#091224]/82 border border-sky-500/30 hover:border-sky-400/65 rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-all shadow-2xl tactical-hub-card">
          <div>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center text-sky-400 shrink-0">
                <Box className="w-6 h-6" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-sky-300 text-right leading-snug">
                Mô phỏng tác chiến 3D
              </h3>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              Không gian mô phỏng tác chiến điện tử 3D theo vật lý truyền sóng thực tế, trực quan hóa búp sóng 3D, vùng mù đỉnh đầu, che khuất đô thị LOS/NLOS và hợp nhất đa cảm biến.
            </p>

            <div className="space-y-3 pt-4 border-t border-slate-800/80 text-xs text-slate-300 mb-8">
              <div className="flex items-start gap-2.5">
                <Radar className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span>5 phân hệ 3D chuyên sâu: <strong className="text-white">Cảm biến RF, Radar AESA, Camera EO/IR AI, Hợp nhất (Fusion)</strong> &amp; <strong className="text-white">Chế áp/Spoofing/Takeover</strong></span>
              </div>
              <div className="flex items-start gap-2.5">
                <Layers className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <span>Mô phỏng <strong className="text-white">Đô thị 3D (LOS/NLOS)</strong>, kịch bản <strong className="text-white">Bầy đàn UAV</strong>, bản đồ mini đồng bộ &amp; âm thanh cảnh báo Web Audio</span>
              </div>
              <div className="flex items-start gap-2.5">
                <FileText className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>Phân tích phổ RF/SNR/J-S theo thời gian thực và xuất báo cáo tác chiến điện tử <strong className="text-white">PDF / CSV</strong></span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onSelect3D}
            className="w-full py-3.5 px-5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-lg shadow-sky-600/20"
          >
            <Box className="w-4 h-4" />
            <span>Mở Mô phỏng tác chiến 3D</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
