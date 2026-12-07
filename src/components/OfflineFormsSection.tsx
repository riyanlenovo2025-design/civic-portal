import React, { useState } from 'react';
import { FileDown, Search } from 'lucide-react';
import { SERVICE_CATEGORIES } from '../data/services';
import { ServiceItem } from '../types/portal';
import { filterServices, toBanglaDigits } from '../utils/portalLogic';

interface OfflineFormsSectionProps {
  services: ServiceItem[];
  onOpenFormModal: (service: ServiceItem) => void;
  onApplyDigital: (serviceId: string) => void;
}

export const OfflineFormsSection: React.FC<OfflineFormsSectionProps> = ({
  services,
  onOpenFormModal,
  onApplyDigital,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    'সকল' | ServiceItem['category']
  >('সকল');

  const filtered = filterServices(searchQuery, selectedCategory, services);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            অফলাইন আবেদন ফরম ({toBanglaDigits(services.length)}টি সনদ সেবা)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            সরাসরি কার্যালয় বা ডাকঘরে জমা দেওয়ার জন্য প্রতিটি সনদের অফলাইন ফরম ডাউনলোড ও প্রিন্ট করুন
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="সেবাসমূহ খুঁজতে টাইপ করুন"
            aria-label="সেবাসমূহ খুঁজতে টাইপ করুন"
            className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-lg">
        {SERVICE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#006A4E] text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <p className="text-xs text-slate-500">
        মোট পাওয়া গেছে: <strong className="text-slate-900">{toBanglaDigits(filtered.length)}</strong>টি ফরম
      </p>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">
            “{searchQuery}” অনুযায়ী কোনো অফলাইন ফরম পাওয়া যায়নি।
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('সকল');
            }}
            className="px-4 py-2 rounded-lg bg-[#006A4E] text-white text-xs font-semibold cursor-pointer"
          >
            সকল ফরম দেখুন
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((srv) => (
            <article
              key={srv.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#006A4E]/60 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono">{srv.code}</span>
                  <span>{srv.category}</span>
                </div>
                <h2 className="font-bold text-lg text-slate-900">{srv.name}</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {srv.description}
                </p>

                <div className="pt-2 border-t border-slate-100">
                  <p className="text-xs font-semibold text-slate-700 mb-1">
                    প্রয়োজনীয় কাগজপত্র:
                  </p>
                  <ul className="text-xs text-slate-600 space-y-0.5 list-disc list-inside">
                    {srv.requiredDocs.map((doc) => (
                      <li key={doc}>{doc}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>
                    ফি:{' '}
                    <strong className="text-[#006A4E] font-mono">
                      {srv.baseFee === 0
                        ? 'বিনামূল্যে'
                        : `${toBanglaDigits(srv.baseFee)} টাকা`}
                    </strong>
                  </span>
                  <span>সময়: {toBanglaDigits(srv.processingDays)} কর্মদিবস</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenFormModal(srv)}
                    className="px-3 py-2 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    ফরম ডাউনলোড
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyDigital(srv.id)}
                    className="px-3 py-2 rounded-lg border border-[#F42A41] text-[#F42A41] hover:bg-[#F42A41] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    ডিজিটাল আবেদন
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
