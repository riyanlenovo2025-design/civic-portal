import React, { useState } from 'react';
import { Bell, Printer, Search } from 'lucide-react';
import { NoticeItem } from '../types/portal';

interface NoticesSectionProps {
  brandTitle: string;
  notices: NoticeItem[];
  selectedNotice: NoticeItem | null;
  onSelectNotice: (notice: NoticeItem | null) => void;
}

const CATEGORIES: Array<'সকল' | NoticeItem['category']> = [
  'সকল',
  'প্রশাসনিক',
  'ট্যাক্স ও রাজস্ব',
  'উন্নয়ন ও টেন্ডার',
  'জনসচেতনতা',
];

export const NoticesSection: React.FC<NoticesSectionProps> = ({
  brandTitle,
  notices,
  selectedNotice,
  onSelectNotice,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'সকল' | NoticeItem['category']>('সকল');

  const filtered = notices.filter((n) => {
    const matchCat = category === 'সকল' || n.category === category;
    const q = query.trim().toLowerCase();
    const matchText =
      !q ||
      n.title.toLowerCase().includes(q) ||
      n.summary.toLowerCase().includes(q) ||
      n.refNo.toLowerCase().includes(q);
    return matchCat && matchText;
  });

  const activeNotice = selectedNotice || filtered[0] || null;

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            দাপ্তরিক নোটিশ বোর্ড
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {brandTitle}-এর সকল বিজ্ঞপ্তি, টেন্ডার ও জরুরী ঘোষণা
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="নোটিশ বা স্মারক নং খুঁজুন..."
            aria-label="নোটিশ খুঁজুন"
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-lg w-fit">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              category === cat
                ? 'bg-[#006A4E] text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Notices List */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              আপনার অনুসন্ধানের সাথে মিলে এমন কোনো নোটিশ পাওয়া যায়নি।
            </div>
          ) : (
            filtered.map((notice) => {
              const isSelected = activeNotice?.id === notice.id;
              return (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => onSelectNotice(notice)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                    <span>
                      {notice.category} · {notice.publishedAt}
                    </span>
                    {notice.isUrgent && (
                      <span className="font-semibold text-[#F42A41]">জরুরী বিজ্ঞপ্তি</span>
                    )}
                  </div>
                  <h2 className="font-semibold text-base text-slate-900">
                    {notice.title}
                  </h2>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                    {notice.summary}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Notice Reader */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          {activeNotice ? (
            <div id="printable-document-area" className="space-y-4">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="space-y-1">
                  <p className="text-xs font-mono text-slate-500">{activeNotice.refNo}</p>
                  <h2 className="text-xl font-bold text-slate-900">
                    {activeNotice.title}
                  </h2>
                  <p className="text-xs text-slate-500">
                    বিভাগ: {activeNotice.category} · প্রকাশ: {activeNotice.publishedAt} ·{' '}
                    {activeNotice.publishedBy}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="no-print px-3 py-1.5 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:border-[#006A4E] hover:text-[#006A4E] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  প্রিন্ট
                </button>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 text-sm font-medium text-slate-800">
                {activeNotice.summary}
              </div>

              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {activeNotice.body}
              </p>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-[#006A4E]" />
                  {brandTitle}
                </span>
                <span>প্রচারে: {activeNotice.publishedBy}</span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-8 text-center">
              বিস্তারিত পড়তে বাম পাশ থেকে একটি নোটিশ নির্বাচন করুন।
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
