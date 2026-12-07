import React, { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, Search, Truck } from 'lucide-react';
import {
  AuthUser,
  DeliveryMode,
  DigitalApplication,
  PaymentMethod,
  ServiceItem,
} from '../types/portal';
import {
  calculateFeeBreakdown,
  filterServices,
  getDeliveryModeLabel,
  toBanglaDigits,
} from '../utils/portalLogic';

interface DigitalServiceSectionProps {
  services: ServiceItem[];
  preselectedServiceId?: string;
  currentUser: AuthUser | null;
  authToken: string | null;
  onTrackApplication: (trackingId: string, mobile: string) => void;
}

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
}> = [
  { id: 'bkash', label: 'বিকাশ (bKash)' },
  { id: 'nagad', label: 'নগদ (Nagad)' },
  { id: 'rocket', label: 'রকেট (Rocket)' },
  { id: 'card', label: 'কার্ড / ব্যাংক' },
];

export const DigitalServiceSection: React.FC<DigitalServiceSectionProps> = ({
  services,
  preselectedServiceId,
  currentUser,
  authToken,
  onTrackApplication,
}) => {
  const [serviceSearch, setServiceSearch] = useState('');
  const [serviceId, setServiceId] = useState(
    preselectedServiceId || 'nagorikotto-sonod'
  );
  const [applicantName, setApplicantName] = useState(
    currentUser?.fullNameBn || ''
  );
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [nid, setNid] = useState(currentUser?.nid || '');
  const [mobile, setMobile] = useState(currentUser?.mobile || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [address, setAddress] = useState(currentUser?.presentAddress || '');
  const [reason, setReason] = useState('');
  const [attachmentNames, setAttachmentNames] = useState<string[]>([]);
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('online');
  const [postalAddress, setPostalAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash');
  const [paymentAccount, setPaymentAccount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedApp, setSubmittedApp] = useState<DigitalApplication | null>(
    null
  );

  useEffect(() => {
    if (preselectedServiceId) {
      setServiceId(preselectedServiceId);
    }
  }, [preselectedServiceId]);

  useEffect(() => {
    if (currentUser) {
      if (!applicantName) setApplicantName(currentUser.fullNameBn);
      if (!nid && currentUser.nid) setNid(currentUser.nid);
      if (!mobile) setMobile(currentUser.mobile);
      if (!email && currentUser.email) setEmail(currentUser.email);
      if (!address && currentUser.presentAddress) {
        setAddress(currentUser.presentAddress);
      }
    }
  }, [currentUser]);

  const filteredServices = filterServices(serviceSearch, 'সকল', services);
  const selectedService =
    services.find((s) => s.id === serviceId) || services[0];
  const fees = calculateFeeBreakdown(selectedService.baseFee, deliveryMode);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) {
      setAttachmentNames([]);
      return;
    }
    setAttachmentNames(Array.from(files).map((f) => f.name));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (
      !applicantName.trim() ||
      !fatherName.trim() ||
      !nid.trim() ||
      !mobile.trim() ||
      !address.trim()
    ) {
      setErrorMsg('অনুগ্রহ করে তারকা (*) চিহ্নিত সকল আবশ্যক তথ্য পূরণ করুন।');
      return;
    }
    if (fees.totalFee > 0 && !paymentAccount.trim()) {
      setErrorMsg(
        'ডিজিটাল পেমেন্ট সম্পন্ন করতে আপনার পেমেন্ট অ্যাকাউন্ট / মোবাইল নম্বর দিন।'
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

      const res = await fetch('/api/applications', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          serviceId: selectedService.id,
          applicantName,
          fatherName,
          motherName,
          nid,
          mobile,
          email,
          address,
          reason,
          attachmentNames,
          deliveryMode,
          postalAddress: postalAddress || address,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'আবেদন জমা দেওয়া যায়নি।');
        return;
      }
      setSubmittedApp(data.application);
    } catch {
      setErrorMsg('সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmittedApp(null);
    setErrorMsg('');
    setReason('');
    setAttachmentNames([]);
    setPaymentAccount('');
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#006A4E]">
            ডিজিটাল সেবা আবেদন
          </h1>
          <p className="text-sm text-slate-600">
            নাগরিকত্ব সনদসহ সকল {toBanglaDigits(services.length)} ধরনের সনদ ও সেবার জন্য অনলাইন আবেদন ও পেমেন্ট করুন
          </p>
        </div>

        <div className="bg-[#DCFCE7] border border-emerald-200 rounded-lg px-4 py-3 text-xs sm:text-sm text-[#00523C] font-medium">
          সঠিক তথ্য দিয়ে আবেদন করুন। আবেদন জমা দেওয়ার পর একটি ট্রাকিং নম্বর ও ডিজিটাল পেমেন্ট রশিদ পাবেন।
        </div>

        {submittedApp ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-7 h-7 text-[#006A4E] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-[#006A4E]">
                  ডিজিটাল পেমেন্ট ও আবেদন সফলভাবে সম্পন্ন হয়েছে!
                </h2>
                <p className="text-sm text-slate-700">
                  সেবা: <strong>{submittedApp.serviceName}</strong> · আবেদনকারী:{' '}
                  <strong>{submittedApp.applicantName}</strong>
                </p>
              </div>
            </div>

            <div className="bg-white border border-emerald-200 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-500">আপনার ট্রাকিং নম্বর</p>
                <p className="font-mono font-bold text-lg text-[#006A4E]">
                  {submittedApp.trackingId}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">ডিজিটাল পেমেন্ট রশিদ (TXN)</p>
                <p className="font-mono font-bold text-base text-slate-900">
                  {submittedApp.transactionId} ({toBanglaDigits(submittedApp.totalFee)} ৳ পরিশোধিত)
                </p>
              </div>
              <div className="sm:col-span-2 text-xs text-slate-600">
                সনদ গ্রহণের মাধ্যম:{' '}
                <strong>{getDeliveryModeLabel(submittedApp.deliveryMode)}</strong>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  onTrackApplication(submittedApp.trackingId, submittedApp.mobile)
                }
                className="px-5 py-2.5 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white text-sm font-semibold cursor-pointer"
              >
                এখনই আবেদন ট্রাক করুন
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium cursor-pointer"
              >
                নতুন আরেকটি আবেদন করুন
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Service Search & Select */}
            <div className="space-y-2 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label
                  htmlFor="service-select"
                  className="text-sm font-semibold text-slate-800"
                >
                  সেবার ধরন নির্বাচন করুন <span className="text-[#F42A41]">*</span>
                </label>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={serviceSearch}
                    onChange={(e) => {
                      const val = e.target.value;
                      setServiceSearch(val);
                      const matches = filterServices(val, 'সকল', services);
                      if (
                        matches.length > 0 &&
                        !matches.some((m) => m.id === serviceId)
                      ) {
                        setServiceId(matches[0].id);
                      }
                    }}
                    placeholder="সেবাসমূহ খুঁজতে টাইপ করুন"
                    aria-label="সেবাসমূহ খুঁজতে টাইপ করুন"
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
              </div>

              <select
                id="service-select"
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
              >
                {filteredServices.length === 0 ? (
                  <option value={serviceId}>কোনো সেবা পাওয়া যায়নি</option>
                ) : (
                  filteredServices.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code} — ফি: {s.baseFee === 0 ? 'বিনামূল্যে' : `${toBanglaDigits(s.baseFee)} টাকা`})
                    </option>
                  ))
                )}
              </select>

              <p className="text-xs text-slate-600">
                প্রয়োজনীয় কাগজপত্র: {selectedService.requiredDocs.join(' · ')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="app-name"
                  className="block text-sm font-medium text-slate-800"
                >
                  আবেদনকারীর পূর্ণ নাম <span className="text-[#F42A41]">*</span>
                </label>
                <input
                  id="app-name"
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="আপনার পূর্ণ নাম লিখুন"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="app-father"
                  className="block text-sm font-medium text-slate-800"
                >
                  পিতার নাম <span className="text-[#F42A41]">*</span>
                </label>
                <input
                  id="app-father"
                  type="text"
                  required
                  value={fatherName}
                  onChange={(e) => setFatherName(e.target.value)}
                  placeholder="পিতার পূর্ণ নাম লিখুন"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="app-mother"
                  className="block text-sm font-medium text-slate-800"
                >
                  মাতার নাম
                </label>
                <input
                  id="app-mother"
                  type="text"
                  value={motherName}
                  onChange={(e) => setMotherName(e.target.value)}
                  placeholder="মাতার নাম লিখুন"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="app-nid"
                  className="block text-sm font-medium text-slate-800"
                >
                  জাতীয় পরিচয়পত্র (NID) নম্বর <span className="text-[#F42A41]">*</span>
                </label>
                <input
                  id="app-nid"
                  type="text"
                  required
                  value={nid}
                  onChange={(e) => setNid(e.target.value)}
                  placeholder="১০ বা ১৭ ডিজিটের NID নম্বর"
                  className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="app-mobile"
                  className="block text-sm font-medium text-slate-800"
                >
                  মোবাইল নম্বর <span className="text-[#F42A41]">*</span>
                </label>
                <input
                  id="app-mobile"
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="app-email"
                  className="block text-sm font-medium text-slate-800"
                >
                  ইমেইল (ঐচ্ছিক)
                </label>
                <input
                  id="app-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@email.com"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="app-address"
                className="block text-sm font-medium text-slate-800"
              >
                ঠিকানা <span className="text-[#F42A41]">*</span>
              </label>
              <textarea
                id="app-address"
                rows={2}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="গ্রাম/বাড়ি, ওয়ার্ড, ইউনিয়ন/পৌরসভা, উপজেলা, জেলা"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="app-reason"
                className="block text-sm font-medium text-slate-800"
              >
                আবেদনের কারণ / বিস্তারিত বিবরণ
              </label>
              <textarea
                id="app-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="আবেদনের প্রয়োজনীয়তা লিখুন..."
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="app-files"
                className="block text-sm font-medium text-slate-800"
              >
                প্রয়োজনীয় কাগজপত্র আপলোড (ঐচ্ছিক)
              </label>
              <input
                id="app-files"
                type="file"
                multiple
                onChange={handleFileChange}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:bg-slate-100 file:text-slate-700"
              />
              {attachmentNames.length > 0 && (
                <p className="text-xs text-[#006A4E]">
                  সংযুক্ত ফাইল: {attachmentNames.join(', ')}
                </p>
              )}
            </div>

            {/* Delivery Channel Selection */}
            <fieldset className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/70">
              <legend className="px-2 text-sm font-bold text-[#006A4E] inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4" />
                সনদ গ্রহণের মাধ্যম নির্বাচন করুন
              </legend>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'online' as DeliveryMode,
                    title: 'অনলাইন কপি',
                    sub: 'ডিজিটাল PDF ডাউনলোড (অতিরিক্ত চার্জ নেই)',
                  },
                  {
                    id: 'physical_postal' as DeliveryMode,
                    title: 'সরাসরি / ডাকঘর',
                    sub: 'অফিস কাউন্টার বা ডাকযোগে (+৩০ ৳)',
                  },
                  {
                    id: 'both' as DeliveryMode,
                    title: '২টি একসাথে',
                    sub: 'অনলাইন + সরাসরি/ডাকঘর (+৩০ ৳)',
                  },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                      deliveryMode === opt.id
                        ? 'border-[#006A4E] bg-emerald-50'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="deliveryMode"
                        value={opt.id}
                        checked={deliveryMode === opt.id}
                        onChange={() => setDeliveryMode(opt.id)}
                        className="accent-[#006A4E]"
                      />
                      <span className="text-sm font-semibold text-slate-900">
                        {opt.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 pl-5">{opt.sub}</p>
                  </label>
                ))}
              </div>

              {deliveryMode !== 'online' && (
                <div className="space-y-1 pt-1">
                  <label
                    htmlFor="postal-address"
                    className="block text-xs font-medium text-slate-700"
                  >
                    ডাকঘর / প্রেরণের ঠিকানা (খালি রাখলে উপরের ঠিকানা ব্যবহৃত হবে)
                  </label>
                  <input
                    id="postal-address"
                    type="text"
                    value={postalAddress}
                    onChange={(e) => setPostalAddress(e.target.value)}
                    placeholder="গ্রাম/মহল্লা, ডাকঘর, পোস্ট কোড, উপজেলা"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
              )}
            </fieldset>

            {/* Digital Payment */}
            <fieldset className="border border-slate-200 rounded-xl p-4 space-y-3 bg-white">
              <legend className="px-2 text-sm font-bold text-[#006A4E] inline-flex items-center gap-1.5">
                <CreditCard className="w-4 h-4" />
                অনলাইন ডিজিটাল পেমেন্ট
              </legend>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {PAYMENT_OPTIONS.map((pm) => (
                  <label
                    key={pm.id}
                    className={`border rounded-lg p-2.5 cursor-pointer text-center transition-colors ${
                      paymentMethod === pm.id
                        ? 'border-[#006A4E] bg-emerald-50 text-[#006A4E]'
                        : 'border-slate-200 hover:border-slate-300 text-slate-800'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={pm.id}
                      checked={paymentMethod === pm.id}
                      onChange={() => setPaymentMethod(pm.id)}
                      className="sr-only"
                    />
                    <p className="text-xs sm:text-sm font-bold">{pm.label}</p>
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-1">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span>সেবা ফি ({selectedService.name}):</span>
                    <span className="font-mono font-semibold">
                      {toBanglaDigits(fees.baseFee)} ৳
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>ডেলিভারি / ডাক চার্জ:</span>
                    <span className="font-mono font-semibold">
                      {toBanglaDigits(fees.deliveryFee)} ৳
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-200 text-sm font-bold text-[#006A4E]">
                    <span>মোট পরিশোধযোগ্য:</span>
                    <span className="font-mono">{toBanglaDigits(fees.totalFee)} ৳</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="payment-account"
                    className="block text-xs font-medium text-slate-700"
                  >
                    {paymentMethod === 'card'
                      ? 'কার্ডের শেষ ৪ ডিজিট / অ্যাকাউন্ট নম্বর'
                      : 'পেমেন্ট ওয়ালেট নম্বর (যেমন: 017XXXXXXXX)'}
                  </label>
                  <input
                    id="payment-account"
                    type="text"
                    value={paymentAccount}
                    onChange={(e) => setPaymentAccount(e.target.value)}
                    placeholder={
                      paymentMethod === 'card' ? 'XXXX-XXXX-1234' : '01XXXXXXXXX'
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
              </div>
            </fieldset>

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
              {submitting
                ? 'পেমেন্ট ও আবেদন প্রক্রিয়াকরণ চলছে...'
                : fees.totalFee > 0
                ? `${toBanglaDigits(fees.totalFee)} টাকা পেমেন্ট ও আবেদন জমা দিন`
                : 'আবেদন জমা দিন'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
