import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  EMERGENCY_CONTACTS,
  INITIAL_OFFICIALS,
  INSTITUTION_INFO,
} from '../src/data/portalContent';
import { SERVICES_CATALOG } from '../src/data/services';
import {
  AuthUser,
  ComplaintSubmission,
  DigitalApplication,
  NoticeItem,
  SiteConfig,
  UserRole,
} from '../src/types/portal';
import { buildStatusTimeline, normalizeDigitsToEnglish } from '../src/utils/portalLogic';

export interface StoredUser {
  id: string;
  role: UserRole;
  username?: string;
  fullNameBn: string;
  fullNameEn?: string;
  fatherName?: string;
  motherName?: string;
  dateOfBirth?: string;
  gender?: string;
  nid?: string;
  mobile: string;
  email?: string;
  permanentAddress?: string;
  presentAddress?: string;
  designation?: string;
  passwordHash: string;
  createdAt: string;
}

export interface PortalDatabase {
  users: StoredUser[];
  applications: DigitalApplication[];
  complaints: ComplaintSubmission[];
  notices: NoticeItem[];
  officerClaimed: boolean;
  adminClaimed: boolean;
  siteConfig: SiteConfig;
}

export function getDefaultSiteConfig(): SiteConfig {
  return {
    institution: { ...INSTITUTION_INFO },
    officials: INITIAL_OFFICIALS.map((o) => ({ ...o })),
    emergencyContacts: EMERGENCY_CONTACTS.map((c) => ({ ...c })),
    services: SERVICES_CATALOG.map((s) => ({
      ...s,
      requiredDocs: [...s.requiredDocs],
    })),
  };
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'portal-db.json');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function toPublicUser(user: StoredUser): AuthUser {
  return {
    id: user.id,
    role: user.role,
    username: user.username,
    fullNameBn: user.fullNameBn,
    fullNameEn: user.fullNameEn,
    mobile: user.mobile,
    nid: user.nid,
    email: user.email,
    designation: user.designation,
    permanentAddress: user.permanentAddress,
    presentAddress: user.presentAddress,
  };
}

function createInitialSeed(): PortalDatabase {
  const demoCitizenId = 'cit-demo-001';
  const app1Created = '২০২৬-১২-০১ ১০:৩০';
  const app1Updated = '২০২৬-১২-০৩ ১৪:১৫';
  const app2Created = '২০২৬-১২-০৫ ০৯:৪৫';

  const seededApps: DigitalApplication[] = [
    {
      id: 'app-seed-1',
      trackingId: 'APP-2026-000123',
      serviceId: 'nagorikotto-sonod',
      serviceName: 'নাগরিকত্ব সনদ',
      applicantName: 'মোঃ রাশেদুল করিম',
      fatherName: 'মোঃ আব্দুল করিম',
      motherName: 'মোছাঃ আনোয়ারা বেগম',
      nid: '1992456789123',
      mobile: '01711000001',
      email: 'rashedul@example.com',
      address: 'বাসা-১২, রোড-০৩, ওয়ার্ড-০৪, সদর পৌরসভা',
      reason: 'সরকারি চাকরির আবেদন ও পাসপোর্ট নবায়নের জন্য নাগরিকত্ব সনদ প্রয়োজন।',
      attachmentNames: ['nid_copy.pdf', 'holding_tax_receipt.jpg'],
      deliveryMode: 'both',
      postalAddress: 'বাসা-১২, রোড-০৩, ওয়ার্ড-০৪, সদর পৌরসভা',
      paymentMethod: 'bkash',
      paymentStatus: 'paid',
      transactionId: 'TXN-BK-849201',
      baseFee: 50,
      deliveryFee: 30,
      totalFee: 80,
      status: 'approved',
      officerNote: 'ওয়ার্ড ও এনআইডি তথ্য যাচাই সম্পন্ন। অনলাইন কপি ডাউনলোডযোগ্য এবং ডাকঘর কপি প্রস্তুত।',
      citizenUserId: demoCitizenId,
      createdAt: app1Created,
      updatedAt: app1Updated,
      timeline: buildStatusTimeline('approved', 'both', app1Created, app1Updated),
    },
    {
      id: 'app-seed-2',
      trackingId: 'APP-2026-000124',
      serviceId: 'trade-license',
      serviceName: 'ট্রেড লাইসেন্স',
      applicantName: 'তানজিনা আক্তার',
      fatherName: 'মোঃ শফিকুল ইসলাম',
      motherName: 'নূরজাহান বেগম',
      nid: '1988123456789',
      mobile: '01811000002',
      address: 'দোকান-০৭, পৌর সুপার মার্কেট, ওয়ার্ড-০২',
      reason: 'নতুন বই ও স্টেশনারি ব্যবসার জন্য ট্রেড লাইসেন্স আবেদন।',
      attachmentNames: ['shop_agreement.pdf'],
      deliveryMode: 'online',
      paymentMethod: 'nagad',
      paymentStatus: 'paid',
      transactionId: 'TXN-NG-771204',
      baseFee: 300,
      deliveryFee: 0,
      totalFee: 300,
      status: 'verifying',
      officerNote: 'রাজস্ব শাখায় ভাড়া চুক্তিপত্র যাচাই চলছে।',
      createdAt: app2Created,
      updatedAt: app2Created,
      timeline: buildStatusTimeline('verifying', 'online', app2Created, app2Created),
    },
  ];

  const seededComplaints: ComplaintSubmission[] = [
    {
      id: 'cmp-seed-1',
      referenceId: 'CMP-2026-000041',
      type: 'অভিযোগ',
      name: 'মোঃ রাশেদুল করিম',
      mobile: '01711000001',
      subject: '০৪ নং ওয়ার্ডের প্রধান সড়কের ২টি সড়কবাতি অচল',
      details: 'গত তিন দিন যাবত ০৪ নং ওয়ার্ডের মসজিদ সংলগ্ন সড়কের দুটি এলইডি বাতি জ্বলছে না। দ্রুত মেরামতের অনুরোধ করছি।',
      status: 'পর্যালোচনাধীন',
      officerReply: 'প্রকৌশল শাখার ইলেকট্রিশিয়ান টিমকে অবহিত করা হয়েছে।',
      citizenUserId: demoCitizenId,
      createdAt: '২০২৬-১২-০৪ ১৬:১০',
      updatedAt: '২০২৬-১২-০৫ ১১:০০',
    },
  ];

  const seededNotices: NoticeItem[] = [
    {
      id: 'ntc-1',
      refNo: 'স্মারক নং: পউসি/প্রশা/২০২৬/১৪২',
      title: '২০২৬-২০২৭ অর্থবছরের হোল্ডিং ট্যাক্স ও ট্রেড লাইসেন্স নবায়ন সংক্রান্ত জরুরী বিজ্ঞপ্তি',
      category: 'ট্যাক্স ও রাজস্ব',
      publishedAt: '০৪ ডিসেম্বর ২০২৬',
      isUrgent: true,
      publishedBy: 'প্রধান রাজস্ব ও লাইসেন্স কর্মকর্তা',
      summary:
        'সকল বাড়িওয়ালা ও ব্যবসায়ীদের অবগতির জন্য জানানো যাচ্ছে যে, আগামী ৩১ ডিসেম্বর ২০২৬ তারিখের মধ্যে বকেয়া হোল্ডিং ট্যাক্স ও ট্রেড লাইসেন্স নবায়ন করলে ১০% সারচার্জ মওকুফ সুবিধা পাওয়া যাবে।',
      body: 'সংশ্লিষ্ট সকল নাগরিক ও ব্যবসায়ী মহলের সদয় অবগতির জন্য জানানো যাচ্ছে যে, পৌরসভা / ইউনিয়ন / সিটি কর্পোরেশন এলাকার হোল্ডিং ট্যাক্স ও ট্রেড লাইসেন্স নবায়ন কার্যক্রম ডিজিটাল পোর্টাল এবং সরাসরি রাজস্ব কাউন্টারে চলমান রয়েছে। নাগরিকগণ ঘরে বসে বিকাশ, নগদ, রকেট ও ব্যাংক কার্ডের মাধ্যমে ফি পরিশোধ করে অনলাইন ও ডাকঘর—উভয় মাধ্যমেই সনদ সংগ্রহ করতে পারবেন।',
    },
    {
      id: 'ntc-2',
      refNo: 'স্মারক নং: পউসি/সনদ/২০২৬/১৩৮',
      title: '৪৭টি নাগরিক ও প্রত্যয়ন সনদ সেবা এখন অনলাইন ও ডাকঘর সমন্বিত ডেলিভারিতে উন্মুক্ত',
      category: 'প্রশাসনিক',
      publishedAt: '২৯ নভেম্বর ২০২৬',
      isUrgent: true,
      publishedBy: 'প্রশাসক মহোদয়ের দপ্তর',
      summary:
        'নাগরিকত্ব, ওয়ারিশ, উত্তরাধিকার, ট্রেড লাইসেন্সসহ সকল ৪৭টি সনদ এখন ডিজিটালভাবে আবেদন করে অনলাইন, সরাসরি অথবা ডাকযোগে সংগ্রহ করা যাচ্ছে।',
      body: 'নাগরিক ভোগান্তি শূন্যের কোঠায় নামিয়ে আনতে অত্র কার্যালয়ের ৪৭টি সনদ ও প্রত্যয়ন সেবা সম্পূর্ণ ডিজিটাল করা হয়েছে। আবেদনকারী চাইলে কেবল অনলাইন কপি, সরাসরি/ডাকঘর কপি অথবা উভয়ই একসাথে নির্বাচন করতে পারবেন। আবেদন জমা দেওয়ার পর প্রাপ্ত ট্রাকিং নম্বর দিয়ে তাৎক্ষণিক অবস্থা যাচাই করা যাবে।',
    },
    {
      id: 'ntc-3',
      refNo: 'স্মারক নং: পউসি/প্রকৌ/২০২৬/১২৯',
      title: 'সকল ওয়ার্ডের সড়কবাতি রক্ষণাবেক্ষণ ও ড্রেন পরিষ্কারকরণ বিশেষ কর্মসূচি',
      category: 'উন্নয়ন ও টেন্ডার',
      publishedAt: '২০ নভেম্বর ২০২৬',
      publishedBy: 'নির্বাহী প্রকৌশলী',
      summary:
        '০১ থেকে ০৯ নং ওয়ার্ড পর্যন্ত ক্ষতিগ্রস্ত এলইডি সড়কবাতি প্রতিস্থাপন ও জলাবদ্ধতা নিরসনে ড্রেন সংস্কার কাজ শুরু হয়েছে।',
      body: 'এলাকাবাসীর চলাচল নিরাপদ ও পরিচ্ছন্ন রাখতে আগামী ১৫ দিনব্যাপী বিশেষ পরিচ্ছন্নতা ও সড়কবাতি মেরামত অভিযান পরিচালিত হবে। কোথাও সড়কবাতি নষ্ট বা ড্রেন বন্ধ থাকলে অনুগ্রহপূর্বক পোর্টালের অভিযোগ/পরামর্শ বিভাগে ওয়ার্ড নম্বরসহ অবহিত করুন।',
    },
    {
      id: 'ntc-4',
      refNo: 'স্মারক নং: পউসি/স্বাস্থ্য/২০২৬/১১৫',
      title: 'নতুন ভোটার তথ্য যাচাই ও জন্ম-মৃত্যু নিবন্ধন সচেতনতা সপ্তাহ',
      category: 'জনসচেতনতা',
      publishedAt: '১০ নভেম্বর ২০২৬',
      publishedBy: 'স্বাস্থ্য ও স্যানিটেশন কর্মকর্তা',
      summary:
        '১৮ বছর পূর্ণ হওয়া নাগরিকদের নতুন ভোটার প্রত্যয়ন এবং ৪৫ দিনের মধ্যে শিশুর জন্ম নিবন্ধন সম্পন্ন করার অনুরোধ করা হলো।',
      body: 'আইন অনুযায়ী নির্ধারিত সময়ের মধ্যে জন্ম ও মৃত্যু নিবন্ধন সম্পন্ন করা প্রতিটি নাগরিকের দায়িত্ব। নিবন্ধন সংক্রান্ত যেকোনো সহায়তার জন্য নিচতলাস্থ ডিজিটাল সেবা ডেস্ক অথবা অনলাইন ফরম সেকশন ব্যবহার করুন।',
    },
  ];

  const demoCitizen: StoredUser = {
    id: demoCitizenId,
    role: 'citizen',
    fullNameBn: 'মোঃ রাশেদুল করিম',
    fullNameEn: 'Md. Rashedul Karim',
    fatherName: 'মোঃ আব্দুল করিম',
    motherName: 'মোছাঃ আনোয়ারা বেগম',
    dateOfBirth: '1992-05-14',
    gender: 'পুরুষ',
    nid: '1992456789123',
    mobile: '01711000001',
    email: 'rashedul@example.com',
    permanentAddress: 'বাসা-১২, রোড-০৩, ওয়ার্ড-০৪, সদর পৌরসভা',
    presentAddress: 'বাসা-১২, রোড-০৩, ওয়ার্ড-০৪, সদর পৌরসভা',
    passwordHash: hashPassword('citizen123'),
    createdAt: '2026-11-15T10:00:00.000Z',
  };

  return {
    users: [demoCitizen],
    applications: seededApps,
    complaints: seededComplaints,
    notices: seededNotices,
    officerClaimed: false,
    adminClaimed: false,
    siteConfig: getDefaultSiteConfig(),
  };
}

export function loadDatabase(): PortalDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialSeed();
    saveDatabase(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as PortalDatabase;
    const defaults = getDefaultSiteConfig();
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      applications: Array.isArray(parsed.applications) ? parsed.applications : [],
      complaints: Array.isArray(parsed.complaints) ? parsed.complaints : [],
      notices: Array.isArray(parsed.notices) ? parsed.notices : [],
      officerClaimed: Boolean(parsed.officerClaimed),
      adminClaimed: Boolean(parsed.adminClaimed),
      siteConfig:
        parsed.siteConfig && parsed.siteConfig.institution
          ? {
              institution: {
                ...defaults.institution,
                ...parsed.siteConfig.institution,
              },
              officials: Array.isArray(parsed.siteConfig.officials)
                ? parsed.siteConfig.officials
                : defaults.officials,
              emergencyContacts: Array.isArray(parsed.siteConfig.emergencyContacts)
                ? parsed.siteConfig.emergencyContacts
                : defaults.emergencyContacts,
              services:
                Array.isArray(parsed.siteConfig.services) &&
                parsed.siteConfig.services.length > 0
                  ? parsed.siteConfig.services
                  : defaults.services,
            }
          : defaults,
    };
  } catch {
    const initial = createInitialSeed();
    saveDatabase(initial);
    return initial;
  }
}

export function saveDatabase(db: PortalDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = path.resolve(DATA_DIR, `portal-db.tmp.${process.pid}.json`);
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function normalizeIdentifier(val: string): string {
  return normalizeDigitsToEnglish(val).replace(/[\s-]/g, '').trim();
}

export function formatBengaliTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export function generateTrackingId(existingCount: number): string {
  const year = new Date().getFullYear();
  const seq = String(125 + existingCount).padStart(6, '0');
  return `APP-${year}-${seq}`;
}

export function generateComplaintRef(existingCount: number): string {
  const year = new Date().getFullYear();
  const seq = String(42 + existingCount).padStart(6, '0');
  return `CMP-${year}-${seq}`;
}

export function generateTransactionId(method: string): string {
  const prefixMap: Record<string, string> = {
    bkash: 'BK',
    nagad: 'NG',
    rocket: 'RK',
    card: 'CD',
  };
  const prefix = prefixMap[method] || 'TX';
  const rand = crypto.randomInt(100000, 999999);
  return `TXN-${prefix}-${rand}`;
}
