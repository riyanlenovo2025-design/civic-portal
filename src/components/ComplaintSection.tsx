import React, { useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { AuthUser, ComplaintSubmission } from '../types/portal';

interface ComplaintSectionProps {
  currentUser: AuthUser | null;
  authToken: string | null;
}

export const ComplaintSection: React.FC<ComplaintSectionProps> = ({
  currentUser,
  authToken,
}) => {
  const [type, setType] = useState<'' | 'অভিযোগ' | 'পরামর্শ'>('');
  const [name, setName] = useState(currentUser?.fullNameBn || '');
  const [mobile, setMobile] = useState(currentUser?.mobile || '');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState<ComplaintSubmission | null>(null);

  const [lookupRef, setLookupRef] = useState('');
  const [lookupMobile, setLookupMobile] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [lookupResult, setLookupResult] = useState<ComplaintSubmission | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (
      !type ||
      !name.trim() ||
      !mobile.trim() ||
      !subject.trim() ||
      !details.trim()
    ) {
      setErrorMsg(
        'অনুগ্রহ করে ধরন নির্বাচন করুন এবং তারকা (*) চিহ্নিত সকল ঘর পূরণ করুন।'
      );
      return;
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          type,
          name,
          mobile,
          subject,
          details,
          attachmentName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'দাখিল করা যায়নি।');
        return;
      }
      setSubmitted(data.complaint);
      setSubject('');
      setDetails('');
      setAttachmentName('');
    } catch {
      setErrorMsg('সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    if (!lookupRef.trim() || !lookupMobile.trim()) {
      setLookupError('রেফারেন্স নম্বর ও মোবাইল নম্বর দিন।');
      return;
    }
    try {
      const params = new URLSearchParams({
        referenceId: lookupRef.trim(),
        mobile: lookupMobile.trim(),
      });
      const res = await fetch(`/api/complaints/track?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setLookupResult(null);
        setLookupError(data.error || 'তথ্য পাওয়া যায়নি।');
        return;
      }
      setLookupResult(data.complaint);
    } catch {
      setLookupError('সার্ভার ত্রুটি হয়েছে।');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#006A4E]">
            অভিযোগ / পরামর্শ দাখিল
          </h1>
          <p className="text-sm text-slate-600">
            আপনার অভিযোগ বা পরামর্শ জানান। আমরা দ্রুত পদক্ষেপ নেব।
          </p>
        </div>

        {submitted ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#006A4E] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="font-bold text-lg text-[#006A4E]">
                  আপনার {submitted.type} সফলভাবে দাখিল হয়েছে
                </h2>
                <p className="text-sm text-slate-700">
                  রেফারেন্স নম্বর:{' '}
                  <strong className="font-mono text-[#006A4E]">
                    {submitted.referenceId}
                  </strong>
                </p>
                <p className="text-xs text-slate-600">
                  অবস্থা: {submitted.status} · তারিখ: {submitted.createdAt}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSubmitted(null)}
              className="px-4 py-2 rounded-lg bg-[#006A4E] text-white text-sm font-semibold cursor-pointer"
            >
              নতুন আরেকটি অভিযোগ/পরামর্শ লিখুন
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="cmp-type"
                className="block text-sm font-medium text-slate-800"
              >
                আপনি কী দাখিল করতে চান? <span className="text-[#F42A41]">*</span>
              </label>
              <select
                id="cmp-type"
                value={type}
                onChange={(e) =>
                  setType(e.target.value as '' | 'অভিযোগ' | 'পরামর্শ')
                }
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#006A4E]"
              >
                <option value="">-- নির্বাচন করুন --</option>
                <option value="অভিযোগ">অভিযোগ</option>
                <option value="পরামর্শ">পরামর্শ</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="cmp-name"
                  className="block text-sm font-medium text-slate-800"
                >
                  আপনার নাম <span className="text-[#F42A41]">*</span>
                </label>
                <input
                  id="cmp-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="আপনার পূর্ণ নাম"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="cmp-mobile"
                  className="block text-sm font-medium text-slate-800"
                >
                  মোবাইল নম্বর <span className="text-[#F42A41]">*</span>
                </label>
                <input
                  id="cmp-mobile"
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cmp-subject"
                className="block text-sm font-medium text-slate-800"
              >
                বিষয় <span className="text-[#F42A41]">*</span>
              </label>
              <input
                id="cmp-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="অভিযোগ / পরামর্শের বিষয় লিখুন"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cmp-details"
                className="block text-sm font-medium text-slate-800"
              >
                বিস্তারিত বিবরণ <span className="text-[#F42A41]">*</span>
              </label>
              <textarea
                id="cmp-details"
                rows={4}
                required
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="বিস্তারিত লিখুন..."
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cmp-file"
                className="block text-sm font-medium text-slate-800"
              >
                প্রমাণ / ছবি / ফাইল আপলোড (ঐচ্ছিক)
              </label>
              <input
                id="cmp-file"
                type="file"
                onChange={(e) =>
                  setAttachmentName(e.target.files?.[0]?.name || '')
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:bg-slate-100 file:text-slate-700"
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="bg-rose-50 border border-rose-200 text-[#D41C32] text-sm rounded-lg px-4 py-2.5"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-6 rounded-lg bg-[#F42A41] hover:bg-[#D41C32] disabled:opacity-60 text-white font-bold text-base transition-colors cursor-pointer"
            >
              {submitting ? 'দাখিল হচ্ছে...' : 'দাখিল করুন'}
            </button>
          </form>
        )}
      </div>

      {/* Complaint Status Lookup */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          দাখিলকৃত অভিযোগ/পরামর্শের অবস্থা যাচাই করুন
        </h2>
        <form
          onSubmit={handleTrackComplaint}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          <input
            type="text"
            value={lookupRef}
            onChange={(e) => setLookupRef(e.target.value)}
            placeholder="রেফারেন্স (CMP-2026-000041)"
            aria-label="অভিযোগ রেফারেন্স নম্বর"
            className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
          />
          <input
            type="tel"
            value={lookupMobile}
            onChange={(e) => setLookupMobile(e.target.value)}
            placeholder="মোবাইল নম্বর (01711000001)"
            aria-label="অভিযোগকারীর মোবাইল নম্বর"
            className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            যাচাই করুন
          </button>
        </form>

        {lookupError && (
          <p className="text-xs text-[#D41C32]">{lookupError}</p>
        )}

        {lookupResult && (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-sm space-y-1.5">
            <div className="flex justify-between">
              <span className="font-mono text-xs text-slate-500">
                {lookupResult.referenceId} · {lookupResult.type}
              </span>
              <span className="font-bold text-[#006A4E]">{lookupResult.status}</span>
            </div>
            <p className="font-semibold text-slate-900">{lookupResult.subject}</p>
            <p className="text-xs text-slate-600">{lookupResult.details}</p>
            {lookupResult.officerReply && (
              <p className="text-xs text-[#006A4E] pt-1">
                <strong>প্রশাসনিক উত্তর:</strong> {lookupResult.officerReply}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
