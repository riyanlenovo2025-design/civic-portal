import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, FileCheck2, Search } from 'lucide-react';
import { DigitalApplication } from '../types/portal';
import {
  getDeliveryModeLabel,
  getStatusLabel,
  toBanglaDigits,
} from '../utils/portalLogic';

interface TrackingSectionProps {
  initialTrackingId?: string;
  initialMobile?: string;
  onDownloadCertificate: (app: DigitalApplication) => void;
}

export const TrackingSection: React.FC<TrackingSectionProps> = ({
  initialTrackingId = '',
  initialMobile = '',
  onDownloadCertificate,
}) => {
  const [trackingId, setTrackingId] = useState(initialTrackingId);
  const [mobile, setMobile] = useState(initialMobile);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<DigitalApplication | null>(null);

  const performLookup = async (idVal: string, mobVal: string) => {
    setErrorMsg('');
    if (!idVal.trim() || !mobVal.trim()) {
      setErrorMsg('অনুগ্রহ করে ট্রাকিং নম্বর এবং মোবাইল নম্বর উভয়ই লিখুন।');
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({
        trackingId: idVal.trim(),
        mobile: mobVal.trim(),
      });
      const res = await fetch(`/api/applications/track?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setResult(null);
        setErrorMsg(data.error || 'আবেদনটি পাওয়া যায়নি।');
        return;
      }
      setResult(data.application);
    } catch {
      setErrorMsg('সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialTrackingId && initialMobile) {
      setTrackingId(initialTrackingId);
      setMobile(initialMobile);
      performLookup(initialTrackingId, initialMobile);
    }
  }, [initialTrackingId, initialMobile]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLookup(trackingId, mobile);
  };

  const canDownloadOnline =
    result &&
    (result.status === 'approved' || result.status === 'dispatched') &&
    (result.deliveryMode === 'online' || result.deliveryMode === 'both');

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#006A4E]">
            আবেদন ট্রাকিং
          </h1>
          <p className="text-sm text-slate-600">
            আপনার ডিজিটাল আবেদনের বর্তমান অবস্থা জানতে ট্রাকিং নম্বর ও মোবাইল নম্বর দিন
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="track-id"
              className="block text-sm font-medium text-slate-800"
            >
              ট্রাকিং / আবেদন নম্বর <span className="text-[#F42A41]">*</span>
            </label>
            <input
              id="track-id"
              type="text"
              required
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
              placeholder="উদাহরণ: APP-2026-000123"
              className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="track-mobile"
              className="block text-sm font-medium text-slate-800"
            >
              মোবাইল নম্বর <span className="text-[#F42A41]">*</span>
            </label>
            <input
              id="track-mobile"
              type="tel"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="আবেদনে ব্যবহৃত মোবাইল নম্বর (যেমন: 01711000001)"
              className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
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
            disabled={loading}
            className="w-full py-3 px-6 rounded-lg bg-[#006A4E] hover:bg-[#00523C] disabled:opacity-60 text-white font-bold text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
            {loading ? 'খোঁজা হচ্ছে...' : 'ট্র্যাক করুন'}
          </button>
        </form>

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>নমুনা যাচাই: APP-2026-000123 (মোবাইল: 01711000001)</span>
          <button
            type="button"
            onClick={() => {
              setTrackingId('APP-2026-000123');
              setMobile('01711000001');
              performLookup('APP-2026-000123', '01711000001');
            }}
            className="font-semibold text-[#006A4E] hover:underline cursor-pointer"
          >
            নমুনা আবেদন দেখুন
          </button>
        </div>
      </div>

      {result && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs font-mono text-slate-500">
                ট্রাকিং নং: {result.trackingId}
              </p>
              <h2 className="text-xl font-bold text-slate-900">
                {result.serviceName} — {result.applicantName}
              </h2>
            </div>
            <span
              className={`text-sm font-bold px-3 py-1 rounded-md w-fit ${
                result.status === 'rejected'
                  ? 'bg-rose-50 text-[#D41C32]'
                  : result.status === 'approved' || result.status === 'dispatched'
                  ? 'bg-emerald-50 text-[#006A4E]'
                  : 'bg-amber-50 text-amber-800'
              }`}
            >
              {getStatusLabel(result.status)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">পিতার নাম ও ঠিকানা</p>
              <p className="font-medium text-slate-900">
                {result.fatherName} · {result.address}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">সনদ গ্রহণের মাধ্যম</p>
              <p className="font-medium text-slate-900">
                {getDeliveryModeLabel(result.deliveryMode)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">পেমেন্ট বিবরণ</p>
              <p className="font-mono text-slate-900">
                {result.transactionId} · {toBanglaDigits(result.totalFee)} টাকা (পরিশোধিত)
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">দাখিল ও হালনাগাদ</p>
              <p className="font-mono text-slate-900">
                {result.createdAt} → {result.updatedAt}
              </p>
            </div>
          </div>

          {result.officerNote && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-sm text-slate-800">
              <strong className="text-[#006A4E]">কর্মকর্তার মন্তব্য:</strong>{' '}
              {result.officerNote}
            </div>
          )}

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900">অগ্রগতির ধাপসমূহ</h3>
            <ol className="space-y-3">
              {result.timeline.map((step, i) => (
                <li
                  key={step.step}
                  className="flex items-start justify-between gap-3 border border-slate-100 rounded-lg p-3"
                >
                  <div className="flex items-center gap-2.5">
                    {step.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-[#006A4E] shrink-0" />
                    ) : (
                      <Clock className="w-5 h-5 text-slate-300 shrink-0" />
                    )}
                    <span
                      className={`text-sm font-medium ${
                        step.completed ? 'text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      {toBanglaDigits(i + 1)}. {step.label}
                    </span>
                  </div>
                  <span className="text-xs font-mono text-slate-500 shrink-0">
                    {step.timestamp}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          {canDownloadOnline && (
            <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#006A4E] font-semibold">
                আপনার ডিজিটাল সনদটি ডাউনলোড ও প্রিন্টের জন্য প্রস্তুত।
              </p>
              <button
                type="button"
                onClick={() => onDownloadCertificate(result)}
                className="px-5 py-2.5 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <FileCheck2 className="w-4 h-4" />
                ডিজিটাল সনদ ডাউনলোড করুন
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
