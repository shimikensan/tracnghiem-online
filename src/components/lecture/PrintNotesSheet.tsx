import React from 'react';
import { SLIDE_REGISTRY } from '../../slides/slideRegistry';

export const PrintNotesSheet: React.FC = () => {
  return (
    <div className="lecturer-print-only p-4 text-slate-900">
      <div className="mb-6 border-b-2 border-slate-800 pb-4">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Tài liệu phục vụ huấn luyện nội bộ · Thời lượng dự kiến: 1,5 ngày (12 giờ giảng)
        </p>
        <h1 className="text-2xl font-extrabold mt-1">
          BÀI GIẢNG: NHẬN THỨC CƠ BẢN VỀ THIẾT BỊ BAY KHÔNG NGƯỜI LÁI (UAV)
        </h1>
        <p className="text-sm text-slate-700 mt-1">
          Sổ tay ghi chú giảng viên và câu hỏi gợi mở cho toàn bộ 43 slide (Slide 0 – Slide 42).
        </p>
      </div>

      {SLIDE_REGISTRY.map((slide) => (
        <div key={slide.id} className="lecturer-print-card">
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <span className="text-xs font-bold uppercase text-sky-800">
              Slide {slide.id} / 42 · {slide.chapter} · {slide.section}
            </span>
          </div>
          <h2 className="text-base font-bold text-slate-900 mb-2">{slide.title}</h2>

          <ul className="list-disc pl-5 text-xs space-y-1 text-slate-800 mb-2">
            {slide.bullets.map((b, idx) => (
              <li key={idx}>{b}</li>
            ))}
          </ul>

          <p className="text-xs bg-slate-100 p-2 rounded border border-slate-300 mb-2">
            <strong>Ghi nhớ: </strong>
            {slide.remember}
          </p>

          <p className="text-xs text-slate-800 mb-1.5">
            <strong>Lời giảng / Ghi chú: </strong>
            {slide.notes}
          </p>

          <p className="text-xs text-indigo-900">
            <strong>Câu hỏi gợi mở học viên: </strong>
            {slide.promptQuestion}
          </p>
        </div>
      ))}
    </div>
  );
};
