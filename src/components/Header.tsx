import React from 'react';
import { UserCandidate } from '../types/quiz';
import { isFirebaseConfigured } from '../services/firebase';
import { ShieldCheck, Database, Award, User, Bot, Plane, LogIn } from 'lucide-react';

interface Props {
  candidate: UserCandidate | null;
  isAdminActive: boolean;
  onToggleAdmin?: () => void;
  onOpenLoginModal: () => void;
  onOpenFirebaseModal: () => void;
  onOpenHistoryModal: () => void;
  onOpenChatbot: () => void;
}

export const Header: React.FC<Props> = ({
  candidate,
  isAdminActive,
  onOpenLoginModal,
  onOpenFirebaseModal,
  onOpenHistoryModal,
  onOpenChatbot
}) => {
  const isConfigured = isFirebaseConfigured();

  return (
    <header className="sticky top-0 z-40 w-full bg-slate-900/95 border-b border-slate-800 shadow-lg shadow-black/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between xl:grid xl:grid-cols-[1fr_auto_1fr] gap-3">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3 min-w-0 shrink-0 xl:justify-self-start">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 via-sky-600 to-emerald-600 p-0.5 shadow-md shadow-indigo-500/20 shrink-0">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center text-sky-400">
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
            </div>
          </div>
          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-bold tracking-tight text-white leading-snug whitespace-nowrap truncate" title="Hệ thống đào tạo online thông minh">
              Hệ thống đào tạo online thông minh
            </h1>
            <p className="text-[11px] text-slate-400 hidden sm:block truncate whitespace-nowrap">
              Tác giả: Đại úy Nguyễn Văn Biên - Cán bộ P7/K01
            </p>
          </div>
        </div>

        {/* Centered Unit Badge */}
        <div className="hidden lg:flex items-center justify-center min-w-0 px-2 xl:justify-self-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-950/75 border border-indigo-500/40 text-indigo-300 text-[11px] xl:text-xs font-semibold tracking-wide uppercase whitespace-nowrap shadow-sm shadow-indigo-950/30">
            <Plane className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span>PHÒNG KỸ THUẬT BẢO VỆ - BỘ TƯ LỆNH CẢNH VỆ</span>
          </div>
        </div>

        {/* Action badges & user status */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 xl:justify-self-end">
          {candidate && candidate.fullName ? (
            <button
              type="button"
              onClick={onOpenLoginModal}
              title="Thay đổi thông tin đăng nhập học viên"
              className="hidden 2xl:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/60 text-xs whitespace-nowrap max-w-[220px] overflow-hidden cursor-pointer transition"
            >
              <User className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <div className="text-left truncate">
                <span className="text-white font-semibold">{candidate.fullName}</span>
                <span className="text-slate-400 text-[11px] ml-1.5">
                  ({candidate.rank} • {candidate.position} • {candidate.unit})
                </span>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLoginModal}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold border transition shadow-sm text-white bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 border-indigo-400/60 shadow-indigo-600/25 cursor-pointer whitespace-nowrap shrink-0"
              title="Mở biểu mẫu đăng nhập học viên & quy chế thi"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>Đăng nhập</span>
            </button>
          )}

          {/* Nút Hỏi/Đáp Chatbot AI phục vụ người học */}
          <button
            onClick={onOpenChatbot}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition shadow-sm text-sky-300 hover:text-white bg-sky-950/60 hover:bg-sky-900/80 border-sky-700/60 shadow-sky-950/20 cursor-pointer whitespace-nowrap shrink-0"
            title="Trợ lý Gemini AI hỏi/đáp và giải thích câu hỏi ôn thi"
          >
            <Bot className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>Hỏi/Đáp</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse hidden sm:inline-block shrink-0" />
          </button>


          {/* History button */}
          <button
            onClick={onOpenHistoryModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700/80 border border-slate-700 transition shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            title="Xem danh sách điểm thi đã lưu"
          >
            <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="hidden sm:inline">Bảng Điểm Thi</span>
          </button>

          {/* Firebase config indicator button - CHỈ XUẤT HIỆN KHI ĐÃ ĐĂNG NHẬP PHẦN QUẢN LÝ */}
          {isAdminActive && (
            <button
              onClick={onOpenFirebaseModal}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition shadow-sm whitespace-nowrap shrink-0 cursor-pointer ${
                isConfigured
                  ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-300 hover:bg-emerald-900/40'
                  : 'bg-amber-950/30 border-amber-700/50 text-amber-300 hover:bg-amber-900/40'
              }`}
              title="Cài đặt Firebase Firestore"
            >
              <Database className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {isConfigured ? 'Firebase: Đã nối' : 'Firebase Config'}
              </span>
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isConfigured ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
