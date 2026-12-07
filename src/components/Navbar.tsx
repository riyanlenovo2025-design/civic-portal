import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AuthUser, PortalSection } from '../types/portal';

interface NavbarProps {
  activeSection: PortalSection;
  onNavigate: (section: PortalSection) => void;
  currentUser: AuthUser | null;
  brandTitle: string;
}

const NAV_ITEMS: Array<{ id: PortalSection; label: string }> = [
  { id: 'home', label: 'হোম' },
  { id: 'notices', label: 'নোটিশ' },
  { id: 'officials', label: 'কর্মকর্তাবৃন্দ' },
  { id: 'offline-forms', label: 'অফলাইন ফরম' },
  { id: 'digital-services', label: 'ডিজিটাল সেবা' },
  { id: 'tracking', label: 'আবেদন ট্রাকিং' },
  { id: 'complaints', label: 'অভিযোগ/পরামর্শ' },
  { id: 'emergency', label: 'জরুরী ও যোগাযোগ' },
];

export const CivicLogo: React.FC<{ className?: string }> = ({
  className = 'w-9 h-9',
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="32" cy="32" r="30" fill="#006A4E" stroke="#FFFFFF" strokeWidth="2.5" />
    <circle cx="32" cy="32" r="24" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 2" />
    <circle cx="32" cy="30" r="11" fill="#F42A41" />
    <path
      d="M17 44H47M21 44V35H43V44M26 35V28L32 23L38 28V35"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const Navbar: React.FC<NavbarProps> = ({
  activeSection,
  onNavigate,
  currentUser,
  brandTitle,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelect = (id: PortalSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#006A4E] text-white border-b border-[#00523C]">
      <div className="max-w-[1380px] mx-auto px-3 sm:px-4 lg:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6">
        {/* Zone 1: Logo + Institution Name */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex items-center gap-2 text-left min-w-0 sm:shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded cursor-pointer"
        >
          <CivicLogo className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" />
          <span className="font-display font-bold text-sm sm:text-base lg:text-lg tracking-tight text-white truncate sm:whitespace-nowrap">
            {brandTitle}
          </span>
        </button>

        {/* Zone 2: Single-line navigation links on desktop */}
        <nav
          aria-label="প্রধান নেভিগেশন"
          className="hidden xl:flex items-center gap-2.5 text-[14px] font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`py-1.5 px-2.5 rounded-md border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white/15 border-[#F42A41] text-white font-semibold'
                    : 'border-transparent text-white/90 hover:text-white hover:bg-white/10'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Auth Action + Mobile Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('auth')}
            className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-md text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeSection === 'auth'
                ? 'bg-white text-[#006A4E]'
                : 'bg-[#F42A41] hover:bg-[#D41C32] text-white'
            }`}
          >
            {currentUser ? (
              <>
                <span className="sm:hidden">ড্যাশবোর্ড</span>
                <span className="hidden sm:inline">
                  {currentUser.role === 'admin'
                    ? 'অ্যাডমিন ড্যাশবোর্ড'
                    : currentUser.role === 'officer'
                    ? 'কর্মকর্তা ড্যাশবোর্ড'
                    : 'নাগরিক ড্যাশবোর্ড'}
                </span>
              </>
            ) : (
              <>
                <span className="sm:hidden">লগইন</span>
                <span className="hidden sm:inline">লগইন / নিবন্ধন</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'মেনু বন্ধ করুন' : 'নেভিগেশন মেনু খুলুন'}
            aria-expanded={mobileMenuOpen}
            className="xl:hidden p-2 rounded-md hover:bg-white/10 text-white shrink-0 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive drawer for tablet/mobile */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-[#005740] border-t border-white/15 px-4 py-3">
          <nav
            aria-label="মোবাইল নেভিগেশন"
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`px-3 py-2.5 rounded-md text-sm font-medium text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#F42A41] text-white'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
};
