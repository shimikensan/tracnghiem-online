import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { UserCandidate, Question } from '../types/quiz';
import { SLIDE_REGISTRY } from '../slides/slideRegistry';
import { SlideChapter } from '../types/slides';
import { AnnotationOverlay } from './lecture/AnnotationOverlay';
import { GlossaryModal } from './lecture/GlossaryModal';
import { PrintNotesSheet } from './lecture/PrintNotesSheet';
import {
  formatDurationHMS,
  LECTURE_SYNC_CHANNEL,
  LectureSyncCommand,
  LectureSyncPayload,
} from './lecture/LecturerSyncView';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  BookText,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Eraser,
  ExternalLink,
  Eye,
  EyeOff,
  Gauge,
  Hash,
  HelpCircle,
  Layers,
  Lightbulb,
  ListTree,
  Maximize2,
  Minimize2,
  MonitorOff,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  Pointer,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';

interface Props {
  candidate: UserCandidate;
  questions: Question[];
  onBackToModeSelect: () => void;
  onStartExam: () => void;
  onAskAI: (contextText: string) => void;
}

const CHAPTER_ORDER: SlideChapter[] = ['Mở đầu', 'Chương 1', 'Chương 2', 'Tổng kết'];
const LITE_MODE_KEY = 'uav_lecture_lite_mode';

export const TrainingScreen: React.FC<Props> = ({
  candidate,
  questions,
  onBackToModeSelect,
  onStartExam,
  onAskAI,
}) => {
  // Top-level mode: 43-slide 3D interactive lecture vs 50-question bank practice
  const [activeTab, setActiveTab] = useState<'lecture' | 'practice'>('lecture');

  // Lecture slide & step state
  const [slideId, setSlideId] = useState<number>(0);
  const [step, setStep] = useState<number>(0);
  const [isFading, setIsFading] = useState<boolean>(false);
  const [revealAllText, setRevealAllText] = useState<boolean>(false);

  // Display & Classroom tools state
  const [isLightTheme, setIsLightTheme] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [isPanorama, setIsPanorama] = useState<boolean>(false);
  const [panoramaTextDrawerOpen, setPanoramaTextDrawerOpen] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isBlackout, setIsBlackout] = useState<boolean>(false);

  // Performance monitor + Lite Mode (sessionStorage only)
  const [isLiteMode, setIsLiteMode] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(LITE_MODE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [currentFps, setCurrentFps] = useState<number>(60);
  const [lowFpsBanner, setLowFpsBanner] = useState<boolean>(false);
  const lowFpsCountRef = useRef<number>(0);

  // Overlays & Modals
  const [isTocOpen, setIsTocOpen] = useState<boolean>(false);
  const [isJumpOpen, setIsJumpOpen] = useState<boolean>(false);
  const [jumpInput, setJumpInput] = useState<string>('');
  const [isGlossaryOpen, setIsGlossaryOpen] = useState<boolean>(false);
  const [isLecturerOpen, setIsLecturerOpen] = useState<boolean>(false);
  const [popupNotice, setPopupNotice] = useState<string>('');

  // Annotation pen (D), clear (C), laser pointer (T)
  const [drawMode, setDrawMode] = useState<boolean>(false);
  const [laserMode, setLaserMode] = useState<boolean>(false);
  const [clearDrawTick, setClearDrawTick] = useState<number>(0);

  // Timers for Lecturer Mode (1.5-day total & per-chapter elapsed)
  const [totalElapsedSec, setTotalElapsedSec] = useState<number>(0);
  const [chapterElapsedSec, setChapterElapsedSec] = useState<number>(0);
  const lastChapterRef = useRef<SlideChapter>('Mở đầu');

  // Refs for DOM, swipe, BroadcastChannel
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  // Practice bank state
  const [practiceAnswers, setPracticeAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [practiceFilter, setPracticeFilter] = useState<'all' | 'unanswered' | 'wrong' | 'counter'>('all');

  const currentSlide = SLIDE_REGISTRY[slideId] || SLIDE_REGISTRY[0];
  const ActiveScene = currentSlide.Scene;

  // Toggle Lite Mode & persist in sessionStorage
  const toggleLiteMode = useCallback((forceVal?: boolean) => {
    setIsLiteMode((prev) => {
      const next = typeof forceVal === 'boolean' ? forceVal : !prev;
      try {
        sessionStorage.setItem(LITE_MODE_KEY, next ? '1' : '0');
      } catch {
        // Ignore sessionStorage restrictions
      }
      if (next) setLowFpsBanner(false);
      return next;
    });
  }, []);

  // FPS sampling handler from SlideCanvas3D
  const handleFpsSample = useCallback(
    (fps: number) => {
      setCurrentFps(fps);
      if (!isLiteMode && fps > 0 && fps < 40) {
        lowFpsCountRef.current += 1;
        if (lowFpsCountRef.current >= 2) {
          setLowFpsBanner(true);
        }
      } else {
        lowFpsCountRef.current = 0;
      }
    },
    [isLiteMode]
  );

  // Go to slide with smooth 300ms fade transition
  const goToSlide = useCallback((targetId: number, initialStep = 0) => {
    const clamped = Math.max(0, Math.min(SLIDE_REGISTRY.length - 1, targetId));
    if (fadeTimerRef.current) {
      window.clearTimeout(fadeTimerRef.current);
    }
    setIsFading(true);
    fadeTimerRef.current = window.setTimeout(() => {
      const targetSlide = SLIDE_REGISTRY[clamped];
      const safeStep =
        initialStep < 0
          ? Math.max(0, targetSlide.stepsCount - 1)
          : Math.min(Math.max(0, targetSlide.stepsCount - 1), initialStep);

      setSlideId(clamped);
      setStep(safeStep);
      setClearDrawTick((t) => t + 1);
      setIsFading(false);
      setIsTocOpen(false);
      setIsJumpOpen(false);
    }, 150);
  }, []);

  const handleStepForward = useCallback(() => {
    if (step < currentSlide.stepsCount - 1) {
      setStep((s) => s + 1);
    } else if (slideId < SLIDE_REGISTRY.length - 1) {
      goToSlide(slideId + 1, 0);
    }
  }, [step, currentSlide.stepsCount, slideId, goToSlide]);

  const handleStepBackward = useCallback(() => {
    if (step > 0) {
      setStep((s) => s - 1);
    } else if (slideId > 0) {
      goToSlide(slideId - 1, -1);
    }
  }, [step, slideId, goToSlide]);

  // Reset chapter timer when chapter changes
  useEffect(() => {
    if (currentSlide.chapter !== lastChapterRef.current) {
      lastChapterRef.current = currentSlide.chapter;
      setChapterElapsedSec(0);
    }
  }, [currentSlide.chapter]);

  // Lecture Timers tick every second when in lecture mode
  useEffect(() => {
    if (activeTab !== 'lecture') return;
    const id = window.setInterval(() => {
      setTotalElapsedSec((t) => t + 1);
      setChapterElapsedSec((c) => c + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTab]);

  // BroadcastChannel synchronization with secondary Lecturer Window (?lecturer=1)
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(LECTURE_SYNC_CHANNEL);
    channelRef.current = ch;

    ch.onmessage = (ev: MessageEvent<LectureSyncCommand>) => {
      const cmd = ev.data;
      if (!cmd || cmd.type !== 'CMD_NAV') return;
      if (cmd.action === 'next-step') handleStepForward();
      else if (cmd.action === 'prev-step') handleStepBackward();
      else if (cmd.action === 'next-slide') goToSlide(slideId + 1, 0);
      else if (cmd.action === 'prev-slide') goToSlide(slideId - 1, 0);
      else if (cmd.action === 'goto' && typeof cmd.slideId === 'number') goToSlide(cmd.slideId, 0);
      else if (cmd.action === 'request-sync') {
        const payload: LectureSyncPayload = {
          type: 'STATE_SYNC',
          slideId,
          step,
          totalElapsedSec,
          chapterElapsedSec,
        };
        ch.postMessage(payload);
      }
    };

    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, [handleStepForward, handleStepBackward, goToSlide, slideId, step, totalElapsedSec, chapterElapsedSec]);

  useEffect(() => {
    if (!channelRef.current) return;
    const payload: LectureSyncPayload = {
      type: 'STATE_SYNC',
      slideId,
      step,
      totalElapsedSec,
      chapterElapsedSec,
    };
    channelRef.current.postMessage(payload);
  }, [slideId, step, totalElapsedSec, chapterElapsedSec]);

  // Fullscreen state listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = stageWrapperRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback gracefully if iframe blocks fullscreen API
      setIsPanorama((p) => !p);
    }
  }, []);

  const openLecturerWindow = () => {
    const url = `${window.location.origin}${window.location.pathname}?lecturer=1`;
    const win = window.open(url, 'uav-lecturer-window', 'width=1120,height=720');
    if (!win) {
      setPopupNotice('Trình duyệt đang chặn cửa sổ bật lên — bạn có thể xem Ghi chú giảng viên ngay tại bảng bên dưới.');
      window.setTimeout(() => setPopupNotice(''), 5500);
    }
  };

  // Global keyboard shortcuts when lecture tab is active
  useEffect(() => {
    if (activeTab !== 'lecture') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      // Escape always closes active overlays / blackout
      if (e.key === 'Escape') {
        if (isBlackout) {
          setIsBlackout(false);
          return;
        }
        if (isJumpOpen) {
          setIsJumpOpen(false);
          return;
        }
        if (isGlossaryOpen) {
          setIsGlossaryOpen(false);
          return;
        }
        if (isTocOpen) {
          setIsTocOpen(false);
          return;
        }
        return;
      }

      if (isTyping) return;

      // If blackout is active, B wakes it up
      if (isBlackout) {
        if (e.key.toLowerCase() === 'b') {
          e.preventDefault();
          setIsBlackout(false);
        }
        return;
      }

      switch (e.key) {
        case 'ArrowRight':
        case 'PageDown':
        case ' ':
          e.preventDefault();
          handleStepForward();
          break;
        case 'ArrowLeft':
        case 'PageUp':
          e.preventDefault();
          handleStepBackward();
          break;
        case 'Home':
          e.preventDefault();
          goToSlide(0, 0);
          break;
        case 'End':
          e.preventDefault();
          goToSlide(SLIDE_REGISTRY.length - 1, 0);
          break;
        case 'm':
        case 'M':
          e.preventDefault();
          setIsTocOpen((v) => !v);
          break;
        case 'g':
        case 'G':
          e.preventDefault();
          setJumpInput('');
          setIsJumpOpen((v) => !v);
          break;
        case 'b':
        case 'B':
          e.preventDefault();
          setIsBlackout((v) => !v);
          break;
        case 'l':
        case 'L':
          e.preventDefault();
          setShowLabels((v) => !v);
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          setIsPanorama((v) => !v);
          break;
        case 'p':
        case 'P':
          e.preventDefault();
          setIsLecturerOpen((v) => !v);
          break;
        case 'd':
        case 'D':
          e.preventDefault();
          setDrawMode((v) => !v);
          setLaserMode(false);
          break;
        case 'c':
        case 'C':
          e.preventDefault();
          setClearDrawTick((t) => t + 1);
          break;
        case 't':
        case 'T':
          e.preventDefault();
          setLaserMode((v) => !v);
          setDrawMode(false);
          break;
        case 'a':
        case 'A':
          e.preventDefault();
          setIsGlossaryOpen((v) => !v);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeTab,
    isBlackout,
    isJumpOpen,
    isGlossaryOpen,
    isTocOpen,
    handleStepForward,
    handleStepBackward,
    goToSlide,
  ]);

  // Progressive bullet calculation
  const visibleBulletsCount = useMemo(() => {
    if (revealAllText || currentSlide.stepsCount <= 1) {
      return currentSlide.bullets.length;
    }
    return Math.min(
      currentSlide.bullets.length,
      Math.max(1, Math.ceil(((step + 1) / currentSlide.stepsCount) * currentSlide.bullets.length))
    );
  }, [revealAllText, currentSlide.stepsCount, currentSlide.bullets.length, step]);

  // Practice statistics
  const answeredCount = Object.keys(practiceAnswers).length;
  const correctPracticeCount = useMemo(() => {
    return questions.reduce((acc, q) => {
      if (practiceAnswers[q.id] === q.correctAnswer) return acc + 1;
      return acc;
    }, 0);
  }, [questions, practiceAnswers]);
  const practiceAccuracy = answeredCount > 0 ? Math.round((correctPracticeCount / answeredCount) * 100) : 0;

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const text = `${q.question} ${q.explanation || ''}`.toLowerCase();
      const matchesSearch = !searchTerm.trim() || text.includes(searchTerm.toLowerCase());
      if (!matchesSearch) return false;
      if (practiceFilter === 'unanswered') return !practiceAnswers[q.id];
      if (practiceFilter === 'wrong') return Boolean(practiceAnswers[q.id]) && practiceAnswers[q.id] !== q.correctAnswer;
      if (practiceFilter === 'counter') {
        const keywords = ['chế áp', 'đối phó', 'xâm nhập', 'cấm bay', 'nhảy tần', 'im lặng vô tuyến', 'fail-safe', 'rth', 'geofence', 'flyaway', 'nguy hiểm', 'an toàn'];
        return keywords.some((kw) => text.includes(kw));
      }
      return true;
    });
  }, [questions, searchTerm, practiceFilter, practiceAnswers]);

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(jumpInput.trim(), 10);
    if (!Number.isNaN(num)) {
      goToSlide(num, 0);
    }
  };

  // Touch swipe handler on non-3D areas (left text pane / header)
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) handleStepForward();
      else handleStepBackward();
    }
  };

  const progressPct = Math.round(((slideId + 1) / SLIDE_REGISTRY.length) * 100);

  return (
    <>
      <div className="no-print max-w-[1600px] mx-auto px-3 sm:px-5 py-3 sm:py-4 animate-fade-in">
        {/* Top Application Workspace Strip */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl px-4 py-3 mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToModeSelect}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Chọn lại nội dung</span>
            </button>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white truncate">
                Nội dung (1): Đào tạo &amp; Ôn luyện lý thuyết
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Học viên: {candidate.fullName} · {candidate.rank} · {candidate.unit}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Switch between 43-Slide 3D Lecture & 50-Question Bank */}
            <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab('lecture')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'lecture'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Bài giảng 3D (43 Slide)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('practice')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'practice'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Ôn ngân hàng ({questions.length} câu)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                onAskAI(
                  `Học viên đang xem Slide ${currentSlide.id}/42: "${currentSlide.title}" (${currentSlide.chapter} - ${currentSlide.section}).\nNội dung chính:\n- ${currentSlide.bullets.join('\n- ')}\nGhi nhớ: ${currentSlide.remember}`
                )
              }
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Hỏi AI</span>
            </button>

            <button
              type="button"
              onClick={onStartExam}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Chuyển sang Kiểm tra</span>
            </button>
          </div>
        </div>

        {/* =====================================================================
            TAB 1: INTERACTIVE 43-SLIDE 3D LECTURE STAGE
            =================================================================== */}
        {activeTab === 'lecture' && (
          <div ref={stageWrapperRef} className="flex flex-col gap-3">
            {/* 16:9 Scalable Tactical Stage */}
            <div
              ref={stageBoxRef}
              className={`relative w-full overflow-hidden rounded-2xl border transition-colors duration-300 flex flex-col ${
                isFullscreen ? 'h-screen rounded-none border-0' : 'lg:aspect-video min-h-[640px] lg:min-h-0'
              } ${
                isLightTheme
                  ? 'hud-grid-light border-slate-300 text-slate-900'
                  : 'hud-grid-dark border-cyan-500/25 text-slate-100'
              }`}
            >
              {/* Stage Top HUD Bar */}
              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className={`relative z-20 px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${
                  isLightTheme
                    ? 'bg-white/90 border-slate-200 text-slate-800'
                    : 'bg-[#080E1B]/95 border-slate-800/90 text-slate-200'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`px-2.5 py-1 rounded-md border font-semibold text-xs whitespace-nowrap ${
                      isLightTheme
                        ? 'bg-cyan-50 border-cyan-300 text-cyan-800'
                        : 'bg-cyan-500/15 border-cyan-500/35 text-cyan-400'
                    }`}
                  >
                    Bài giảng UAV - Huấn luyện đầu khóa
                  </span>
                  <span
                    className={`hidden sm:inline text-xs font-mono truncate ${
                      isLightTheme ? 'text-slate-600' : 'text-slate-400'
                    }`}
                  >
                    {currentSlide.chapter} · {currentSlide.section}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-white font-mono font-bold text-xs tabular-nums whitespace-nowrap">
                    Slide {currentSlide.id} / {SLIDE_REGISTRY.length - 1}
                  </span>
                </div>

                {/* Classroom & Presenter Toolbar */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsTocOpen(true)}
                    title="Mục lục theo chương (Phím M)"
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border cursor-pointer transition-colors ${
                      isLightTheme
                        ? 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800'
                        : 'bg-slate-900 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    <ListTree className={`w-3.5 h-3.5 ${isLightTheme ? 'text-cyan-700' : 'text-cyan-400'}`} />
                    <span className="hidden xl:inline">Mục lục (M)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setJumpInput('');
                      setIsJumpOpen(true);
                    }}
                    title="Nhảy tới slide số (Phím G)"
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border cursor-pointer transition-colors ${
                      isLightTheme
                        ? 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800'
                        : 'bg-slate-900 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    <Hash className={`w-3.5 h-3.5 ${isLightTheme ? 'text-cyan-700' : 'text-cyan-400'}`} />
                    <span className="hidden xl:inline">Tới (G)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowLabels((v) => !v)}
                    title="Bật/tắt nhãn 3D (Phím L)"
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border cursor-pointer transition-colors ${
                      showLabels
                        ? isLightTheme
                          ? 'bg-cyan-100 border-cyan-400 text-cyan-900'
                          : 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                        : isLightTheme
                          ? 'bg-slate-100 border-slate-300 text-slate-500'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    {showLabels ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span className="hidden xl:inline">Nhãn (L)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsPanorama((v) => !v)}
                    title="Toàn cảnh 3D (Phím F)"
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border cursor-pointer transition-colors ${
                      isPanorama
                        ? 'bg-cyan-600 border-cyan-400 text-white'
                        : isLightTheme
                          ? 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800'
                          : 'bg-slate-900 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    {isPanorama ? <PanelLeftOpen className="w-3.5 h-3.5" /> : <PanelLeftClose className="w-3.5 h-3.5" />}
                    <span className="hidden xl:inline">3D rộng (F)</span>
                  </button>

                  {isPanorama && (
                    <button
                      type="button"
                      onClick={() => setPanoramaTextDrawerOpen((v) => !v)}
                      title="Mở/ẩn khung nội dung chữ khi đang ở chế độ 3D rộng"
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border cursor-pointer transition-colors ${
                        panoramaTextDrawerOpen
                          ? 'bg-indigo-600 border-indigo-400 text-white'
                          : isLightTheme
                            ? 'bg-indigo-50 border-indigo-300 text-indigo-800 hover:bg-indigo-100'
                            : 'bg-slate-800 border-cyan-500/40 text-cyan-300 hover:bg-slate-700'
                      }`}
                    >
                      <PanelLeftOpen className="w-3.5 h-3.5" />
                      <span>{panoramaTextDrawerOpen ? 'Ẩn chữ' : 'Mở chữ'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setDrawMode((v) => !v);
                      setLaserMode(false);
                    }}
                    title="Bút vẽ đỏ trực tiếp (Phím D)"
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border cursor-pointer transition-colors ${
                      drawMode
                        ? 'bg-red-600 border-red-400 text-white'
                        : isLightTheme
                          ? 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800'
                          : 'bg-slate-900 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    <span className="hidden 2xl:inline">Vẽ (D)</span>
                  </button>

                  {drawMode && (
                    <button
                      type="button"
                      onClick={() => setClearDrawTick((t) => t + 1)}
                      title="Xóa nét vẽ (Phím C)"
                      className="px-2 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border bg-slate-900 border-red-500/40 text-red-300 hover:bg-red-950/50 cursor-pointer"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      <span>Xóa (C)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setLaserMode((v) => !v);
                      setDrawMode(false);
                    }}
                    title="Con trỏ laser đỏ (Phím T)"
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border cursor-pointer transition-colors ${
                      laserMode
                        ? 'bg-rose-600 border-rose-400 text-white'
                        : isLightTheme
                          ? 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800'
                          : 'bg-slate-900 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    <Pointer className="w-3.5 h-3.5" />
                    <span className="hidden 2xl:inline">Laser (T)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsGlossaryOpen(true)}
                    title="Danh mục chữ viết tắt (Phím A)"
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border cursor-pointer transition-colors ${
                      isLightTheme
                        ? 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800'
                        : 'bg-slate-900 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    <BookText className={`w-3.5 h-3.5 ${isLightTheme ? 'text-amber-600' : 'text-amber-400'}`} />
                    <span className="hidden xl:inline">Thuật ngữ (A)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsLecturerOpen((v) => !v)}
                    title="Chế độ giảng viên & Đồng hồ (Phím P)"
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border cursor-pointer transition-colors ${
                      isLecturerOpen
                        ? 'bg-amber-600 border-amber-400 text-white'
                        : isLightTheme
                          ? 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800'
                          : 'bg-slate-900 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span className="hidden xl:inline">Giảng viên (P)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleLiteMode()}
                    title={`Chế độ nhẹ 3D (FPS hiện tại: ${currentFps})`}
                    className={`px-2 py-1.5 rounded-lg text-xs font-mono flex items-center gap-1 border cursor-pointer transition-colors ${
                      isLiteMode
                        ? isLightTheme
                          ? 'bg-emerald-100 border-emerald-400 text-emerald-800'
                          : 'bg-emerald-600/25 border-emerald-500/60 text-emerald-300'
                        : currentFps < 40
                          ? isLightTheme
                            ? 'bg-amber-100 border-amber-400 text-amber-800'
                            : 'bg-amber-600/25 border-amber-500/60 text-amber-300'
                          : isLightTheme
                            ? 'bg-slate-100 border-slate-300 text-slate-700'
                            : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    <Gauge className="w-3.5 h-3.5" />
                    <span>{isLiteMode ? 'Nhẹ' : `${currentFps}fps`}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsLightTheme((v) => !v)}
                    title="Chuyển giao diện Sáng / Tối"
                    className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                      isLightTheme
                        ? 'bg-slate-100 border-slate-300 text-amber-600 hover:bg-slate-200'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    {isLightTheme ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    title="In ghi chú giảng viên (A4)"
                    className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                      isLightTheme
                        ? 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800'
                        : 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsBlackout(true)}
                    title="Tạm tắt màn hình chiếu (Phím B)"
                    className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                      isLightTheme
                        ? 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800'
                        : 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <MonitorOff className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    title="Toàn màn hình trình chiếu"
                    className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                      isLightTheme
                        ? 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-800'
                        : 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Low-FPS Performance Recommendation Banner */}
              {lowFpsBanner && !isLiteMode && (
                <div className="relative z-20 px-4 py-2 bg-amber-950/90 border-b border-amber-500/40 flex items-center justify-between gap-3 text-xs text-amber-200">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      Tốc độ khung hình 3D đang ở mức thấp ({currentFps} FPS). Khuyến nghị bật{' '}
                      <strong>Chế độ nhẹ</strong> để giảm bóng đổ và mượt hơn trên máy chiếu/laptop.
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleLiteMode(true)}
                      className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold cursor-pointer"
                    >
                      Bật Chế độ nhẹ
                    </button>
                    <button
                      type="button"
                      onClick={() => setLowFpsBanner(false)}
                      className="text-amber-300 hover:text-white px-1 cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>
                </div>
              )}

              {/* Main Split Body (300ms fade transition on slide change) */}
              <div
                className={`relative flex-1 min-h-0 flex flex-col lg:flex-row transition-opacity duration-300 ${
                  isFading ? 'opacity-0' : 'opacity-100'
                }`}
              >
                {/* Left 38% Text Column (collapsed into optional toggleable sidebar in Panorama mode) */}
                {(!isPanorama || panoramaTextDrawerOpen) && (
                  <div
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                    className={`${
                      isPanorama
                        ? 'absolute left-3 top-3 bottom-3 z-30 w-[92%] sm:w-[420px] rounded-xl shadow-2xl border backdrop-blur-md'
                        : 'w-full lg:w-[38%] shrink-0 border-b lg:border-b-0 lg:border-r'
                    } flex flex-col justify-between p-4 sm:p-6 overflow-y-auto ${
                      isLightTheme
                        ? 'bg-white/95 border-slate-200 text-slate-900'
                        : 'bg-[#0B1220]/95 border-slate-800/90 text-slate-100'
                    }`}
                  >
                    <div>
                      {/* Section Pill + Panorama close */}
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span
                          className={`text-xs font-mono font-semibold uppercase tracking-wider ${
                            isLightTheme ? 'text-cyan-700' : 'text-cyan-400'
                          }`}
                        >
                          {currentSlide.chapter} · {currentSlide.section}
                        </span>
                        {isPanorama && (
                          <button
                            type="button"
                            onClick={() => setPanoramaTextDrawerOpen(false)}
                            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {/* Slide Title (>=40px on large 1080p presentation displays) */}
                      <h1
                        className={`text-2xl sm:text-3xl xl:text-[34px] 2xl:text-[40px] font-extrabold leading-[1.15] tracking-tight mb-3 ${
                          isLightTheme ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {currentSlide.title}
                      </h1>

                      {currentSlide.subtitle && (
                        <p
                          className={`text-sm sm:text-base mb-4 leading-relaxed ${
                            isLightTheme ? 'text-slate-600' : 'text-slate-300'
                          }`}
                        >
                          {currentSlide.subtitle}
                        </p>
                      )}

                      {/* Step Label Chip if defined */}
                      {currentSlide.stepLabels && currentSlide.stepLabels[step] && (
                        <div
                          className={`mb-3 inline-flex items-center gap-2 px-3 py-1 rounded-lg border text-xs font-semibold ${
                            isLightTheme
                              ? 'bg-cyan-50 border-cyan-300 text-cyan-800'
                              : 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            Bước {step + 1}/{currentSlide.stepsCount}: {currentSlide.stepLabels[step]}
                          </span>
                        </div>
                      )}

                      {/* Progressive Bullets (>=22px scaled on 1080p) */}
                      <ul className="space-y-2.5 sm:space-y-3 mt-1">
                        {currentSlide.bullets.slice(0, visibleBulletsCount).map((bullet, idx) => (
                          <li
                            key={idx}
                            className={`flex items-start gap-2.5 text-sm sm:text-base xl:text-[19px] 2xl:text-[22px] leading-snug animate-fade-in ${
                              isLightTheme ? 'text-slate-800' : 'text-slate-100'
                            }`}
                          >
                            <span className="w-2 h-2 rounded-full bg-cyan-500 mt-2.5 shrink-0" />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>

                      {visibleBulletsCount < currentSlide.bullets.length && (
                        <div className="mt-3 flex items-center gap-3">
                          <button
                            type="button"
                            onClick={handleStepForward}
                            className={`text-xs font-semibold cursor-pointer ${
                              isLightTheme ? 'text-cyan-700 hover:text-cyan-900' : 'text-cyan-400 hover:text-cyan-300'
                            }`}
                          >
                            + Nhấn Space hoặc mũi tên phải để hiện tiếp ({visibleBulletsCount}/
                            {currentSlide.bullets.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setRevealAllText(true)}
                            className={`text-xs underline cursor-pointer ${
                              isLightTheme ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            Hiện hết
                          </button>
                        </div>
                      )}
                      {revealAllText && currentSlide.stepsCount > 1 && (
                        <button
                          type="button"
                          onClick={() => setRevealAllText(false)}
                          className="mt-2 text-[11px] text-slate-400 hover:text-slate-200 underline cursor-pointer"
                        >
                          Khôi phục tiết lộ từng bước
                        </button>
                      )}
                    </div>

                    {/* Key Remember Box */}
                    <div
                      className={`mt-5 p-3.5 rounded-xl border text-xs sm:text-sm leading-relaxed flex items-start gap-2.5 ${
                        isLightTheme
                          ? 'bg-amber-50 border-amber-300 text-amber-950'
                          : 'bg-amber-500/10 border-amber-500/35 text-amber-100'
                      }`}
                    >
                      <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <strong className={isLightTheme ? 'text-amber-800' : 'text-amber-300'}>
                          Ghi nhớ:{' '}
                        </strong>
                        {currentSlide.remember}
                      </div>
                    </div>
                  </div>
                )}

                {/* Right 62% (or 100% in Panorama mode) 3D Viewport */}
                <div className="relative flex-1 min-h-[360px] lg:min-h-0">
                  {isPanorama && !panoramaTextDrawerOpen && (
                    <button
                      type="button"
                      onClick={() => setPanoramaTextDrawerOpen(true)}
                      title="Mở khung nội dung chữ"
                      className={`absolute left-0 top-1/2 -translate-y-1/2 z-20 px-2 py-3 rounded-r-xl border border-l-0 shadow-lg text-xs font-semibold flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                        isLightTheme
                          ? 'bg-white/95 border-slate-300 text-cyan-800 hover:bg-cyan-50'
                          : 'bg-slate-950/90 border-cyan-500/45 text-cyan-300 hover:text-white hover:bg-slate-900'
                      }`}
                    >
                      <PanelLeftOpen className="w-4 h-4" />
                      <span className="[writing-mode:vertical-rl] rotate-180 tracking-wide">
                        Nội dung chữ
                      </span>
                    </button>
                  )}

                  <ActiveScene
                    key={currentSlide.id}
                    step={step}
                    isLiteMode={isLiteMode}
                    isLightTheme={isLightTheme}
                    showLabels={showLabels}
                    onGoToSlide={(target) => goToSlide(target, 0)}
                    onFpsSample={handleFpsSample}
                    onStepRequest={(nextStep) =>
                      setStep(Math.max(0, Math.min(currentSlide.stepsCount - 1, nextStep)))
                    }
                  />
                </div>
              </div>

              {/* Annotation Drawing & Laser Pointer Overlay */}
              <AnnotationOverlay
                drawMode={drawMode}
                laserMode={laserMode}
                clearTrigger={clearDrawTick}
                containerRef={stageBoxRef}
              />

              {/* Stage Bottom Footer + Progress Bar + Navigation */}
              <div
                className={`relative z-20 px-4 py-2 border-t flex flex-col gap-1.5 ${
                  isLightTheme
                    ? 'bg-white/95 border-slate-200 text-slate-700'
                    : 'bg-[#080E1B]/95 border-slate-800/90 text-slate-300'
                }`}
              >
                {/* Clickable Progress Bar across 43 slides */}
                <div className="flex items-center gap-1 h-2">
                  {SLIDE_REGISTRY.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => goToSlide(s.id, 0)}
                      title={`Slide ${s.id}: ${s.title}`}
                      className={`h-1.5 flex-1 rounded-full transition-all cursor-pointer ${
                        s.id === slideId
                          ? 'bg-cyan-400 h-2'
                          : s.id < slideId
                            ? 'bg-cyan-700/80 hover:bg-cyan-500'
                            : isLightTheme
                              ? 'bg-slate-200 hover:bg-slate-400'
                              : 'bg-slate-800 hover:bg-slate-600'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[11px] font-medium opacity-80">
                    Tài liệu phục vụ huấn luyện nội bộ · Tiến độ {progressPct}%
                  </span>

                  {/* Step & Slide Navigators */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={slideId === 0 && step === 0}
                      onClick={handleStepBackward}
                      className={`px-3 py-1 rounded-lg border font-semibold flex items-center gap-1 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                        isLightTheme
                          ? 'bg-slate-100 border-slate-300 hover:bg-slate-200'
                          : 'bg-slate-900 border-slate-700 hover:bg-slate-800'
                      }`}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Trước</span>
                    </button>

                    <span className="font-mono text-[11px] text-slate-400 tabular-nums px-1">
                      Bước {step + 1}/{Math.max(1, currentSlide.stepsCount)}
                    </span>

                    <button
                      type="button"
                      disabled={slideId === SLIDE_REGISTRY.length - 1 && step >= currentSlide.stepsCount - 1}
                      onClick={handleStepForward}
                      className="px-3.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center gap-1 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <span>Tiếp theo</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Blackout Overlay (Key B / Esc) */}
              {isBlackout && (
                <div
                  onClick={() => setIsBlackout(false)}
                  className="absolute inset-0 z-50 bg-black flex flex-col items-center justify-center cursor-pointer"
                >
                  <p className="text-slate-600 text-sm">
                    Màn hình tạm tắt · Nhấn phím B, Esc hoặc bấm chuột để tiếp tục trình chiếu
                  </p>
                </div>
              )}

              {/* Chapter Table of Contents Drawer (Key M) */}
              {isTocOpen && (
                <div
                  className="absolute inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex"
                  onClick={() => setIsTocOpen(false)}
                >
                  <div
                    className="w-full max-w-md h-full bg-[#0D1526] border-r border-cyan-500/30 p-5 flex flex-col overflow-hidden"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                      <h3 className="text-base font-bold text-white">
                        Mục lục 43 Slide theo Chương
                      </h3>
                      <button
                        type="button"
                        onClick={() => setIsTocOpen(false)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex-1 overflow-y-auto mt-3 space-y-4 pr-1">
                      {CHAPTER_ORDER.map((chap) => {
                        const items = SLIDE_REGISTRY.filter((s) => s.chapter === chap);
                        return (
                          <div key={chap}>
                            <div className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-2">
                              {chap} ({items.length} slide)
                            </div>
                            <div className="space-y-1">
                              {items.map((s) => (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() => goToSlide(s.id, 0)}
                                  className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-start gap-2 transition-colors cursor-pointer ${
                                    s.id === slideId
                                      ? 'bg-cyan-600/25 border border-cyan-500/60 text-white font-semibold'
                                      : 'hover:bg-slate-800/70 text-slate-300'
                                  }`}
                                >
                                  <span className="font-mono text-cyan-400 shrink-0">
                                    {String(s.id).padStart(2, '0')}
                                  </span>
                                  <span className="leading-snug">{s.title}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Jump to Slide Modal (Key G) */}
              {isJumpOpen && (
                <div
                  className="absolute inset-0 z-40 bg-slate-950/70 flex items-center justify-center p-4"
                  onClick={() => setIsJumpOpen(false)}
                >
                  <form
                    onSubmit={handleJumpSubmit}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-xs bg-[#0F172A] border border-cyan-500/40 rounded-2xl p-5 shadow-2xl"
                  >
                    <h4 className="text-sm font-bold text-white mb-2">
                      Đi nhanh tới Slide (0 – {SLIDE_REGISTRY.length - 1})
                    </h4>
                    <input
                      type="number"
                      min={0}
                      max={SLIDE_REGISTRY.length - 1}
                      value={jumpInput}
                      onChange={(e) => setJumpInput(e.target.value)}
                      autoFocus
                      placeholder="Nhập số slide..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm focus:outline-none focus:border-cyan-400 mb-3"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsJumpOpen(false)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-300 cursor-pointer"
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-lg bg-cyan-600 text-xs font-bold text-white cursor-pointer"
                      >
                        Đi tới
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* Lecturer Console Drawer (Key P — hidden completely when off so big projector stays clean) */}
            {isLecturerOpen && (
              <div className="bg-[#0F172A] border border-amber-500/40 rounded-2xl p-4 sm:p-5 animate-fade-in">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                    <UserCheck className="w-4 h-4" />
                    <span>Ghi chú Giảng viên — Slide {currentSlide.id}/42</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center gap-1.5 font-mono text-cyan-300">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Chương: {formatDurationHMS(chapterElapsedSec)}</span>
                    </div>
                    <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-amber-300">
                      Tổng 1,5 ngày: {formatDurationHMS(totalElapsedSec)} / 12:00:00
                    </div>
                    <button
                      type="button"
                      onClick={openLecturerWindow}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Mở cửa sổ giảng viên</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>In ghi chú giảng viên</span>
                    </button>
                  </div>
                </div>

                {popupNotice && (
                  <p className="mb-3 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
                    {popupNotice}
                  </p>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                    <div className="text-[11px] uppercase tracking-wider font-bold text-amber-400 mb-1">
                      Nội dung truyền đạt chi tiết
                    </div>
                    <p className="text-slate-200 leading-relaxed">{currentSlide.notes}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-cyan-950/30 border border-cyan-500/30">
                    <div className="text-[11px] uppercase tracking-wider font-bold text-cyan-400 mb-1">
                      Câu hỏi gợi mở tương tác học viên
                    </div>
                    <p className="text-cyan-100 leading-relaxed">{currentSlide.promptQuestion}</p>
                  </div>
                </div>

                <div className="mt-3 text-[11px] text-slate-400 flex flex-wrap gap-x-4 gap-y-1">
                  <span>Phím tắt:</span>
                  <span>Space / → : Tiến bước</span>
                  <span>← : Lùi</span>
                  <span>M : Mục lục</span>
                  <span>G : Nhảy slide</span>
                  <span>F : 3D toàn cảnh</span>
                  <span>L : Nhãn 3D</span>
                  <span>D / C : Vẽ / Xóa</span>
                  <span>T : Laser</span>
                  <span>A : Thuật ngữ</span>
                  <span>B : Tắt màn</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =====================================================================
            TAB 2: INTERACTIVE PRACTICE QUESTIONS BANK (50 QUESTIONS)
            =================================================================== */}
        {activeTab === 'practice' && (
          <div className="space-y-6">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <div className="flex items-center gap-2 text-slate-300">
                  <span>Đã ôn luyện:</span>
                  <strong className="text-white font-mono tabular-nums">
                    {answeredCount}/{questions.length}
                  </strong>
                </div>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <div className="flex items-center gap-2 text-slate-300">
                  <span>Trả lời đúng:</span>
                  <strong className="text-emerald-400 font-mono tabular-nums">
                    {correctPracticeCount} ({practiceAccuracy}%)
                  </strong>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Tìm kiếm câu hỏi..."
                    className="pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 w-48 sm:w-56"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl">
                  {[
                    { key: 'all', label: 'Tất cả' },
                    { key: 'counter', label: 'Đối phó & An toàn' },
                    { key: 'unanswered', label: 'Chưa làm' },
                    { key: 'wrong', label: 'Làm sai' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setPracticeFilter(tab.key as typeof practiceFilter)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        practiceFilter === tab.key
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {answeredCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setPracticeAnswers({})}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Làm lại</span>
                  </button>
                )}
              </div>
            </div>

            {filteredQuestions.length === 0 ? (
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-12 text-center">
                <BookOpen className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-300">
                  Không có câu hỏi nào phù hợp với bộ lọc hiện tại
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setPracticeFilter('all');
                  }}
                  className="mt-3 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-sky-400 cursor-pointer"
                >
                  Hiển thị tất cả câu hỏi
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {filteredQuestions.map((q, idx) => {
                  const selectedOpt = practiceAnswers[q.id];
                  const hasAnswered = Boolean(selectedOpt);
                  const isCorrect = selectedOpt === q.correctAnswer;

                  return (
                    <div
                      key={q.id}
                      className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                        <span className="text-xs font-mono font-semibold text-sky-400">
                          Câu hỏi {idx + 1} (Mã #{q.id})
                        </span>

                        {hasAnswered && (
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                              isCorrect ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {isCorrect ? (
                              <>
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Chính xác</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-4 h-4" />
                                <span>Chưa đúng · Đáp án đúng: {q.correctAnswer}</span>
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      <h4 className="text-base font-semibold text-white leading-relaxed mb-4">
                        {q.question}
                      </h4>

                      <div className="grid grid-cols-1 gap-2.5">
                        {q.options.map((opt) => {
                          const isThisSelected = selectedOpt === opt.key;
                          const isThisCorrect = opt.key === q.correctAnswer;

                          let optionStyle =
                            'bg-slate-950/60 border-slate-800 text-slate-300 hover:bg-slate-800/70 hover:border-slate-700';

                          if (hasAnswered) {
                            if (isThisCorrect) {
                              optionStyle = 'bg-emerald-950/40 border-emerald-500/70 text-emerald-100';
                            } else if (isThisSelected && !isThisCorrect) {
                              optionStyle = 'bg-rose-950/40 border-rose-500/70 text-rose-100';
                            } else {
                              optionStyle = 'bg-slate-950/40 border-slate-800/60 text-slate-500';
                            }
                          }

                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() =>
                                setPracticeAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: opt.key,
                                }))
                              }
                              className={`w-full text-left p-3.5 rounded-xl border text-sm flex items-start gap-3 transition-colors cursor-pointer ${optionStyle}`}
                            >
                              <span
                                className={`font-mono font-bold px-2 py-0.5 rounded text-xs shrink-0 ${
                                  hasAnswered && isThisCorrect
                                    ? 'bg-emerald-600 text-white'
                                    : hasAnswered && isThisSelected && !isThisCorrect
                                      ? 'bg-rose-600 text-white'
                                      : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                {opt.key}
                              </span>
                              <span className="flex-1 leading-relaxed">{opt.text}</span>
                              {hasAnswered && isThisCorrect && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                              )}
                              {hasAnswered && isThisSelected && !isThisCorrect && (
                                <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {hasAnswered && (
                        <div className="mt-4 pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="text-xs sm:text-sm text-slate-300 leading-relaxed flex-1">
                            <strong className="text-sky-300">Giải thích chuyên môn: </strong>
                            {q.explanation || 'Đáp án chuẩn theo quy định kỹ thuật và giáo trình đào tạo UAV.'}
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              onAskAI(
                                `Câu hỏi ôn luyện: "${q.question}"\nCác lựa chọn:\n${q.options
                                  .map((o) => `${o.key}. ${o.text}`)
                                  .join('\n')}\nĐáp án đúng: ${q.correctAnswer}\nGiải thích hiện có: ${q.explanation || 'Không có'}`
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-sky-300 hover:text-white transition-colors cursor-pointer shrink-0 whitespace-nowrap self-start"
                          >
                            <Bot className="w-3.5 h-3.5" />
                            <span>Hỏi AI giải thích thêm</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Glossary Modal (Key A) */}
        <GlossaryModal isOpen={isGlossaryOpen} onClose={() => setIsGlossaryOpen(false)} />
      </div>

      {/* Print-Only Lecturer Notes Sheet (all 43 slides) */}
      <PrintNotesSheet />
    </>
  );
};
