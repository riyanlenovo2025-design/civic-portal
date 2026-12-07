import React, { useState } from 'react';
import { Clock, Mail, MapPin, PhoneCall } from 'lucide-react';
import { EmergencyContact, InstitutionInfo } from '../types/portal';

interface EmergencyContactSectionProps {
  institution: InstitutionInfo;
  emergencyContacts: EmergencyContact[];
}

export const EmergencyContactSection: React.FC<EmergencyContactSectionProps> = ({
  institution,
  emergencyContacts,
}) => {
  const [filterCat, setFilterCat] = useState<
    'সকল' | 'জরুরী' | 'পৌর সেবা' | 'স্বাস্থ্য ও নিরাপত্তা'
  >('সকল');

  const filtered = emergencyContacts.filter(
    (c) => filterCat === 'সকল' || c.category === filterCat
  );

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          জরুরী নম্বর ও যোগাযোগ তথ্য
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          ২৪ ঘণ্টা জরুরী হেল্পলাইন, থানা, ফায়ার সার্ভিস, অ্যাম্বুলেন্স এবং কার্যালয়ের সরাসরি যোগাযোগ
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-lg w-fit">
        {(['সকল', 'জরুরী', 'পৌর সেবা', 'স্বাস্থ্য ও নিরাপত্তা'] as const).map(
          (cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterCat === cat
                  ? 'bg-[#006A4E] text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          )
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-4"
          >
            <div className="space-y-1.5">
              <p className="text-xs text-slate-500">
                {item.category} · {item.availability}
              </p>
              <h2 className="font-bold text-base text-slate-900">{item.title}</h2>
              <p className="text-xs text-slate-600 leading-relaxed">{item.note}</p>
            </div>
            <a
              href={`tel:${item.number}`}
              className="px-3.5 py-2 rounded-lg bg-[#F42A41] hover:bg-[#D41C32] text-white font-mono font-bold text-sm inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              {item.number}
            </a>
          </div>
        ))}
      </div>

      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[#006A4E] font-bold">
            <MapPin className="w-5 h-5" />
            <h2>কার্যালয়ের ঠিকানা</h2>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {institution.brandTitle}
            <br />
            {institution.address}
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[#006A4E] font-bold">
            <Clock className="w-5 h-5" />
            <h2>অফিস সময়সূচি</h2>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {institution.officeHours}
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[#006A4E] font-bold">
            <Mail className="w-5 h-5" />
            <h2>হেল্পলাইন ও ইমেইল</h2>
          </div>
          <p className="text-sm text-slate-700 font-mono">{institution.helpline}</p>
          <p className="text-sm text-slate-700">{institution.email}</p>
        </div>
      </section>
    </div>
  );
};
