import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { UserCandidate } from '../types/quiz';
import { EXAM_DURATION_MINUTES } from '../data/uavQuestions';
import {
  BookOpen,
  ClipboardCheck,
  ChevronRight,
  Clock,
  CheckCircle2,
  User,
  ArrowLeft,
  Shield,
  HelpCircle,
  Award,
  Crosshair,
  Radio,
  MapPin,
  Wrench,
  Cpu,
  Box
} from 'lucide-react';

interface Props {
  candidate: UserCandidate;
  totalPoolCount: number;
  examQuestionsCount: number;
  onSelectTraining: () => void;
  onSelectExam: () => void;
  onSelectAssemblySim: () => void;
  onSelectTacticalSim: () => void;
  onBackToLogin: () => void;
}

export const ModeSelectionScreen: React.FC<Props> = ({
  candidate,
  totalPoolCount,
  examQuestionsCount,
  onSelectTraining,
  onSelectExam,
  onSelectAssemblySim,
  onSelectTacticalSim,
  onBackToLogin,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.tactical-mode-card',
        { opacity: 0, y: 30, scale: 0.98 },
        { opacity: 1, y: 0, scale: 1, duration: 0.75, stagger: 0.12, ease: 'power2.out' }
      );
    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="max-w-7xl mx-auto px-4 py-8 sm:py-10 relative z-10">


      {/* Four Content Mode Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
        {/* (1) Đào tạo */}
        <div className="bg-[#091224]/78 border border-cyan-500/25 hover:border-sky-500/60 rounded-2xl p-6 flex flex-col justify-between transition-all shadow-2xl tactical-mode-card">
          <div>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center text-sky-400 shrink-0">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-sky-300 text-right leading-snug">
                (1) Đào tạo
              </h3>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              Nghiên cứu giáo trình chuyên đề về cấu tạo, nguyên lý vận hành UAV, các giải pháp phát hiện và đối phó với UAV, kết hợp ôn luyện câu hỏi trắc nghiệm không tính giờ.
            </p>

            <div className="space-y-3 pt-4 border-t border-slate-800/80 text-xs text-slate-300 mb-8">
              <div className="flex items-start gap-2.5">
                <Shield className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-semibold text-white block">
                    Giáo trình 43 slide mô phỏng 3D gồm 2 chương trọng tâm:
                  </span>
                  <div className="text-[11px] text-slate-400 space-y-0.5">
                    <div>• <strong className="text-slate-300">Chương 1:</strong> Nhận thức chung về UAV (khái niệm, phân loại, cấu tạo, nguyên lý, ứng dụng &amp; văn bản pháp luật)</div>
                    <div>• <strong className="text-slate-300">Chương 2:</strong> Nguy cơ an ninh &amp; giải pháp đối phó với UAV (hệ thống C-UAS, trinh sát phát hiện, chế áp mềm &amp; cứng)</div>
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <HelpCircle className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span>Ôn luyện toàn bộ <strong className="text-white tabular-nums">{totalPoolCount}</strong> câu hỏi kèm đáp án &amp; giải thích ngay</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span>Không giới hạn thời gian tự học · Tra cứu phím tắt, danh mục viết tắt &amp; hỗ trợ giải đáp trực tiếp cùng Trợ lý AI</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onSelectTraining}
            className="w-full py-3.5 px-5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-lg shadow-sky-600/20"
          >
            <span>Vào nội dung Đào tạo</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* (2) Kiểm tra */}
        <div className="bg-[#091224]/78 border border-indigo-500/25 hover:border-indigo-500/60 rounded-2xl p-6 flex flex-col justify-between transition-all shadow-2xl tactical-mode-card">
          <div>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-400 shrink-0">
                <ClipboardCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-indigo-300 text-right leading-snug">
                (2) Kiểm tra
              </h3>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed mb-6">
              Thực hiện bài kiểm tra trắc nghiệm đánh giá năng lực chính thức. Hệ thống chọn ngẫu nhiên bộ đề từ ngân hàng câu hỏi, chấm điểm tức thì và lưu kết quả vào cơ sở dữ liệu.
            </p>

            <div className="space-y-3 pt-4 border-t border-slate-800/80 text-xs text-slate-300 mb-8">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Đề thi gồm <strong className="text-white tabular-nums">{examQuestionsCount} câu</strong> ngẫu nhiên (từ {totalPoolCount} câu gốc)</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>Thời gian làm bài: <strong className="text-white tabular-nums">{EXAM_DURATION_MINUTES} phút</strong> (tự động nộp khi hết giờ)</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Award className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <span>Tiêu chuẩn đạt: <strong className="text-emerald-400 tabular-nums">≥ 70% (≥ 7.0 điểm)</strong> · Lưu bảng điểm chính thức</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onSelectExam}
            className="w-full py-3.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Bắt đầu Kiểm tra</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* (3) Mô phỏng lắp ráp UAV */}
        <div className="bg-[#091224]/78 border border-amber-500/25 hover:border-amber-400/60 rounded-2xl p-6 flex flex-col justify-between transition-all shadow-2xl tactical-mode-card">
          <div>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400 shrink-0">
                <Wrench className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-amber-300 text-right leading-snug">
                (3) Mô phỏng lắp ráp UAV
              </h3>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              Xưởng kỹ thuật mô phỏng 3D tương tác cho phép lựa chọn cấu hình phần cứng, đấu dây mạch điện, lắp ráp từng bước kèm kiểm tra lỗi thực tế và bay thử nghiệm.
            </p>

            <div className="space-y-3 pt-4 border-t border-slate-800/80 text-xs text-slate-300 mb-8">
              <div className="flex items-start gap-2.5">
                <Cpu className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>Thực hành <strong className="text-white">14 mẫu UAV</strong>: Quadcopter FPV, Cinewhoop, Long Range, VTOL, Hexacopter, Octocopter</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Wrench className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span>Tính toán pin/motor/cánh, sơ đồ đấu dây, lắp ráp bóc tách 3D &amp; thử chống chập nguồn</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Award className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Buồng lái bay thử 3D (Iso &amp; góc nhìn FPV), câu hỏi trắc nghiệm &amp; nhiệm vụ thực hành</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onSelectAssemblySim}
            className="w-full py-3.5 px-5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-lg shadow-amber-600/20"
          >
            <span>Vào Mô phỏng lắp ráp</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* (4) Mô phỏng tác chiến UAV */}
        <div className="bg-[#091224]/78 border border-emerald-500/25 hover:border-emerald-400/60 rounded-2xl p-6 flex flex-col justify-between transition-all shadow-2xl tactical-mode-card">
          <div>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
                <Crosshair className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-emerald-300 text-right leading-snug">
                (4) Mô phỏng tác chiến UAV
              </h3>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              Gồm 2 chế độ chuyên sâu: <strong className="text-white">Mô phỏng tác chiến 2D</strong> trên sa bàn bản đồ số và <strong className="text-white">Mô phỏng tác chiến 3D</strong> theo vật lý truyền sóng, che khuất đô thị và hợp nhất đa cảm biến.
            </p>

            <div className="space-y-3 pt-4 border-t border-slate-800/80 text-xs text-slate-300 mb-8">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong className="text-white">Tác chiến 2D:</strong> Sa bàn bản đồ số, bố trí Radar/RF/EO-IR, gây nhiễu, thả bầy đàn UAV &amp; lưu phương án</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Box className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span><strong className="text-white">Tác chiến 3D:</strong> 5 phân hệ 3D (RF, AESA, EO/IR AI, Fusion, Chế áp/Takeover), đô thị LOS/NLOS &amp; báo cáo PDF/CSV</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Radio className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>Chuyển đổi trực tiếp giữa 2D và 3D kèm phân tích phổ RF/SNR &amp; tài liệu chuyên sâu C-UAS</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onSelectTacticalSim}
            className="w-full py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-lg shadow-emerald-600/20"
          >
            <span>Vào Mô phỏng tác chiến (2D &amp; 3D)</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
