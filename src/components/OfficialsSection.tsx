import React from 'react';
import { Clock, Mail, MapPin, Phone, UserRound } from 'lucide-react';
import { OfficerProfile } from '../types/portal';

interface OfficialsSectionProps {
  brandTitle: string;
  officials: OfficerProfile[];
}

export const OfficialsSection: React.FC<OfficialsSectionProps> = ({
  brandTitle,
  officials,
}) => {
  const administrator = officials.find((o) => o.isAdministrator);
  const otherOfficials = officials.filter((o) => !o.isAdministrator);

  return (
    <div className="space-y-10">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          প্রশাসক ও কর্মকর্তাবৃন্দ
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {brandTitle}-এর প্রশাসনিক প্রধান ও দায়িত্বপ্রাপ্ত কর্মকর্তাদের তথ্য
        </p>
      </div>

      {/* Featured Administrator Card with Photo & Message */}
      {administrator && (
        <section
          aria-label="প্রশাসকের পরিচিতি"
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
            <div className="md:col-span-4">
              <div className="aspect-square max-w-[280px] mx-auto rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                {administrator.photoUrl ? (
                  <img
                    src={administrator.photoUrl}
                    alt={administrator.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#006A4E]">
                    <UserRound className="w-16 h-16" />
                  </div>
                )}
              </div>
            </div>

            <div className="md:col-span-8 space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#F42A41]">
                  {administrator.department}
                </p>
                <h2 className="text-2xl font-bold text-slate-900">
                  {administrator.name}
                </h2>
                <p className="text-sm font-semibold text-[#006A4E]">
                  {administrator.designation}
                </p>
              </div>

              {administrator.message && (
                <blockquote className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 text-sm text-slate-800 leading-relaxed">
                  “{administrator.message}”
                </blockquote>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 pt-1">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#006A4E] shrink-0" />
                  <span className="font-mono">{administrator.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#006A4E] shrink-0" />
                  <span className="truncate">{administrator.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#006A4E] shrink-0" />
                  <span>{administrator.roomNo}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#006A4E] shrink-0" />
                  <span>{administrator.officeHours}</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* All Other Municipal / Union / City Corporation Officials */}
      <section className="space-y-5">
        <h2 className="text-xl font-bold text-slate-900">
          শাখা ভিত্তিক দায়িত্বপ্রাপ্ত কর্মকর্তাবৃন্দ
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {otherOfficials.map((officer) => (
            <article
              key={officer.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="p-5 flex items-center gap-4 border-b border-slate-100">
                <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                  {officer.photoUrl ? (
                    <img
                      src={officer.photoUrl}
                      alt={officer.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#006A4E] bg-emerald-50">
                      <UserRound className="w-8 h-8" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">{officer.department}</p>
                  <h3 className="font-bold text-base text-slate-900 truncate">
                    {officer.name}
                  </h3>
                  <p className="text-xs font-semibold text-[#006A4E] mt-0.5">
                    {officer.designation}
                  </p>
                </div>
              </div>

              <div className="p-5 space-y-2 text-xs text-slate-700">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#006A4E] shrink-0" />
                  <span className="font-mono">{officer.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#006A4E] shrink-0" />
                  <span className="truncate">{officer.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#006A4E] shrink-0" />
                  <span>{officer.roomNo}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#006A4E] shrink-0" />
                  <span>{officer.officeHours}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
