import React from 'react';
import { EmergencyContact, InstitutionInfo, PortalSection } from '../types/portal';
import { CivicLogo } from './Navbar';

interface FooterProps {
  institution: InstitutionInfo;
  emergencyContacts: EmergencyContact[];
  onNavigate: (section: PortalSection) => void;
}

export const Footer: React.FC<FooterProps> = ({
  institution,
  emergencyContacts,
  onNavigate,
}) => {
  const topHotlines = emergencyContacts.slice(0, 4);

  return (
    <footer className="bg-[#004D38] text-white border-t border-[#003D2C] mt-16 no-print">
      <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-white/15">
          {/* Column 1: Institutional Details */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <CivicLogo className="w-11 h-11 shrink-0" />
              <div>
                <h2 className="text-lg font-bold text-white">
                  {institution.brandTitle}
                </h2>
                <p className="text-xs text-emerald-100/90">
                  {institution.subtitle}
                </p>
              </div>
            </div>
            <p className="text-sm text-emerald-50/85 leading-relaxed max-w-xl">
              {institution.aboutParagraph}
            </p>
            <div className="text-xs text-emerald-100/80 space-y-1 pt-1">
              <p>{institution.address}</p>
              <p>{institution.officeHours}</p>
              <p>
                হেল্পলাইন: <span className="font-mono">{institution.helpline}</span> · ইমেইল:{' '}
                <span>{institution.email}</span>
              </p>
            </div>
          </div>

          {/* Column 2: Portal Navigation */}
          <div>
            <h3 className="text-sm font-semibold text-white pb-3 border-b border-white/15 mb-3">
              পোর্টাল সেকশনসমূহ
            </h3>
            <ul className="space-y-2 text-sm text-emerald-100/90">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-white hover:underline cursor-pointer"
                >
                  হোম ও সারসংক্ষেপ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('notices')}
                  className="hover:text-white hover:underline cursor-pointer"
                >
                  সকল সরকারি নোটিশ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('officials')}
                  className="hover:text-white hover:underline cursor-pointer"
                >
                  প্রশাসক ও কর্মকর্তাবৃন্দ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('offline-forms')}
                  className="hover:text-white hover:underline cursor-pointer"
                >
                  অফলাইন আবেদন ফরম (৪৭টি)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('digital-services')}
                  className="hover:text-white hover:underline cursor-pointer"
                >
                  ডিজিটাল সেবা আবেদন
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('tracking')}
                  className="hover:text-white hover:underline cursor-pointer"
                >
                  আবেদন ট্রাকিং
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('complaints')}
                  className="hover:text-white hover:underline cursor-pointer"
                >
                  অভিযোগ ও পরামর্শ দাখিল
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Emergency Hotlines & Charter */}
          <div>
            <h3 className="text-sm font-semibold text-white pb-3 border-b border-white/15 mb-3">
              জরুরী যোগাযোগ ও তথ্য
            </h3>
            <ul className="space-y-2.5 text-sm">
              {topHotlines.map((item) => (
                <li key={item.id} className="flex items-baseline justify-between gap-2">
                  <span className="text-emerald-100/85 text-xs">{item.title}</span>
                  <span className="font-mono font-semibold text-white shrink-0">
                    {item.number}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-5 pt-4 border-t border-white/15">
              <button
                type="button"
                onClick={() => onNavigate('emergency')}
                className="w-full py-2 px-3 rounded-md bg-[#F42A41] hover:bg-[#D41C32] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                সকল জরুরী নম্বর ও যোগাযোগ দেখুন
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-emerald-100/75">
          <p>
            © ২০২৬ {institution.brandTitle} — সর্বস্বত্ব সংরক্ষিত। ({institution.established})
          </p>
          <p>নাগরিক সনদ ও স্থানীয় সরকার ডিজিটাল সেবা কার্যক্রম</p>
        </div>
      </div>
    </footer>
  );
};
