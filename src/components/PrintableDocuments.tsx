import React from 'react';
import { Download, Printer, X } from 'lucide-react';
import {
  DigitalApplication,
  InstitutionInfo,
  ServiceItem,
} from '../types/portal';
import { getDeliveryModeLabel, toBanglaDigits } from '../utils/portalLogic';
import { CivicLogo } from './Navbar';

interface PrintableOfflineFormModalProps {
  institution: InstitutionInfo;
  service: ServiceItem | null;
  onClose: () => void;
}

export const PrintableOfflineFormModal: React.FC<PrintableOfflineFormModalProps> = ({
  institution,
  service,
  onClose,
}) => {
  if (!service) return null;

  const handleDownloadHtml = () => {
    const htmlContent = `<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8" />
<title>${service.name} - আবেদন ফরম</title>
<style>
  body { font-family: "Noto Sans Bengali", sans-serif; max-width: 780px; margin: 32px auto; padding: 24px; color: #0f172a; line-height: 1.7; }
  .header { text-align: center; border-bottom: 2px solid #006A4E; padding-bottom: 12px; margin-bottom: 20px; }
  .header h1 { margin: 0; font-size: 22px; color: #006A4E; }
  .header p { margin: 4px 0 0; font-size: 13px; color: #475569; }
  .badge { display: inline-block; margin-top: 8px; padding: 4px 12px; border: 1px solid #006A4E; font-weight: bold; font-size: 15px; }
  .row { margin-bottom: 12px; border-bottom: 1px dotted #cbd5e1; padding-bottom: 6px; }
  .docs { background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; margin-top: 16px; }
  .sig { display: flex; justify-content: space-between; margin-top: 48px; font-size: 13px; }
</style>
</head>
<body>
  <div class="header">
    <h1>${institution.brandTitle}</h1>
    <p>${institution.address}</p>
    <div class="badge">${service.name} এর জন্য অফলাইন আবেদন ফরম (${service.code})</div>
  </div>
  <p>বরাবর,<br/>প্রশাসক / মেয়র / চেয়ারম্যান,<br/>${institution.brandTitle}</p>
  <p><strong>বিষয়: ${service.name} প্রদানের জন্য আবেদন।</strong></p>
  <div class="row">১। আবেদনকারীর পূর্ণ নাম (বাংলায়): ....................................................................................</div>
  <div class="row">২। পূর্ণ নাম (ইংরেজিতে): ..............................................................................................</div>
  <div class="row">৩। পিতার / স্বামীর নাম: ...............................................................................................</div>
  <div class="row">৪। মাতার নাম: ..........................................................................................................</div>
  <div class="row">৫। জাতীয় পরিচয়পত্র (NID) / জন্মনিবন্ধন নম্বর: ...............................................................</div>
  <div class="row">৬। জন্ম তারিখ: ........................................ মোবাইল নম্বর: .............................................</div>
  <div class="row">৭। স্থায়ী ঠিকানা (গ্রাম/মহল্লা, ওয়ার্ড নং, ডাকঘর, উপজেলা, জেলা): .......................................</div>
  <div class="row">৮। বর্তমান ঠিকানা: ....................................................................................................</div>
  <div class="row">৯। আবেদনের কারণ / বিস্তারিত বিবরণ: ..........................................................................</div>
  <div class="row">১০। সনদ গ্রহণের মাধ্যম: [ ] সরাসরি অফিস   [ ] ডাকঘর   [ ] অনলাইন কপি</div>
  <div class="docs">
    <strong>সংযুক্ত প্রয়োজনীয় কাগজপত্র:</strong>
    <ul>${service.requiredDocs.map((d) => `<li>${d}</li>`).join('')}</ul>
    <p><strong>নির্ধারিত ফি:</strong> ${service.baseFee === 0 ? 'বিনামূল্যে' : `${toBanglaDigits(service.baseFee)} টাকা`}</p>
  </div>
  <div class="sig">
    <div>ওয়ার্ড কাউন্সিলর / সদস্যের সুপারিশ ও সিল</div>
    <div>আবেদনকারীর স্বাক্ষর ও তারিখ</div>
  </div>
</body>
</html>`;
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${service.id}-offline-form.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${service.name} অফলাইন ফরম`}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white rounded-xl max-w-3xl w-full border border-slate-200 shadow-xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 bg-[#006A4E] text-white no-print">
          <h3 className="font-semibold text-base">
            অফলাইন আবেদন ফরম — {service.name}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="px-3 py-1.5 rounded bg-white text-[#006A4E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-emerald-50"
            >
              <Download className="w-3.5 h-3.5" />
              ফরম ডাউনলোড
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded bg-[#F42A41] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#D41C32]"
            >
              <Printer className="w-3.5 h-3.5" />
              প্রিন্ট / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="ফরম বন্ধ করুন"
              className="p-1.5 rounded hover:bg-white/15 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div id="printable-document-area" className="p-6 sm:p-8 space-y-5 text-slate-900">
          <div className="text-center border-b-2 border-[#006A4E] pb-4 space-y-1.5">
            <div className="flex justify-center">
              <CivicLogo className="w-12 h-12" />
            </div>
            <h4 className="text-xl font-bold text-[#006A4E]">
              {institution.brandTitle}
            </h4>
            <p className="text-xs text-slate-600">{institution.address}</p>
            <div className="inline-block mt-2 px-4 py-1 border border-[#006A4E] text-sm font-bold text-[#006A4E]">
              {service.name} এর জন্য আবেদন ফরম ({service.code})
            </div>
          </div>

          <div className="text-sm space-y-1">
            <p>বরাবর,</p>
            <p className="font-semibold">প্রশাসক / মেয়র / চেয়ারম্যান</p>
            <p>{institution.brandTitle}</p>
            <p className="pt-2 font-semibold">
              বিষয়: {service.name} প্রদানের জন্য আবেদন।
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-2">
            {[
              '১। আবেদনকারীর পূর্ণ নাম (বাংলায়)',
              '২। পূর্ণ নাম (ইংরেজিতে)',
              '৩। পিতার / স্বামীর নাম',
              '৪। মাতার নাম',
              '৫। জাতীয় পরিচয়পত্র (NID) নম্বর',
              '৬। জন্ম তারিখ ও মোবাইল নম্বর',
            ].map((field) => (
              <div key={field} className="border-b border-dashed border-slate-300 pb-2">
                <span className="text-slate-700 font-medium">{field}:</span>
              </div>
            ))}
            <div className="sm:col-span-2 border-b border-dashed border-slate-300 pb-2">
              <span className="text-slate-700 font-medium">
                ৭। স্থায়ী ঠিকানা (গ্রাম/বাড়ি, ওয়ার্ড নং, ডাকঘর, উপজেলা, জেলা):
              </span>
            </div>
            <div className="sm:col-span-2 border-b border-dashed border-slate-300 pb-2">
              <span className="text-slate-700 font-medium">
                ৮। বর্তমান ঠিকানা ও হোল্ডিং নম্বর:
              </span>
            </div>
            <div className="sm:col-span-2 border-b border-dashed border-slate-300 pb-2">
              <span className="text-slate-700 font-medium">
                ৯। আবেদনের কারণ / বিস্তারিত বিবরণ:
              </span>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs space-y-2">
            <p className="font-semibold text-slate-900">
              সংযুক্ত করতে হবে এমন প্রয়োজনীয় কাগজপত্র:
            </p>
            <ul className="list-disc list-inside space-y-1 text-slate-700">
              {service.requiredDocs.map((doc) => (
                <li key={doc}>{doc}</li>
              ))}
            </ul>
            <p className="pt-1 text-slate-700">
              সরকারি ফি:{' '}
              <span className="font-semibold">
                {service.baseFee === 0
                  ? 'বিনামূল্যে'
                  : `${toBanglaDigits(service.baseFee)} টাকা`}
              </span>{' '}
              · নিষ্পত্তি সময়: প্রায় {toBanglaDigits(service.processingDays)} কর্মদিবস
            </p>
          </div>

          <div className="flex items-end justify-between pt-10 text-xs text-slate-600">
            <div className="border-t border-slate-400 pt-1.5 w-48 text-center">
              ওয়ার্ড কাউন্সিলর / সদস্যের সিল ও স্বাক্ষর
            </div>
            <div className="border-t border-slate-400 pt-1.5 w-44 text-center">
              আবেদনকারীর স্বাক্ষর ও তারিখ
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PrintableCertificateModalProps {
  institution: InstitutionInfo;
  application: DigitalApplication | null;
  onClose: () => void;
}

export const PrintableCertificateModal: React.FC<PrintableCertificateModalProps> = ({
  institution,
  application,
  onClose,
}) => {
  if (!application) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`ডিজিটাল সনদ - ${application.serviceName}`}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white rounded-xl max-w-3xl w-full border border-slate-200 shadow-xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 bg-[#006A4E] text-white no-print">
          <h3 className="font-semibold text-base">
            ডিজিটাল সনদপত্র — {application.serviceName}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded bg-[#F42A41] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#D41C32]"
            >
              <Printer className="w-3.5 h-3.5" />
              সনদ প্রিন্ট / PDF সংরক্ষণ
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="সনদ বন্ধ করুন"
              className="p-1.5 rounded hover:bg-white/15 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          id="printable-document-area"
          className="p-8 border-8 border-double border-[#006A4E] m-4 bg-white space-y-5 text-slate-900"
        >
          <div className="text-center border-b-2 border-[#006A4E] pb-4 space-y-1">
            <div className="flex justify-center">
              <CivicLogo className="w-14 h-14" />
            </div>
            <h4 className="text-2xl font-bold text-[#006A4E]">
              {institution.brandTitle}
            </h4>
            <p className="text-xs text-slate-600">{institution.address}</p>
            <div className="pt-2">
              <span className="inline-block px-5 py-1 bg-[#006A4E] text-white font-bold text-base rounded">
                {application.serviceName}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-between gap-2 text-xs font-mono text-slate-600">
            <span>সনদ / ট্রাকিং নং: {application.trackingId}</span>
            <span>ইস্যুর তারিখ: {application.updatedAt}</span>
          </div>

          <div className="text-sm leading-loose space-y-3 pt-2">
            <p>
              এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, <strong>{application.applicantName}</strong>, পিতা:{' '}
              <strong>{application.fatherName}</strong>, মাতা:{' '}
              <strong>{application.motherName}</strong>, জাতীয় পরিচয়পত্র নং:{' '}
              <span className="font-mono font-semibold">{application.nid}</span>, মোবাইল:{' '}
              <span className="font-mono">{application.mobile}</span>, ঠিকানা:{' '}
              <strong>{application.address}</strong> অত্র {institution.brandTitle} এলাকার
              একজন পরিচিত নাগরিক এবং দাপ্তরিক যাচাই-বাছাইয়ে প্রদত্ত তথ্য সঠিক পাওয়া গেছে।
            </p>
            <p>
              আবেদনকারীর আবেদনের প্রেক্ষিতে ({application.reason}) এই{' '}
              <strong>{application.serviceName}</strong> প্রদান করা হলো।
            </p>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs text-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              ডেলিভারি মাধ্যম: <strong>{getDeliveryModeLabel(application.deliveryMode)}</strong>
            </div>
            <div>
              পেমেন্ট রশিদ: <strong className="font-mono">{application.transactionId}</strong> (
              {toBanglaDigits(application.totalFee)} টাকা পরিশোধিত)
            </div>
          </div>

          <div className="flex items-end justify-between pt-10 text-xs">
            <div className="space-y-1 text-slate-500">
              <div className="w-20 h-20 border-2 border-[#006A4E] rounded flex items-center justify-center text-center font-mono text-[10px] text-[#006A4E] font-semibold p-1">
                যাচাইকৃত ডিজিটাল সিল
              </div>
              <p className="font-mono">REF: {application.trackingId}</p>
            </div>
            <div className="text-center space-y-1">
              <p className="font-semibold text-[#006A4E]">ডিজিটাল স্বাক্ষরিত</p>
              <div className="border-t border-slate-500 pt-1 px-6">
                <p className="font-bold text-slate-900">প্রশাসক / নির্বাহী কর্মকর্তা</p>
                <p className="text-slate-600">{institution.brandTitle}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
