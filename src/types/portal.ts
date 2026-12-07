export type PortalSection =
  | 'home'
  | 'notices'
  | 'officials'
  | 'offline-forms'
  | 'digital-services'
  | 'tracking'
  | 'complaints'
  | 'emergency'
  | 'auth';

export type DeliveryMode = 'online' | 'physical_postal' | 'both';

export type PaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'card';

export type ApplicationStatus =
  | 'submitted'
  | 'verifying'
  | 'approved'
  | 'dispatched'
  | 'rejected';

export type UserRole = 'citizen' | 'officer' | 'admin';

export interface ServiceItem {
  id: string;
  code: string;
  name: string;
  category:
    | 'নাগরিক ও পরিচয়'
    | 'পারিবারিক ও উত্তরাধিকার'
    | 'আর্থিক ও পেশাগত'
    | 'ব্যবসা ও লাইসেন্স'
    | 'ভোটার ও বিশেষ প্রত্যয়ন';
  baseFee: number;
  processingDays: number;
  description: string;
  requiredDocs: string[];
}

export interface NoticeItem {
  id: string;
  refNo: string;
  title: string;
  category: 'প্রশাসনিক' | 'ট্যাক্স ও রাজস্ব' | 'উন্নয়ন ও টেন্ডার' | 'জনসচেতনতা';
  publishedAt: string;
  summary: string;
  body: string;
  isUrgent?: boolean;
  publishedBy: string;
}

export interface OfficerProfile {
  id: string;
  name: string;
  designation: string;
  department: string;
  isAdministrator?: boolean;
  photoUrl?: string;
  phone: string;
  email: string;
  roomNo: string;
  officeHours: string;
  message?: string;
}

export interface EmergencyContact {
  id: string;
  title: string;
  number: string;
  availability: string;
  category: 'জরুরী' | 'পৌর সেবা' | 'স্বাস্থ্য ও নিরাপত্তা';
  note: string;
}

export interface DigitalApplication {
  id: string;
  trackingId: string;
  serviceId: string;
  serviceName: string;
  applicantName: string;
  fatherName: string;
  motherName: string;
  nid: string;
  mobile: string;
  email?: string;
  address: string;
  reason: string;
  attachmentNames: string[];
  deliveryMode: DeliveryMode;
  postalAddress?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: 'paid';
  transactionId: string;
  baseFee: number;
  deliveryFee: number;
  totalFee: number;
  status: ApplicationStatus;
  officerNote?: string;
  citizenUserId?: string;
  createdAt: string;
  updatedAt: string;
  timeline: Array<{
    step: string;
    label: string;
    timestamp: string;
    completed: boolean;
  }>;
}

export interface ComplaintSubmission {
  id: string;
  referenceId: string;
  type: 'অভিযোগ' | 'পরামর্শ';
  name: string;
  mobile: string;
  subject: string;
  details: string;
  attachmentName?: string;
  status: 'গৃহীত' | 'পর্যালোচনাধীন' | 'সমাধানকৃত';
  officerReply?: string;
  citizenUserId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthUser {
  id: string;
  role: UserRole;
  username?: string;
  fullNameBn: string;
  fullNameEn?: string;
  mobile: string;
  nid?: string;
  email?: string;
  designation?: string;
  permanentAddress?: string;
  presentAddress?: string;
}

export interface InstitutionInfo {
  brandTitle: string;
  subtitle: string;
  tagline: string;
  heroImage: string;
  address: string;
  officeHours: string;
  helpline: string;
  email: string;
  website: string;
  established: string;
  aboutParagraph: string;
}

export interface SiteConfig {
  institution: InstitutionInfo;
  officials: OfficerProfile[];
  emergencyContacts: EmergencyContact[];
  services: ServiceItem[];
}

