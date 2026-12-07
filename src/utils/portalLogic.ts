import { SERVICES_CATALOG } from '../data/services';
import {
  ApplicationStatus,
  DeliveryMode,
  InstitutionInfo,
  ServiceItem,
} from '../types/portal';

const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => BANGLA_DIGITS[Number(digit)] ?? digit);
}

export function normalizeDigitsToEnglish(input: string): string {
  return input.replace(/[০-৯]/g, (ch) => {
    const idx = BANGLA_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

export function filterServices(
  query: string,
  category: 'সকল' | ServiceItem['category'] = 'সকল',
  catalog: ServiceItem[] = SERVICES_CATALOG
): ServiceItem[] {
  const q = query.trim().toLowerCase();
  return catalog.filter((service) => {
    const matchesCategory = category === 'সকল' || service.category === category;
    if (!matchesCategory) return false;
    if (!q) return true;
    return (
      service.name.toLowerCase().includes(q) ||
      service.description.toLowerCase().includes(q) ||
      service.code.toLowerCase().includes(q)
    );
  });
}

export function calculateFeeBreakdown(
  baseFee: number,
  deliveryMode: DeliveryMode
): { baseFee: number; deliveryFee: number; totalFee: number } {
  const safeBase = Math.max(0, Number.isFinite(baseFee) ? baseFee : 0);
  // Direct office pickup or postal dispatch adds 30 BDT postal/handling charge; 'both' also includes physical/postal delivery
  const deliveryFee =
    deliveryMode === 'online' ? 0 : 30;
  return {
    baseFee: safeBase,
    deliveryFee,
    totalFee: safeBase + deliveryFee,
  };
}

export function validateBangladeshMobile(raw: string): boolean {
  const normalized = normalizeDigitsToEnglish(raw).replace(/[\s-]/g, '');
  return /^01[3-9]\d{8}$/.test(normalized);
}

export function validateNidNumber(raw: string): boolean {
  const normalized = normalizeDigitsToEnglish(raw).replace(/[\s-]/g, '');
  return /^(\d{10}|\d{13}|\d{17})$/.test(normalized);
}

export function getDeliveryModeLabel(mode: DeliveryMode): string {
  switch (mode) {
    case 'online':
      return 'অনলাইন (ডিজিটাল কপি)';
    case 'physical_postal':
      return 'সরাসরি অফিস / ডাকঘর';
    case 'both':
      return 'অনলাইন + সরাসরি / ডাকঘর (উভয়ই)';
  }
}

export function getStatusLabel(status: ApplicationStatus): string {
  switch (status) {
    case 'submitted':
      return 'আবেদন গৃহীত';
    case 'verifying':
      return 'যাচাই-বাছাই চলছে';
    case 'approved':
      return 'অনুমোদিত ও সনদ প্রস্তুত';
    case 'dispatched':
      return 'ডাকঘরে প্রেরিত / বিতরণকৃত';
    case 'rejected':
      return 'প্রত্যাখ্যাত';
  }
}

export function buildStatusTimeline(
  status: ApplicationStatus,
  deliveryMode: DeliveryMode,
  createdAt: string,
  updatedAt: string
) {
  const isRejected = status === 'rejected';
  const stepOrder: Record<ApplicationStatus, number> = {
    submitted: 1,
    verifying: 2,
    approved: 3,
    dispatched: 4,
    rejected: 2,
  };
  const currentLevel = stepOrder[status];

  return [
    {
      step: 'submitted',
      label: 'আবেদন ও পেমেন্ট সম্পন্ন',
      timestamp: createdAt,
      completed: currentLevel >= 1,
    },
    {
      step: 'verifying',
      label: isRejected ? 'যাচাই শেষে বাতিল' : 'দাপ্তরিক তথ্য যাচাই-বাছাই',
      timestamp: currentLevel >= 2 ? updatedAt : 'অপেক্ষমাণ',
      completed: currentLevel >= 2,
    },
    {
      step: 'approved',
      label: 'প্রশাসনিক অনুমোদন ও সনদ স্বাক্ষর',
      timestamp: !isRejected && currentLevel >= 3 ? updatedAt : 'অপেক্ষমাণ',
      completed: !isRejected && currentLevel >= 3,
    },
    {
      step: 'dispatched',
      label:
        deliveryMode === 'online'
          ? 'অনলাইন ডাউনলোডের জন্য উন্মুক্ত'
          : 'সরাসরি / ডাকঘর ডেলিভারি সম্পন্ন',
      timestamp:
        !isRejected &&
        (currentLevel >= 4 || (deliveryMode === 'online' && currentLevel >= 3))
          ? updatedAt
          : 'অপেক্ষমাণ',
      completed:
        !isRejected &&
        (currentLevel >= 4 || (deliveryMode === 'online' && currentLevel >= 3)),
    },
  ];
}

export function mergeInstitutionInfo(
  current: InstitutionInfo,
  patch: Partial<InstitutionInfo>
): InstitutionInfo {
  const clean = (val: unknown, fallback: string, maxLen = 400) => {
    if (typeof val !== 'string') return fallback;
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed.slice(0, maxLen) : fallback;
  };
  return {
    brandTitle: clean(patch.brandTitle, current.brandTitle, 120),
    subtitle: clean(patch.subtitle, current.subtitle, 200),
    tagline: clean(patch.tagline, current.tagline, 180),
    heroImage: current.heroImage,
    address: clean(patch.address, current.address, 260),
    officeHours: clean(patch.officeHours, current.officeHours, 200),
    helpline: clean(patch.helpline, current.helpline, 80),
    email: clean(patch.email, current.email, 120),
    website: clean(patch.website, current.website, 120),
    established: clean(patch.established, current.established, 80),
    aboutParagraph: clean(patch.aboutParagraph, current.aboutParagraph, 1200),
  };
}

const ALLOWED_SERVICE_CATEGORIES: ServiceItem['category'][] = [
  'নাগরিক ও পরিচয়',
  'পারিবারিক ও উত্তরাধিকার',
  'আর্থিক ও পেশাগত',
  'ব্যবসা ও লাইসেন্স',
  'ভোটার ও বিশেষ প্রত্যয়ন',
];

export function sanitizeServicesCatalog(
  fallback: ServiceItem[],
  incoming: unknown
): ServiceItem[] {
  if (!Array.isArray(incoming) || incoming.length === 0) {
    return fallback;
  }
  const cleanStr = (v: unknown, def: string, maxLen = 300) => {
    if (typeof v !== 'string') return def;
    const t = v.trim();
    return t.length > 0 ? t.slice(0, maxLen) : def;
  };
  return incoming.slice(0, 100).map((raw, idx) => {
    const item = (raw && typeof raw === 'object' ? raw : {}) as Partial<ServiceItem>;
    const existing = fallback.find((f) => f.id === item.id) || fallback[idx];
    const parsedFee = Number(item.baseFee);
    const parsedDays = Number(item.processingDays);
    const category =
      item.category && ALLOWED_SERVICE_CATEGORIES.includes(item.category)
        ? item.category
        : existing?.category || 'নাগরিক ও পরিচয়';

    const docs = Array.isArray(item.requiredDocs)
      ? item.requiredDocs
          .filter((d): d is string => typeof d === 'string' && d.trim().length > 0)
          .map((d) => d.trim().slice(0, 120))
          .slice(0, 10)
      : existing?.requiredDocs || ['জাতীয় পরিচয়পত্রের কপি'];

    return {
      id: cleanStr(item.id, existing?.id || `srv-${idx + 1}`, 80),
      code: cleanStr(item.code, existing?.code || `SRV-${String(idx + 1).padStart(2, '0')}`, 20),
      name: cleanStr(item.name, existing?.name || 'সেবা', 140),
      category,
      baseFee:
        Number.isFinite(parsedFee) && parsedFee >= 0 && parsedFee <= 100000
          ? Math.round(parsedFee)
          : existing?.baseFee ?? 50,
      processingDays:
        Number.isFinite(parsedDays) && parsedDays >= 1 && parsedDays <= 180
          ? Math.round(parsedDays)
          : existing?.processingDays ?? 3,
      description: cleanStr(item.description, existing?.description || '', 400),
      requiredDocs: docs.length > 0 ? docs : ['জাতীয় পরিচয়পত্রের কপি'],
    };
  });
}

export function validateUsername(raw: string): boolean {
  const cleaned = raw.trim();
  return /^[a-zA-Z0-9._-]{3,32}$/.test(cleaned);
}


