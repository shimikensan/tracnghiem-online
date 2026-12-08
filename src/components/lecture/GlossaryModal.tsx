import React, { useMemo, useState } from 'react';
import { GLOSSARY_ENTRIES, GlossaryEntry } from '../../data/glossary';
import { BookText, Search, X } from 'lucide-react';

interface GlossaryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORIES: Array<'Tất cả' | GlossaryEntry['category']> = [
  'Tất cả',
  'Khái niệm & Khí động',
  'Cấu tạo & Dẫn đường',
  'Pháp luật & Ứng dụng',
  'Phát hiện & Chế áp C-UAS',
];

export const GlossaryModal: React.FC<GlossaryModalProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'Tất cả' | GlossaryEntry['category']>('Tất cả');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_ENTRIES.filter((entry) => {
      if (category !== 'Tất cả' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.abbr.toLowerCase().includes(q) ||
        entry.full.toLowerCase().includes(q) ||
        entry.meaning.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[85vh] bg-[#0F172A] border border-cyan-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/15 text-cyan-400">
              <BookText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                Danh mục chữ viết tắt chuyên ngành UAV & C-UAS
              </h3>
              <p className="text-xs text-slate-400">
                Tổng hợp {GLOSSARY_ENTRIES.length} thuật ngữ xuất hiện trong bài giảng · Phím tắt: A
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Đóng danh mục chữ viết tắt"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Category filters */}
        <div className="px-6 py-3 bg-slate-900/70 border-b border-slate-800 flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm chữ viết tắt hoặc ý nghĩa (VD: AESA, TDOA, RTK...)"
              autoFocus
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-cyan-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Entries list */}
        <div className="flex-1 overflow-y-auto p-6">
          {filtered.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-10">
              Không tìm thấy thuật ngữ phù hợp với "{query}".
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filtered.map((item) => (
                <div
                  key={item.abbr}
                  className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-cyan-500/40 transition-colors"
                >
                  <div className="flex items-baseline justify-between gap-2 mb-1">
                    <span className="font-mono font-bold text-sm text-cyan-400">
                      {item.abbr}
                    </span>
                    <span className="text-[11px] text-slate-500">{item.category}</span>
                  </div>
                  <div className="text-xs font-semibold text-slate-200 mb-1">
                    {item.full}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.meaning}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
