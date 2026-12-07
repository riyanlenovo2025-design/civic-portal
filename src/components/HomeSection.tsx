import React from 'react';
import {
  ArrowRight,
  Bell,
  FileDown,
  FileText,
  MessageSquareWarning,
  PhoneCall,
  SearchCheck,
  ShieldCheck,
} from 'lucide-react';
import {
  EmergencyContact,
  InstitutionInfo,
  NoticeItem,
  PortalSection,
  ServiceItem,
} from '../types/portal';
import { toBanglaDigits } from '../utils/portalLogic';

interface HomeSectionProps {
  institution: InstitutionInfo;
  emergencyContacts: EmergencyContact[];
  services: ServiceItem[];
  notices: NoticeItem[];
  onNavigate: (section: PortalSection) => void;
  onSelectServiceForDigital: (serviceId: string) => void;
  onSelectNotice: (notice: NoticeItem) => void;
}

export const HomeSection: React.FC<HomeSectionProps> = ({
  institution,
  emergencyContacts,
  services,
  notices,
  onNavigate,
  onSelectServiceForDigital,
  onSelectNotice,
}) => {
  const featuredServices = services.filter((s) =>
    [
      'nagorikotto-sonod',
      'warish-sonod',
      'trade-license',
      'holding-tax',
      'charitrik-sonod',
      'sthayi-basinda-sonod',
      'paribarik-sonod',
      'uttaradhikar-sonod',
    ].includes(s.id)
  );

  return (
    <div className="space-y-14">
      {/* Hero Banner with Municipality/Union/City Corporation Photo */}
      <section className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900">
        <div className="relative h-[420px] sm:h-[460px] w-full">
          <img
            src={institution.heroImage}
            alt={institution.brandTitle}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#003D2C]/92 via-[#004D38]/75 to-black/35" />

          <div className="absolute inset-0 flex items-center">
            <div className="max-w-3xl px-6 sm:px-10 lg:px-12 space-y-4 text-white">
              <p className="text-xs sm:text-sm font-medium text-emerald-100">
                {institution.tagline} · {toBanglaDigits(services.length)}টি ডিজিটাল ও অফলাইন সনদ সেবা
              </p>
              <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-bold leading-tight text-balance">
                {institution.brandTitle}
              </h1>
              <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-xl">
                {institution.subtitle}। নাগরিক সনদ, লাইসেন্স, হোল্ডিং ট্যাক্স, অনলাইন পেমেন্ট
                এবং সরাসরি, ডাকঘর বা অনলাইন ডেলিভারির সমন্বিত সেবা।
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('digital-services')}
                  className="px-5 py-2.5 rounded-lg bg-[#F42A41] hover:bg-[#D41C32] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  ডিজিটাল সেবার আবেদন করুন
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('tracking')}
                  className="px-5 py-2.5 rounded-lg bg-white text-[#006A4E] hover:bg-emerald-50 font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SearchCheck className="w-4 h-4" />
                  আবেদন ট্রাকিং
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Primary Action Strip directly below Hero (Requested Quick Links) */}
      <section aria-label="দ্রুত সেবা লিংকসমূহ">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('offline-forms')}
            className="group text-left bg-white border border-slate-200 hover:border-[#006A4E] rounded-xl p-5 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-[#006A4E] flex items-center justify-center mb-3">
              <FileDown className="w-5 h-5" />
            </div>
            <h2 className="font-bold text-base text-slate-900 group-hover:text-[#006A4E]">
              অফলাইন ফরম ডাউনলোড
            </h2>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              নাগরিকত্ব, ওয়ারিশ ও ট্রেড লাইসেন্সসহ ৪৭টি সনদের প্রিন্টযোগ্য ফরম ডাউনলোড করুন।
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('digital-services')}
            className="group text-left bg-white border border-slate-200 hover:border-[#F42A41] rounded-xl p-5 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-rose-50 text-[#F42A41] flex items-center justify-center mb-3">
              <FileText className="w-5 h-5" />
            </div>
            <h2 className="font-bold text-base text-slate-900 group-hover:text-[#F42A41]">
              ডিজিটাল সেবার আবেদন
            </h2>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              অনলাইন, সরাসরি বা ডাকঘর—যেকোনো মাধ্যমে সনদ পেতে ডিজিটাল পেমেন্টসহ আবেদন করুন।
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('complaints')}
            className="group text-left bg-white border border-slate-200 hover:border-[#006A4E] rounded-xl p-5 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-[#006A4E] flex items-center justify-center mb-3">
              <MessageSquareWarning className="w-5 h-5" />
            </div>
            <h2 className="font-bold text-base text-slate-900 group-hover:text-[#006A4E]">
              অভিযোগ / পরামর্শ দাখিল
            </h2>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              নাগরিক সমস্যা, রাস্তা-বাতি ও সেবার মান উন্নয়নে সরাসরি অভিযোগ বা পরামর্শ পাঠান।
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="group text-left bg-white border border-slate-200 hover:border-[#006A4E] rounded-xl p-5 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-[#006A4E] flex items-center justify-center mb-3">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="font-bold text-base text-slate-900 group-hover:text-[#006A4E]">
              নাগরিক ও কর্মকর্তা লগইন
            </h2>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              ব্যক্তিগত ড্যাশবোর্ড থেকে আবেদন ইতিহাস দেখুন অথবা কর্মকর্তা হিসেবে অনুমোদন দিন।
            </p>
          </button>
        </div>
      </section>

      {/* Featured Services Directory Preview */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              জনপ্রিয় সনদ ও ডিজিটাল সেবাসমূহ
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              মোট {toBanglaDigits(services.length)}টি সনদ ও লাইসেন্স সেবা থেকে দ্রুত আবেদন শুরু করুন
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('offline-forms')}
              className="text-sm font-semibold text-[#006A4E] hover:underline whitespace-nowrap cursor-pointer"
            >
              সকল {toBanglaDigits(services.length)}টি অফলাইন ফরম দেখুন →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredServices.map((srv) => (
            <div
              key={srv.id}
              className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-4 hover:border-[#006A4E]/60 transition-colors"
            >
              <div className="space-y-1.5">
                <p className="text-xs text-slate-500">
                  {srv.code} · {srv.category}
                </p>
                <h3 className="font-bold text-base text-slate-900">{srv.name}</h3>
                <p className="text-xs text-slate-600 line-clamp-2">{srv.description}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                <span className="font-mono font-semibold text-[#006A4E]">
                  ফি: {srv.baseFee === 0 ? 'বিনামূল্যে' : `${toBanglaDigits(srv.baseFee)} ৳`}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectServiceForDigital(srv.id)}
                  className="font-semibold text-[#F42A41] hover:underline cursor-pointer"
                >
                  আবেদন করুন
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Notices + Emergency Numbers & Contact Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Notices Preview */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#006A4E]" />
              <h2 className="text-xl font-bold text-slate-900">সাম্প্রতিক নোটিশ বোর্ড</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('notices')}
              className="text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
            >
              সকল নোটিশ দেখুন
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {notices.slice(0, 4).map((notice) => (
              <div key={notice.id} className="py-3.5 first:pt-1 last:pb-1 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    {notice.category} · {notice.publishedAt}
                  </span>
                  {notice.isUrgent && (
                    <span className="font-semibold text-[#F42A41]">জরুরী</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectNotice(notice);
                    onNavigate('notices');
                  }}
                  className="text-left font-semibold text-sm sm:text-base text-slate-900 hover:text-[#006A4E] transition-colors cursor-pointer"
                >
                  {notice.title}
                </button>
                <p className="text-xs text-slate-600 line-clamp-2">{notice.summary}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Emergency Numbers & Contact Preview */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <PhoneCall className="w-5 h-5 text-[#F42A41]" />
                <h2 className="text-xl font-bold text-slate-900">
                  জরুরী নম্বর ও যোগাযোগ
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('emergency')}
                className="text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
              >
                বিস্তারিত
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {emergencyContacts.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500">{item.availability}</p>
                  </div>
                  <a
                    href={`tel:${item.number}`}
                    className="font-mono font-bold text-sm px-3 py-1 rounded bg-rose-50 text-[#F42A41] hover:bg-[#F42A41] hover:text-white transition-colors shrink-0"
                  >
                    {item.number}
                  </a>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 text-xs text-slate-700 space-y-1">
            <p className="font-semibold text-[#006A4E]">কার্যালয়ের ঠিকানা ও সময়সূচি</p>
            <p>{institution.address}</p>
            <p>{institution.officeHours}</p>
          </div>
        </div>
      </section>
    </div>
  );
};
