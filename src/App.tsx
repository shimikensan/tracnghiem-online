/**
 * ====================================================================================================
 * 🚁 HỆ THỐNG THI TRẮC NGHIỆM CHUYÊN NGÀNH UAV (UNMANNED AERIAL VEHICLE)
 * Tích hợp ReactJS + TailwindCSS + Firebase Firestore (`exam_questions` & `exam_results`)
 * 
 * 📌 HƯỚNG DẪN CẤU HÌNH & QUẢN LÝ DÀNH CHO BẠN:
 * 1. TRANG QUẢN TRỊ CÂU HỎI VÀ KẾT QUẢ:
 *    - Bấm nút "Quản Lý" trên thanh Header để truy cập trực tiếp.
 *    - Tab 1: Quản lý ngân hàng câu hỏi (Thêm/Sửa/Xóa, Đồng bộ lên Firestore `exam_questions`, Nhập/Xuất JSON).
 *    - Tab 2: Quản lý kết quả thí sinh (Xem bảng điểm `exam_results`, bộ lọc, xem chi tiết bài làm, xuất CSV/Excel).
 * 
 * 2. VỊ TRÍ DÁN FIREBASE CONFIG:
 *    - Mở file `src/services/firebase.ts`, tìm đối tượng `defaultFirebaseConfig` để dán API Key của bạn.
 *    - Hoặc bấm nút "Firebase Config" trực tiếp trên thanh menu trên cùng của ứng dụng!
 * 
 * 3. BỘ SƯU TẬP FIRESTORE TỰ ĐỘNG SỬ DỤNG:
 *    - Collection `exam_questions`: Lưu trữ ngân hàng câu hỏi trắc nghiệm đồng bộ máy chủ.
 *    - Collection `exam_results`: Lưu trữ kết quả thi của thí sinh kèm thời gian nộp bài.
 * ====================================================================================================
 */

import React, { useState, useEffect } from 'react';
import { UserCandidate, Question } from './types/quiz';
import { UAV_QUESTIONS, selectRandomQuestions, EXAM_QUESTION_COUNT } from './data/uavQuestions';
import { fetchQuestionsFromFirestore } from './services/firebase';
import { Header } from './components/Header';
import { WelcomeScreen } from './components/WelcomeScreen';
import { ModeSelectionScreen } from './components/ModeSelectionScreen';
import { TrainingScreen } from './components/TrainingScreen';
import { QuizScreen } from './components/QuizScreen';
import { ResultScreen } from './components/ResultScreen';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminPasswordModal } from './components/AdminPasswordModal';
import { FirebaseConfigModal } from './components/FirebaseConfigModal';
import { HistoryModal } from './components/HistoryModal';
import { ChatbotModal } from './components/ChatbotModal';
import { LecturerSyncView } from './components/lecture/LecturerSyncView';
import { isAdminAuthenticated, logoutAdmin } from './services/auth';
import { TacticalEWBackground } from './components/TacticalEWBackground';
import { TacticalCombatSimScreen } from './components/TacticalCombatSimScreen';
import { TacticalCombat3DSimScreen } from './components/TacticalCombat3DSimScreen';
import { TacticalCombatHubScreen } from './components/TacticalCombatHubScreen';
import { DroneAssemblySimScreen } from './components/DroneAssemblySimScreen';
import { LoginModal } from './components/LoginModal';
import { Plane, LayoutDashboard, Bot } from 'lucide-react';

export default function App() {
  const isLecturerPopup =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('lecturer') === '1';

  if (isLecturerPopup) {
    return <LecturerSyncView />;
  }

  return <MainApp />;
}

function MainApp() {
  // Trạng thái luồng màn hình: 'welcome' -> 'mode-select' -> 'training' | 'quiz' | 'assembly-sim' | 'tactical-select' | 'tactical-sim' | 'tactical-sim-3d' -> 'result' | 'admin'
  const [screen, setScreen] = useState<'welcome' | 'mode-select' | 'training' | 'quiz' | 'assembly-sim' | 'tactical-select' | 'tactical-sim' | 'tactical-sim-3d' | 'result' | 'admin'>('welcome');

  // Ngân hàng toàn bộ câu hỏi (tải từ Firestore hoặc mặc định 50 câu)
  const [allQuestions, setAllQuestions] = useState<Question[]>(UAV_QUESTIONS);

  // Bộ câu hỏi được chọn ngẫu nhiên cho lượt thi của thí sinh (30 câu)
  const [examQuestions, setExamQuestions] = useState<Question[]>(() => 
    selectRandomQuestions(UAV_QUESTIONS, EXAM_QUESTION_COUNT)
  );

  // Thông tin thí sinh đăng ký
  const [candidate, setCandidate] = useState<UserCandidate | null>(null);

  // Đáp án thí sinh đã chọn: { [questionId]: 'A' | 'B' | 'C' | 'D' }
  const [userAnswers, setUserAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});

  // Thời gian làm bài thực tế (tính bằng giây)
  const [timeSpentSeconds, setTimeSpentSeconds] = useState<number>(0);

  // Quản lý Modal Cấu hình Firebase & Modal Xem Lịch Sử Điểm Thi & Mật khẩu Admin & Chatbot AI
  const [isFirebaseModalOpen, setIsFirebaseModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isAdminPasswordModalOpen, setIsAdminPasswordModalOpen] = useState(false);
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [chatContext, setChatContext] = useState<string>('');

  // Tải toàn bộ câu hỏi từ Firestore khi khởi động
  const loadDynamicQuestions = async () => {
    try {
      const res = await fetchQuestionsFromFirestore(UAV_QUESTIONS);
      if (res.questions && res.questions.length > 0) {
        setAllQuestions(res.questions);
      }
    } catch (err) {
      console.warn('Sử dụng câu hỏi dự phòng:', err);
    }
  };

  useEffect(() => {
    loadDynamicQuestions();
  }, []);

  // Sau khi người học nhập thông tin đăng nhập -> đóng modal và chuyển sang màn hình chọn nội dung
  const handleCandidateLogin = (candidateData: UserCandidate) => {
    setCandidate(candidateData);
    setIsLoginModalOpen(false);
    setScreen('mode-select');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Bắt đầu nội dung (1) Đào tạo
  const handleSelectTraining = () => {
    setScreen('training');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Bắt đầu nội dung (3) Mô phỏng lắp ráp UAV
  const handleSelectAssemblySim = () => {
    setScreen('assembly-sim');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Mở mục (4) Mô phỏng tác chiến UAV (gồm 2D và 3D)
  const handleSelectTacticalSim = () => {
    setScreen('tactical-select');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTactical2D = () => {
    setScreen('tactical-sim');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTactical3D = () => {
    setScreen('tactical-sim-3d');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Bắt đầu nội dung (2) Kiểm tra (chọn ngẫu nhiên 30 câu hỏi)
  const handleStartExam = () => {
    setUserAnswers({});
    setTimeSpentSeconds(0);
    // BỐC NGẪU NHIÊN 30 CÂU HỎI TRONG TỔNG SỐ CÂU HỎI
    const selected = selectRandomQuestions(allQuestions, EXAM_QUESTION_COUNT);
    setExamQuestions(selected);
    setScreen('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Nộp bài thi từ Màn hình Kiểm tra chuyển sang Màn hình Kết quả
  const handleSubmitQuiz = (
    finalAnswers: Record<number, 'A' | 'B' | 'C' | 'D'>,
    timeSpent: number
  ) => {
    setUserAnswers(finalAnswers);
    setTimeSpentSeconds(timeSpent);
    setScreen('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Làm lại bài kiểm tra mới (sẽ bốc một bộ 30 câu hỏi ngẫu nhiên mới)
  const handleRetakeExam = () => {
    if (!candidate) {
      setScreen('welcome');
      return;
    }
    setUserAnswers({});
    setTimeSpentSeconds(0);
    const freshQuestions = selectRandomQuestions(allQuestions, EXAM_QUESTION_COUNT);
    setExamQuestions(freshQuestions);
    setScreen('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenChatbotWithContext = (contextText: string = '') => {
    setChatContext(contextText);
    setIsChatbotOpen(true);
  };

  // Chuyển đổi giữa chế độ thi và trang quản trị (BẢO MẬT BẰNG MẬT KHẨU)
  const handleToggleAdmin = () => {
    if (screen === 'quiz') {
      if (!confirm('Bạn đang trong quá trình làm bài thi. Thoát ra sẽ hủy phiên làm bài hiện tại. Đồng ý?')) {
        return;
      }
    }
    if (screen === 'admin') {
      setScreen(candidate ? 'mode-select' : 'welcome');
      loadDynamicQuestions(); // Cập nhật lại câu hỏi nếu quản trị viên vừa chỉnh sửa
    } else {
      // Kiểm tra xem phiên làm việc đã đăng nhập mật khẩu admin chưa
      if (isAdminAuthenticated()) {
        setScreen('admin');
      } else {
        setIsAdminPasswordModalOpen(true);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdminAuthSuccess = () => {
    setIsAdminPasswordModalOpen(false);
    setScreen('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdminLogout = () => {
    logoutAdmin();
    setScreen(candidate ? 'mode-select' : 'welcome');
    loadDynamicQuestions();
  };

  const show3DBackground =
    screen === 'welcome' || screen === 'mode-select' || screen === 'tactical-select';
  const isFullScreenSim =
    screen === 'tactical-sim' || screen === 'tactical-sim-3d' || screen === 'assembly-sim';

  return (
    <div
      className={`min-h-screen text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white ${
        show3DBackground ? 'bg-transparent' : 'bg-slate-950'
      }`}
    >
      {show3DBackground && (
        <TacticalEWBackground mode={screen === 'welcome' ? 'welcome' : 'mode-select'} />
      )}

      {/* Header điều hướng chung (ẩn khi mở màn hình mô phỏng toàn màn hình) */}
      {!isFullScreenSim && (
        <Header
          candidate={candidate}
          isAdminActive={screen === 'admin'}
          onToggleAdmin={handleToggleAdmin}
          onOpenLoginModal={() => setIsLoginModalOpen(true)}
          onOpenFirebaseModal={() => setIsFirebaseModalOpen(true)}
          onOpenHistoryModal={() => setIsHistoryModalOpen(true)}
          onOpenChatbot={() => handleOpenChatbotWithContext('')}
        />
      )}

      {/* Main Body Theo Trạng Thái Screen */}
      <main className="flex-1 relative z-10">
        {screen === 'admin' && (
          <AdminDashboard
            onBackToExam={() => {
              setScreen(candidate ? 'mode-select' : 'welcome');
              loadDynamicQuestions();
            }}
            onOpenFirebaseConfig={() => setIsFirebaseModalOpen(true)}
            onLogout={handleAdminLogout}
          />
        )}

        {screen === 'welcome' && (
          <WelcomeScreen
            onStartExam={handleCandidateLogin}
            totalPoolCount={allQuestions.length}
            examQuestionsCount={Math.min(EXAM_QUESTION_COUNT, allQuestions.length)}
          />
        )}

        {screen === 'mode-select' && candidate && (
          <ModeSelectionScreen
            candidate={candidate}
            totalPoolCount={allQuestions.length}
            examQuestionsCount={Math.min(EXAM_QUESTION_COUNT, allQuestions.length)}
            onSelectTraining={handleSelectTraining}
            onSelectExam={handleStartExam}
            onSelectAssemblySim={handleSelectAssemblySim}
            onSelectTacticalSim={handleSelectTacticalSim}
            onBackToLogin={() => setIsLoginModalOpen(true)}
          />
        )}

        {screen === 'training' && candidate && (
          <TrainingScreen
            candidate={candidate}
            questions={allQuestions}
            onBackToModeSelect={() => setScreen('mode-select')}
            onStartExam={handleStartExam}
            onAskAI={(ctx) => handleOpenChatbotWithContext(ctx)}
          />
        )}

        {screen === 'assembly-sim' && candidate && (
          <DroneAssemblySimScreen
            candidate={candidate}
            onBackToModeSelect={() => setScreen('mode-select')}
          />
        )}

        {screen === 'tactical-select' && candidate && (
          <TacticalCombatHubScreen
            onSelect2D={handleOpenTactical2D}
            onSelect3D={handleOpenTactical3D}
            onBackToModeSelect={() => setScreen('mode-select')}
          />
        )}

        {screen === 'tactical-sim' && candidate && (
          <TacticalCombatSimScreen
            candidate={candidate}
            onBackToModeSelect={() => setScreen('tactical-select')}
            onSwitchTo3D={handleOpenTactical3D}
          />
        )}

        {screen === 'tactical-sim-3d' && candidate && (
          <TacticalCombat3DSimScreen
            candidate={candidate}
            onBackToTacticalSelect={() => setScreen('tactical-select')}
            onSwitchTo2D={handleOpenTactical2D}
          />
        )}

        {screen === 'quiz' && candidate && (
          <QuizScreen
            candidate={candidate}
            questions={examQuestions}
            totalPoolCount={allQuestions.length}
            onSubmitQuiz={handleSubmitQuiz}
            onBackToModeSelect={() => {
              setScreen('mode-select');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {screen === 'result' && candidate && (
          <ResultScreen
            candidate={candidate}
            questions={examQuestions}
            totalPoolCount={allQuestions.length}
            userAnswers={userAnswers}
            timeSpentSeconds={timeSpentSeconds}
            onRetakeExam={handleRetakeExam}
            onOpenHistoryModal={() => setIsHistoryModalOpen(true)}
            onBackToModeSelect={() => setScreen('mode-select')}
          />
        )}
      </main>

      {/* Modal Xác Thực Mật Khẩu Quản Trị */}
      <AdminPasswordModal
        isOpen={isAdminPasswordModalOpen}
        onClose={() => setIsAdminPasswordModalOpen(false)}
        onSuccess={handleAdminAuthSuccess}
      />

      {/* Modal Cấu hình Firebase */}
      <FirebaseConfigModal
        isOpen={isFirebaseModalOpen}
        onClose={() => setIsFirebaseModalOpen(false)}
      />

      {/* Modal Bảng Điểm & Lịch Sử Kết Quả Firestore */}
      <HistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
      />

      {/* Modal Đăng Nhập Học Viên & Quy Chế Thi */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onStartExam={handleCandidateLogin}
        initialCandidate={candidate}
        totalPoolCount={allQuestions.length}
        examQuestionsCount={Math.min(EXAM_QUESTION_COUNT, allQuestions.length)}
      />

      {/* Modal Chatbot Gemini AI Hỏi/Đáp Phục Vụ Người Học */}
      <ChatbotModal
        isOpen={isChatbotOpen}
        onClose={() => setIsChatbotOpen(false)}
        initialQuestionContext={chatContext}
      />

      {/* Footer Chuyên Nghiệp (ẩn khi mở màn hình mô phỏng toàn màn hình) */}
      {!isFullScreenSim && (
        <footer className="relative z-10 border-t border-slate-800/80 bg-slate-950/70 py-6 text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Plane className="w-4 h-4 text-indigo-400" />
              <span className="text-slate-400 font-medium">Nguyễn Văn Biên - Cậu bé Pilot</span>
            </div>

            <div className="flex items-center gap-4 text-slate-400">
              <button
                onClick={() => handleOpenChatbotWithContext('')}
                className="hover:text-sky-300 transition flex items-center gap-1 font-semibold text-sky-400 cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Hỏi/Đáp AI</span>
              </button>
              <span>•</span>
              <button
                onClick={handleToggleAdmin}
                className="hover:text-indigo-300 transition flex items-center gap-1 font-semibold text-indigo-400 cursor-pointer"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>{screen === 'admin' ? 'Màn hình làm bài' : 'Trang quản trị (Admin)'}</span>
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
