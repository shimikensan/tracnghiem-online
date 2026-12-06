import React, { useState, useMemo } from 'react';
import { UserCandidate, Question } from '../types/quiz';
import {
  BookOpen,
  HelpCircle,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  ChevronRight,
  ChevronLeft,
  Search,
  RotateCcw,
  Bot,
  Shield,
  Cpu,
  Radio,
  AlertTriangle,
  ClipboardCheck,
  Lightbulb
} from 'lucide-react';

interface Props {
  candidate: UserCandidate;
  questions: Question[];
  onBackToModeSelect: () => void;
  onStartExam: () => void;
  onAskAI: (contextText: string) => void;
}

interface CurriculumModule {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  duration: string;
  icon: 'plane' | 'cpu' | 'shield' | 'radio';
  summary: string;
  sections: {
    heading: string;
    points: string[];
  }[];
  comparisonTable?: {
    headers: string[];
    rows: string[][];
  };
  keyTakeaway: string;
}

const CURRICULUM_MODULES: CurriculumModule[] = [
  {
    id: 'uav-overview',
    number: '01',
    title: 'Tổng quan & Phân loại Phương tiện bay không người lái (UAV)',
    subtitle: 'Kiến thức nền tảng về cấu trúc, phân loại khí động học và các thành phần cốt lõi',
    duration: '10 phút đọc',
    icon: 'plane',
    summary:
      'UAV (Unmanned Aerial Vehicle) là phương tiện bay không có người lái trực tiếp trên khoang, được điều khiển từ xa qua liên kết vô tuyến hoặc bay tự động theo chương trình lập sẵn. Một hệ thống hoàn chỉnh (UAS) gồm UAV, trạm điều khiển mặt đất (GCS), đường truyền dữ liệu (Data Link) và tải trọng nhiệm vụ (Payload).',
    sections: [
      {
        heading: '1. Phân loại UAV theo cấu hình khí động học',
        points: [
          'UAV đa cánh (Multicopter - Quadcopter, Hexacopter): Cất hạ cánh thẳng đứng linh hoạt tại không gian hẹp, bay treo ổn định, dễ điều khiển; nhược điểm là thời lượng bay và tầm hoạt động hạn chế.',
          'UAV cánh bằng (Fixed-wing): Sử dụng lực nâng khí động học qua sải cánh cố định, tốc độ hành trình cao, tầm bay xa và thời gian lưu không dài; đòi hỏi đường băng hoặc thiết bị phóng/thu hồi.',
          'UAV lai cất hạ cánh thẳng đứng (VTOL Fixed-wing): Kết hợp ưu thế cất hạ cánh thẳng đứng không cần đường băng của đa cánh và khả năng bay đường dài tiết kiệm năng lượng của cánh bằng.'
        ]
      },
      {
        heading: '2. Các thành phần điện tử và động lực cốt lõi trên UAV',
        points: [
          'Bộ điều khiển bay (FCS - Flight Control System): Trung tâm xử lý thuật toán ổn định bay, tổng hợp dữ liệu cảm biến và điều phối công suất từng động cơ.',
          'Bộ điều tốc điện tử (ESC - Electronic Speed Controller): Điều chỉnh tốc độ quay động cơ không chổi than theo tín hiệu PWM/DShot từ bộ điều khiển bay.',
          'Trạm điều khiển mặt đất (GCS - Ground Control Station): Thiết bị cầm tay hoặc trạm máy tính thu nhận tham số Telemetry (độ cao, tốc độ, pin, tọa độ) và phát lệnh điều khiển C2.'
        ]
      }
    ],
    comparisonTable: {
      headers: ['Tiêu chí', 'UAV Đa cánh (Multicopter)', 'UAV Cánh bằng (Fixed-wing)', 'UAV Lai (VTOL)'],
      rows: [
        ['Cất / Hạ cánh', 'Thẳng đứng tại chỗ', 'Đường băng / Máy phóng', 'Thẳng đứng linh hoạt'],
        ['Khả năng bay treo', 'Tốt, giữ vị trí chính xác', 'Không thể bay treo', 'Bay treo khi chuyển pha'],
        ['Tầm bay & Thời gian', 'Ngắn - Trung bình (20–50 phút)', 'Xa, thời gian dài (1–6+ giờ)', 'Xa, hiệu suất hành trình cao'],
        ['Ứng dụng điển hình', 'Quan sát gần, mục tiêu cố định', 'Trinh sát diện rộng, tuyến dài', 'Tuần tra cơ động địa hình phức tạp']
      ]
    },
    keyTakeaway:
      'Trong cấu hình Quadcopter chữ X (4 động cơ), hai cặp cánh quạt đối xứng quay ngược chiều nhau (2 thuận, 2 ngược kim đồng hồ) để triệt tiêu mô-men xoắn phản lực.'
  },
  {
    id: 'uav-navigation',
    number: '02',
    title: 'Hệ thống Dẫn đường, Cảm biến & Tải trọng Quang điện tử',
    subtitle: 'Nguyên lý định vị GNSS/RTK, IMU, áp kế, truyền thông vô tuyến và Payload trinh sát',
    duration: '12 phút đọc',
    icon: 'cpu',
    summary:
      'Độ chính xác và tính ổn định của UAV phụ thuộc vào sự kết hợp đồng bộ giữa khối cảm biến quán tính (IMU), định vị vệ tinh (GNSS/RTK), áp kế đo độ cao (Barometer), la bàn từ tính và cụm tải trọng quang điện tử ổn định bằng Gimbal 3 trục.',
    sections: [
      {
        heading: '1. Hệ thống cảm biến trạng thái & dẫn đường',
        points: [
          'IMU (Inertial Measurement Unit): Gồm con quay hồi chuyển (Gyroscope) và gia tốc kế (Accelerometer), liên tục đo gia tốc và vận tốc góc theo 3 trục Euler (Roll - nghiêng ngang, Pitch - chúi/ngóc, Yaw - xoay hướng).',
          'GNSS & RTK: Hệ thống định vị toàn cầu (GPS, GLONASS, Galileo, BeiDou) giúp giữ vị trí và thực hiện Return-to-Home. Công nghệ RTK (Real-Time Kinematic) dùng trạm gốc mặt đất hiệu chỉnh sai số xuống mức centimet.',
          'Ống Pitot (Pitot Tube): Trên UAV cánh bằng dùng đo áp suất động và áp suất tĩnh để xác định vận tốc thực đối với không khí (Airspeed), phòng tránh hiện tượng thất tốc (Stall).'
        ]
      },
      {
        heading: '2. Đường truyền vô tuyến & Tải trọng (Payload)',
        points: [
          'Băng tần 2.4 GHz và 5.8 GHz: 2.4 GHz có độ xuyên thấu và cự ly điều khiển tốt hơn; 5.8 GHz có băng thông rộng truyền video độ nét cao độ trễ thấp. Cơ chế nhảy tần FHSS giúp chống nhiễu liên lạc.',
          'Giao thức MAVLink: Chuẩn giao tiếp nhẹ truyền dữ liệu Telemetry và điều khiển nhiệm vụ giữa UAV và trạm GCS.',
          'Payload trinh sát ngày/đêm: Tích hợp camera zoom quang học (ánh sáng khả kiến) và camera nhiệt hồng ngoại (Thermal - phát hiện bức xạ nhiệt đối tượng trong đêm tối/sương mù) gắn trên Gimbal 3 trục chống rung.'
        ]
      }
    ],
    keyTakeaway:
      'Trước khi hiệu chuẩn la bàn (Compass Calibration), phải thực hiện tại khu vực trống trải, cách xa kết cấu thép, đường dây cao thế và thiết bị phát sóng mạnh để tránh sai lệch từ trường.'
  },
  {
    id: 'uav-safety',
    number: '03',
    title: 'Vận hành An toàn, Quản lý Pin LiPo & Xử lý Khẩn cấp',
    subtitle: 'Quy trình Pre-flight check, chế độ bay GPS/ATTI/Manual, RTH, Fail-Safe và thời tiết',
    duration: '12 phút đọc',
    icon: 'radio',
    summary:
      'Tuân thủ nghiêm ngặt quy trình kiểm tra trước bay, nắm vững phản ứng của UAV trong từng chế độ bay và bảo quản đúng kỹ thuật nguồn pin LiPo là yêu cầu bắt buộc nhằm ngăn ngừa tai nạn bay (Flyaway, rơi vỡ khí tài, cháy nổ).',
    sections: [
      {
        heading: '1. Chế độ bay & Quy trình xử lý sự cố (Fail-Safe / RTH)',
        points: [
          'GPS Mode (P-Mode): Tự động giữ tọa độ và độ cao nhờ GNSS + IMU; thả cần điều khiển UAV tự dừng tại chỗ.',
          'Attitude Mode (ATTI): Không dùng GPS để giữ vị trí, UAV chỉ giữ thăng bằng độ cao và sẽ trôi theo gió/quán tính — đòi hỏi người lái kiểm soát cần điều khiển liên tục.',
          'Cài đặt RTH (Return-to-Home): Độ cao RTH phải đặt cao hơn vật cản cao nhất trong khu vực tác chiến tối thiểu 20–30 mét. Fail-Safe tự kích hoạt khi mất tín hiệu C2 hoặc pin xuống ngưỡng nguy hiểm.'
        ]
      },
      {
        heading: '2. Kỹ thuật Pin LiPo & Giới hạn thời tiết',
        points: [
          'Pin Lithium Polymer (LiPo): Điện áp danh định mỗi cell là 3.7V (đầy 4.2V/cell; mức lưu trữ Storage an toàn dài ngày ~3.8V–3.85V/cell). Ký hiệu 4S/6S biểu thị số cell mắc nối tiếp tăng điện áp.',
          'Thời tiết nguy hiểm: Tuyệt đối hoãn bay khi có dông sét, mây Cumulonimbus (CB - gây dòng khí giáng Microburst, sét đánh), mưa lớn hoặc gió giật vượt ngưỡng thiết kế khí động học.',
          'Môi trường lạnh dưới 0°C làm tăng nội trở pin LiPo, sụt áp nhanh và giảm mạnh thời gian bay; tầng mây ẩm lạnh có thể gây đóng băng (Icing) phá vỡ lực nâng cánh.'
        ]
      }
    ],
    keyTakeaway:
      'Nếu phát hiện UAV mất kiểm soát hướng (Flyaway), phải lập tức chuyển sang chế độ điều khiển thủ công (ATTI/Manual), thu hồi bằng thao tác trực tiếp hoặc kích hoạt lệnh dừng/hạ cánh an toàn khẩn cấp theo quy trình.'
  },
  {
    id: 'counter-uav',
    number: '04',
    title: 'Giải pháp Phát hiện & Đối phó với UAV (Counter-UAV)',
    subtitle: 'Công nghệ trinh sát mục tiêu bay thấp, biện pháp chế áp mềm (Soft-kill), chế áp cứng (Hard-kill) và hiệp đồng bảo vệ',
    duration: '15 phút đọc',
    icon: 'shield',
    summary:
      'Đối phó với UAV xâm nhập trái phép (Counter-UAS / C-UAS) đòi hỏi chuỗi quy trình khép kín gồm 3 khâu: Phát hiện & Nhận dạng sớm -> Theo dõi & Đánh giá mối đe dọa -> Chế áp hoặc Đánh chặn an toàn, phù hợp với môi trường bảo vệ mục tiêu trọng yếu.',
    sections: [
      {
        heading: '1. Các phương pháp Trinh sát & Phát hiện UAV (Detection)',
        points: [
          'Radar Doppler vi mô (Micro-Doppler Radar): Phát hiện vật thể bay kích thước nhỏ (RCS thấp), bay chậm và độ cao thấp thông qua dấu hiệu phản xạ cánh quạt quay.',
          'Thu thập & Phân tích phổ vô tuyến (RF Sensing): Quét liên tục các dải tần điều khiển/truyền hình ảnh (433/900 MHz, 2.4 GHz, 5.8 GHz) để phát hiện sớm tín hiệu C2 và định hướng vị trí UAV lẫn trạm điều khiển mặt đất (GCS).',
          'Cảm biến Quang - Điện tử / Hồng ngoại (EO/IR) & Âm thanh (Acoustic): Camera tầm xa kết hợp AI nhận diện hình dáng/nhiệt lượng động cơ để xác nhận mục tiêu trực quan, khắc phục nhầm lẫn với chim hoặc vật thể bay khác.'
        ]
      },
      {
        heading: '2. Biện pháp Chế áp mềm (Soft-kill) — Ưu tiên tại khu vực bảo vệ dân sự & sự kiện',
        points: [
          'Gây nhiễu điện từ (RF & GNSS Jamming): Phát sóng áp chế băng tần 2.4 GHz, 5.8 GHz và tín hiệu định vị vệ tinh (GPS/GLONASS), cắt đứt liên lạc điều khiển khiến UAV mất dẫn đường, buộc phải kích hoạt hạ cánh tại chỗ hoặc quay về điểm xuất phát.',
          'Chiếm quyền điều khiển & Giả mạo tín hiệu (Spoofing / Protocol Takeover): Phân tích giao thức liên lạc để chiếm quyền điều khiển UAV đưa về vùng hạ cánh an toàn, hoặc phát tín hiệu GNSS giả lập (GPS Spoofing) làm lệch hướng UAV khỏi khu vực cấm bay (No-Fly Zone).'
        ]
      },
      {
        heading: '3. Biện pháp Chế áp cứng (Hard-kill) & Quy trình hiệp đồng xử lý',
        points: [
          'Súng bắn lưới & UAV đánh chặn (Net Gun / Interceptor Drone): Phóng lưới bắt giữ UAV cỡ nhỏ mà không gây nổ mảnh văng, bảo đảm an toàn cho khu vực đông người.',
          'Vũ khí năng lượng định hướng (Laser công suất cao / Sóng viba HPM) & Hỏa lực tầm thấp: Dùng cho các UAV cỡ lớn, UAV tự hành bay theo chế độ im lặng vô tuyến (Radio Silence / INS) không phụ thuộc sóng điều khiển.',
          'Nguyên tắc triển khai tại mục tiêu bảo vệ: Kết hợp đa lớp cảm biến (RF + Radar + EO/IR) để phát hiện sớm từ vòng ngoài; ưu tiên chế áp mềm hoặc bắt giữ bằng lưới ở khu vực nhạy cảm; đồng thời kiểm soát vùng cấm bay (Geofence/NFZ) và phối hợp hiệp đồng báo cáo chỉ huy kịp thời.'
        ]
      }
    ],
    comparisonTable: {
      headers: ['Nhóm giải pháp', 'Công nghệ tiêu biểu', 'Cơ chế tác động', 'Ưu điểm & Phạm vi phù hợp'],
      rows: [
        ['Chế áp mềm (Soft-kill)', 'Súng/Trạm gây nhiễu RF & GNSS', 'Cắt kết nối C2 và định vị vệ tinh', 'Không mảnh văng, an toàn khu vực đông người, triển khai nhanh'],
        ['Chế áp mềm nâng cao', 'Spoofing / Chiếm quyền điều khiển', 'Giả mạo GNSS hoặc chiếm giao thức', 'Ép UAV hạ cánh nguyên vẹn tại vị trí kiểm soát'],
        ['Chế áp cứng an toàn', 'Súng lưới / UAV đánh chặn mang lưới', 'Khống chế cơ học cánh quạt UAV', 'Hiệu quả cả với UAV bay tự hành không phát sóng (Radio Silence)'],
        ['Chế áp cứng hỏa lực', 'Laser / HPM / Đánh chặn động năng', 'Phá hủy cấu trúc hoặc mạch điện tử', 'Áp dụng cho mục tiêu đe dọa nghiêm trọng tại vành đai an ninh']
      ]
    },
    keyTakeaway:
      'Đối với các UAV bay theo chế độ im lặng vô tuyến (Radio Silence) dựa trên hệ dẫn đường quán tính (INS), biện pháp gây nhiễu sóng điều khiển thông thường sẽ giảm hiệu quả — cần kết hợp phát hiện bằng Radar/EO-IR và các biện pháp đánh chặn cơ học hoặc năng lượng định hướng.'
  }
];

export const TrainingScreen: React.FC<Props> = ({
  candidate,
  questions,
  onBackToModeSelect,
  onStartExam,
  onAskAI,
}) => {
  const [activeTab, setActiveTab] = useState<'curriculum' | 'practice'>('curriculum');
  const [selectedModuleId, setSelectedModuleId] = useState<string>(CURRICULUM_MODULES[0].id);
  const [completedModules, setCompletedModules] = useState<Record<string, boolean>>({});

  // Interactive Practice State
  const [practiceAnswers, setPracticeAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [practiceFilter, setPracticeFilter] = useState<'all' | 'unanswered' | 'wrong' | 'counter'>('all');

  const currentModuleIndex = CURRICULUM_MODULES.findIndex((m) => m.id === selectedModuleId);
  const currentModule = CURRICULUM_MODULES[currentModuleIndex] || CURRICULUM_MODULES[0];

  const completedModuleCount = Object.values(completedModules).filter(Boolean).length;
  const moduleProgressPct = Math.round((completedModuleCount / CURRICULUM_MODULES.length) * 100);

  const toggleModuleComplete = (id: string) => {
    setCompletedModules((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Practice statistics
  const answeredCount = Object.keys(practiceAnswers).length;
  const correctPracticeCount = useMemo(() => {
    return questions.reduce((acc, q) => {
      if (practiceAnswers[q.id] === q.correctAnswer) return acc + 1;
      return acc;
    }, 0);
  }, [questions, practiceAnswers]);

  const practiceAccuracy = answeredCount > 0 ? Math.round((correctPracticeCount / answeredCount) * 100) : 0;

  // Filtered practice questions
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const text = `${q.question} ${q.explanation || ''}`.toLowerCase();
      const matchesSearch = !searchTerm.trim() || text.includes(searchTerm.toLowerCase());
      if (!matchesSearch) return false;

      if (practiceFilter === 'unanswered') {
        return !practiceAnswers[q.id];
      }
      if (practiceFilter === 'wrong') {
        return Boolean(practiceAnswers[q.id]) && practiceAnswers[q.id] !== q.correctAnswer;
      }
      if (practiceFilter === 'counter') {
        const keywords = ['chế áp', 'đối phó', 'xâm nhập', 'cấm bay', 'nhảy tần', 'im lặng vô tuyến', 'fail-safe', 'rth', 'geofence', 'flyaway', 'nguy hiểm', 'an toàn'];
        return keywords.some((kw) => text.includes(kw));
      }
      return true;
    });
  }, [questions, searchTerm, practiceFilter, practiceAnswers]);

  const handleSelectPracticeOption = (questionId: number, optionKey: 'A' | 'B' | 'C' | 'D') => {
    setPracticeAnswers((prev) => ({
      ...prev,
      [questionId]: optionKey,
    }));
  };

  const handleResetPractice = () => {
    setPracticeAnswers({});
  };

  const getModuleIcon = (icon: CurriculumModule['icon']) => {
    switch (icon) {
      case 'shield':
        return <Shield className="w-4 h-4" />;
      case 'cpu':
        return <Cpu className="w-4 h-4" />;
      case 'radio':
        return <Radio className="w-4 h-4" />;
      default:
        return <BookOpen className="w-4 h-4" />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 animate-fade-in">
      {/* Top Workspace Control Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToModeSelect}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700/80 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Chọn lại nội dung</span>
          </button>

          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-white truncate">
              Nội dung (1): Đào tạo & Ôn luyện kiến thức
            </h2>
            <p className="text-xs text-slate-400 truncate">
              Học viên: {candidate.fullName} · {candidate.rank} · {candidate.unit}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Interactive Segmented Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('curriculum')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'curriculum'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Chuyên đề học tập (4)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('practice')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'practice'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Ôn luyện câu hỏi ({questions.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onStartExam}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Chuyển sang Kiểm tra</span>
          </button>
        </div>
      </div>

      {/* TAB 1: CURRICULUM MODULES */}
      {activeTab === 'curriculum' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Module Navigation */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-slate-200">Tiến độ hoàn thành chuyên đề</span>
                <span className="font-mono font-bold text-sky-400 tabular-nums">
                  {completedModuleCount}/{CURRICULUM_MODULES.length} ({moduleProgressPct}%)
                </span>
              </div>
              <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-sky-500 rounded-full transition-all duration-300"
                  style={{ width: `${moduleProgressPct}%` }}
                />
              </div>

              <div className="mt-5 space-y-2.5">
                {CURRICULUM_MODULES.map((mod) => {
                  const isActive = mod.id === currentModule.id;
                  const isDone = Boolean(completedModules[mod.id]);

                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => setSelectedModuleId(mod.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-sky-950/50 border-sky-500/60 text-white'
                          : 'bg-slate-950/60 border-slate-800/80 text-slate-300 hover:bg-slate-800/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-mono text-sky-400">
                          {getModuleIcon(mod.icon)}
                          <span>Chuyên đề {mod.number}</span>
                        </div>
                        {isDone ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Đã học
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500">{mod.duration}</span>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm font-semibold leading-snug">
                        {mod.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Module Content Deck */}
          <div className="lg:col-span-8 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-8">
            <div className="pb-5 mb-6 border-b border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-2 text-xs font-mono text-sky-400">
                  <span>Chuyên đề {currentModule.number}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-400">{currentModule.duration}</span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onAskAI(
                      `Học viên đang học "${currentModule.title}". Tóm tắt nội dung: ${currentModule.summary} Điểm cốt lõi: ${currentModule.keyTakeaway}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-sky-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Hỏi Trợ lý AI về chuyên đề này</span>
                </button>
              </div>

              <h3 className="text-xl sm:text-2xl font-bold text-white leading-snug">
                {currentModule.title}
              </h3>
              <p className="mt-1.5 text-sm text-slate-400">
                {currentModule.subtitle}
              </p>
            </div>

            {/* Summary */}
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed mb-6">
              {currentModule.summary}
            </p>

            {/* Structured Knowledge Sections */}
            <div className="space-y-6">
              {currentModule.sections.map((sec, idx) => (
                <div key={idx} className="space-y-3">
                  <h4 className="text-base font-bold text-white">
                    {sec.heading}
                  </h4>
                  <ul className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
                    {sec.points.map((pt, pIdx) => (
                      <li key={pIdx} className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-400 mt-2 shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Comparison Table (if any) */}
            {currentModule.comparisonTable && (
              <div className="mt-8">
                <h4 className="text-sm font-bold text-white mb-3">
                  Bảng tổng hợp so sánh kỹ thuật
                </h4>
                <div className="border border-slate-800 rounded-xl overflow-x-auto bg-slate-950/60">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-800/80 text-slate-200 font-semibold border-b border-slate-800">
                      <tr>
                        {currentModule.comparisonTable.headers.map((h, hIdx) => (
                          <th key={hIdx} className="px-4 py-3 whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {currentModule.comparisonTable.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-800/30">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`px-4 py-3 ${cIdx === 0 ? 'font-semibold text-white whitespace-nowrap' : 'text-slate-300'}`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Key Takeaway */}
            <div className="mt-8 p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs sm:text-sm text-amber-200 leading-relaxed flex items-start gap-3">
              <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-amber-300">Ghi nhớ trọng tâm: </strong>
                {currentModule.keyTakeaway}
              </div>
            </div>

            {/* Module Footer Controls */}
            <div className="mt-8 pt-6 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentModuleIndex === 0}
                  onClick={() => setSelectedModuleId(CURRICULUM_MODULES[currentModuleIndex - 1].id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Chuyên đề trước</span>
                </button>

                <button
                  type="button"
                  disabled={currentModuleIndex === CURRICULUM_MODULES.length - 1}
                  onClick={() => setSelectedModuleId(CURRICULUM_MODULES[currentModuleIndex + 1].id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                >
                  <span>Chuyên đề tiếp theo</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => toggleModuleComplete(currentModule.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                    completedModules[currentModule.id]
                      ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300 hover:bg-emerald-600/30'
                      : 'bg-sky-600 hover:bg-sky-500 border-sky-500 text-white'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {completedModules[currentModule.id]
                      ? 'Đã hoàn thành chuyên đề'
                      : 'Đánh dấu đã hoàn thành'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('practice')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Ôn luyện câu hỏi</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INTERACTIVE PRACTICE QUESTIONS */}
      {activeTab === 'practice' && (
        <div className="space-y-6">
          {/* Practice Summary & Filter Bar */}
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
              {/* Search */}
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

              {/* Filter Buttons */}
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
                    onClick={() => setPracticeFilter(tab.key as any)}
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
                  onClick={handleResetPractice}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Làm lại</span>
                </button>
              )}
            </div>
          </div>

          {/* Questions List */}
          {filteredQuestions.length === 0 ? (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-12 text-center">
              <AlertTriangle className="w-10 h-10 text-slate-600 mx-auto mb-3" />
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
                            onClick={() => handleSelectPracticeOption(q.id, opt.key)}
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

                    {/* Instant Explanation & AI Helper */}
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
    </div>
  );
};
