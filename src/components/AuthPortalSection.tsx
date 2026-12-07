import React, { useEffect, useState } from 'react';
import {
  BellPlus,
  CheckCircle2,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  ApplicationStatus,
  AuthUser,
  ComplaintSubmission,
  DigitalApplication,
  NoticeItem,
  SiteConfig,
  UserRole,
} from '../types/portal';
import {
  getDeliveryModeLabel,
  getStatusLabel,
  toBanglaDigits,
} from '../utils/portalLogic';
import { AdminSiteEditorPanel } from './AdminSiteEditorPanel';

interface AuthPortalSectionProps {
  currentUser: AuthUser | null;
  authToken: string | null;
  siteConfig: SiteConfig;
  notices: NoticeItem[];
  onAuthSuccess: (user: AuthUser, token: string) => void;
  onLogout: () => void;
  onTrackApplication: (trackingId: string, mobile: string) => void;
  onDownloadCertificate: (app: DigitalApplication) => void;
  onNoticesUpdated: (notices: NoticeItem[]) => void;
  onSiteConfigUpdated: (config: SiteConfig) => void;
}

type StaffTab =
  | 'apps'
  | 'complaints'
  | 'notices'
  | 'site-edit'
  | 'services-edit'
  | 'users-creds';

export const AuthPortalSection: React.FC<AuthPortalSectionProps> = ({
  currentUser,
  authToken,
  siteConfig,
  notices,
  onAuthSuccess,
  onLogout,
  onTrackApplication,
  onDownloadCertificate,
  onNoticesUpdated,
  onSiteConfigUpdated,
}) => {
  // Login state
  const [loginRole, setLoginRole] = useState<UserRole>('citizen');
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  // First-run Officer setup status
  const [needsOfficerSetup, setNeedsOfficerSetup] = useState(false);
  const [claimMode, setClaimMode] = useState(false);
  const [claimName, setClaimName] = useState('');
  const [claimDesignation, setClaimDesignation] = useState('প্রশাসক / নির্বাহী কর্মকর্তা');
  const [claimMobile, setClaimMobile] = useState('');
  const [claimNid, setClaimNid] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [claimError, setClaimError] = useState('');

  // First-run Admin setup status
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [adminClaimMode, setAdminClaimMode] = useState(false);
  const [adminClaimUsername, setAdminClaimUsername] = useState('');
  const [adminClaimName, setAdminClaimName] = useState('সুপার অ্যাডমিন');
  const [adminClaimMobile, setAdminClaimMobile] = useState('');
  const [adminClaimPassword, setAdminClaimPassword] = useState('');
  const [adminClaimError, setAdminClaimError] = useState('');

  // Registration state
  const [fullNameBn, setFullNameBn] = useState('');
  const [fullNameEn, setFullNameEn] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [nid, setNid] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [presentAddress, setPresentAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profilePhotoName, setProfilePhotoName] = useState('');
  const [regError, setRegError] = useState('');
  const [registering, setRegistering] = useState(false);

  // Dashboard state
  const [myApps, setMyApps] = useState<DigitalApplication[]>([]);
  const [myComplaints, setMyComplaints] = useState<ComplaintSubmission[]>([]);
  const [staffTab, setStaffTab] = useState<StaffTab>('apps');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [dashMsg, setDashMsg] = useState('');

  // New notice form (Officer / Admin)
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeCategory, setNoticeCategory] =
    useState<NoticeItem['category']>('প্রশাসনিক');
  const [noticeSummary, setNoticeSummary] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticeUrgent, setNoticeUrgent] = useState(false);

  useEffect(() => {
    fetch('/api/auth/officer-setup-status')
      .then((r) => r.json())
      .then((data) => {
        setNeedsOfficerSetup(Boolean(data.needsInitialSetup));
      })
      .catch(() => {});

    fetch('/api/auth/admin-setup-status')
      .then((r) => r.json())
      .then((data) => {
        setNeedsAdminSetup(Boolean(data.needsInitialSetup));
      })
      .catch(() => {});
  }, [currentUser]);

  const loadDashboardData = async (user: AuthUser, token: string) => {
    try {
      const endpoint =
        user.role === 'officer' || user.role === 'admin'
          ? '/api/officer/overview'
          : '/api/citizen/my-items';
      const res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setMyApps(Array.isArray(data.applications) ? data.applications : []);
      setMyComplaints(Array.isArray(data.complaints) ? data.complaints : []);
      if (Array.isArray(data.notices)) {
        onNoticesUpdated(data.notices);
      }
      if (data.siteConfig?.institution) {
        onSiteConfigUpdated(data.siteConfig);
      }
    } catch {
      // ignore transient
    }
  };

  useEffect(() => {
    if (currentUser && authToken) {
      loadDashboardData(currentUser, authToken);
    }
  }, [currentUser, authToken]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginIdentifier.trim() || !loginPassword) {
      setLoginError('মোবাইল নম্বর / এনআইডি এবং পাসওয়ার্ড দিন।');
      return;
    }

    setLoggingIn(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: loginRole,
          identifier: loginIdentifier,
          password: loginPassword,
          rememberMe,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'লগইন ব্যর্থ হয়েছে।');
        return;
      }
      onAuthSuccess(data.user, data.token);
    } catch {
      setLoginError('সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleOfficerClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimError('');
    try {
      const res = await fetch('/api/auth/officer-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullNameBn: claimName,
          designation: claimDesignation,
          mobile: claimMobile,
          nid: claimNid,
          password: claimPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setClaimError(data.error || 'কর্মকর্তা সেটআপ ব্যর্থ হয়েছে।');
        return;
      }
      setNeedsOfficerSetup(false);
      setClaimMode(false);
      onAuthSuccess(data.user, data.token);
    } catch {
      setClaimError('সার্ভারের সাথে সংযোগ করা যায়নি।');
    }
  };

  const handleAdminClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminClaimError('');
    try {
      const res = await fetch('/api/auth/admin-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: adminClaimUsername,
          fullNameBn: adminClaimName,
          mobile: adminClaimMobile,
          password: adminClaimPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminClaimError(data.error || 'অ্যাডমিন সেটআপ ব্যর্থ হয়েছে।');
        return;
      }
      setNeedsAdminSetup(false);
      setAdminClaimMode(false);
      onAuthSuccess(data.user, data.token);
    } catch {
      setAdminClaimError('সার্ভারের সাথে সংযোগ করা যায়নি।');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setRegistering(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullNameBn,
          fullNameEn,
          fatherName,
          motherName,
          dateOfBirth,
          gender,
          nid,
          mobile,
          email,
          permanentAddress,
          presentAddress,
          password,
          confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRegError(data.error || 'রেজিস্ট্রেশন সম্পন্ন করা যায়নি।');
        return;
      }
      onAuthSuccess(data.user, data.token);
    } catch {
      setRegError('সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setRegistering(false);
    }
  };

  const handleUpdateAppStatus = async (
    appId: string,
    status: ApplicationStatus
  ) => {
    if (!authToken) return;
    setDashMsg('');
    const res = await fetch(`/api/officer/applications/${appId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        status,
        officerNote: noteDrafts[appId] || undefined,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setMyApps((prev) =>
        prev.map((a) => (a.id === appId ? data.application : a))
      );
      setDashMsg(`আবেদন (${data.application.trackingId}) হালনাগাদ হয়েছে।`);
    }
  };

  const handleUpdateComplaint = async (
    cmpId: string,
    status: ComplaintSubmission['status']
  ) => {
    if (!authToken) return;
    setDashMsg('');
    const res = await fetch(`/api/officer/complaints/${cmpId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        status,
        officerReply: replyDrafts[cmpId] || undefined,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setMyComplaints((prev) =>
        prev.map((c) => (c.id === cmpId ? data.complaint : c))
      );
      setDashMsg(`অভিযোগ/পরামর্শ (${data.complaint.referenceId}) হালনাগাদ হয়েছে।`);
    }
  };

  const handlePublishNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setDashMsg('');
    const res = await fetch('/api/officer/notices', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        title: noticeTitle,
        category: noticeCategory,
        summary: noticeSummary,
        body: noticeBody,
        isUrgent: noticeUrgent,
      }),
    });
    if (res.ok) {
      setNoticeTitle('');
      setNoticeSummary('');
      setNoticeBody('');
      setNoticeUrgent(false);
      setDashMsg('নতুন সরকারি নোটিশ প্রকাশিত হয়েছে।');
      if (currentUser) loadDashboardData(currentUser, authToken);
    }
  };

  const handleDeleteNotice = async (noticeId: string) => {
    if (!authToken) return;
    setDashMsg('');
    const res = await fetch(`/api/admin/notices/${noticeId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.notices)) onNoticesUpdated(data.notices);
      setDashMsg('নোটিশ মুছে ফেলা হয়েছে।');
    }
  };

  const handleDeleteApp = async (appId: string) => {
    if (!authToken) return;
    setDashMsg('');
    const res = await fetch(`/api/admin/applications/${appId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      setMyApps((prev) => prev.filter((a) => a.id !== appId));
      setDashMsg('আবেদনটি মুছে ফেলা হয়েছে।');
    }
  };

  const handleDeleteComplaint = async (cmpId: string) => {
    if (!authToken) return;
    setDashMsg('');
    const res = await fetch(`/api/admin/complaints/${cmpId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      setMyComplaints((prev) => prev.filter((c) => c.id !== cmpId));
      setDashMsg('অভিযোগ/পরামর্শ মুছে ফেলা হয়েছে।');
    }
  };

  // Authenticated Dashboard View
  if (currentUser) {
    const isAdmin = currentUser.role === 'admin';
    const isOfficer = currentUser.role === 'officer';
    const isStaff = isAdmin || isOfficer;

    const staffTabs: Array<{ id: StaffTab; label: string }> = [
      { id: 'apps', label: 'আবেদন যাচাই ও অনুমোদন' },
      { id: 'complaints', label: 'অভিযোগ ও পরামর্শ' },
      { id: 'notices', label: 'নোটিশ ব্যবস্থাপনা' },
      { id: 'site-edit', label: 'ওয়েবসাইট তথ্য এডিট' },
      ...(isAdmin ? [{ id: 'services-edit' as const, label: 'সেবা ও ফি এডিট' }] : []),
      {
        id: 'users-creds',
        label: isAdmin ? 'অ্যাডমিন ও ব্যবহারকারী' : 'লগইন নম্বর ও পাসওয়ার্ড',
      },
    ];

    return (
      <div className="space-y-8">
        {/* Profile Header */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`w-12 h-12 rounded-xl text-white flex items-center justify-center shrink-0 ${
                isAdmin ? 'bg-[#F42A41]' : 'bg-[#006A4E]'
              }`}
            >
              {isAdmin ? (
                <ShieldAlert className="w-6 h-6" />
              ) : isOfficer ? (
                <ShieldCheck className="w-6 h-6" />
              ) : (
                <UserCheck className="w-6 h-6" />
              )}
            </div>
            <div>
              <p
                className={`text-xs font-semibold ${
                  isAdmin ? 'text-[#F42A41]' : 'text-[#006A4E]'
                }`}
              >
                {isAdmin
                  ? 'সুপার অ্যাডমিন (ওয়েবসাইটের সকল অ্যাক্সেস)'
                  : isOfficer
                  ? currentUser.designation || 'প্রশাসনিক কর্মকর্তা'
                  : 'নিবন্ধিত নাগরিক অ্যাকাউন্ট'}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                {currentUser.fullNameBn}
              </h1>
              <p className="text-xs font-mono text-slate-600">
                {currentUser.username ? `ইউজারনেম: ${currentUser.username} · ` : ''}
                মোবাইল: {currentUser.mobile}
                {currentUser.nid ? ` · NID: ${currentUser.nid}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="px-4 py-2 rounded-lg border border-slate-300 hover:border-[#F42A41] hover:text-[#F42A41] text-sm font-semibold inline-flex items-center gap-2 w-fit cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            লগআউট
          </button>
        </div>

        {dashMsg && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 text-sm text-[#006A4E] font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {dashMsg}
          </div>
        )}

        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">মোট ডিজিটাল আবেদন</p>
            <p className="text-2xl font-mono font-bold text-slate-900 mt-1">
              {toBanglaDigits(myApps.length)}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">চলমান / যাচাইাধীন</p>
            <p className="text-2xl font-mono font-bold text-amber-700 mt-1">
              {toBanglaDigits(
                myApps.filter(
                  (a) => a.status === 'submitted' || a.status === 'verifying'
                ).length
              )}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">অনুমোদিত / প্রেরিত</p>
            <p className="text-2xl font-mono font-bold text-[#006A4E] mt-1">
              {toBanglaDigits(
                myApps.filter(
                  (a) => a.status === 'approved' || a.status === 'dispatched'
                ).length
              )}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">অভিযোগ ও পরামর্শ</p>
            <p className="text-2xl font-mono font-bold text-[#F42A41] mt-1">
              {toBanglaDigits(myComplaints.length)}
            </p>
          </div>
        </div>

        {/* Officer & Admin Management Tabs */}
        {isStaff && (
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-lg w-fit">
            {staffTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setStaffTab(t.id)}
                className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  staffTab === t.id
                    ? 'bg-[#006A4E] text-white'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* Applications List (Citizen view OR Officer/Admin apps tab) */}
        {(!isStaff || staffTab === 'apps') && (
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              {isStaff ? 'সকল নাগরিক ডিজিটাল আবেদন' : 'আপনার ডিজিটাল আবেদনসমূহ'}
            </h2>

            {myApps.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                এখনো কোনো ডিজিটাল আবেদন পাওয়া যায়নি।
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {myApps.map((app) => (
                  <div key={app.id} className="py-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono text-slate-500">
                          {app.trackingId} · পেমেন্ট: {app.transactionId} (
                          {toBanglaDigits(app.totalFee)} ৳)
                        </p>
                        <h3 className="font-bold text-base text-slate-900">
                          {app.serviceName} — {app.applicantName}
                        </h3>
                        <p className="text-xs text-slate-600">
                          মোবাইল: {app.mobile} · ডেলিভারি:{' '}
                          {getDeliveryModeLabel(app.deliveryMode)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold px-2.5 py-1 rounded bg-emerald-50 text-[#006A4E]">
                          {getStatusLabel(app.status)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onTrackApplication(app.trackingId, app.mobile)
                          }
                          className="text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
                        >
                          ট্রাক দেখুন
                        </button>
                        {(app.status === 'approved' ||
                          app.status === 'dispatched') &&
                          (app.deliveryMode === 'online' ||
                            app.deliveryMode === 'both') && (
                            <button
                              type="button"
                              onClick={() => onDownloadCertificate(app)}
                              className="text-xs font-semibold text-[#F42A41] hover:underline cursor-pointer"
                            >
                              সনদ ডাউনলোড
                            </button>
                          )}
                      </div>
                    </div>

                    {isStaff && (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-col sm:flex-row gap-2 sm:items-center justify-between">
                        <input
                          type="text"
                          value={noteDrafts[app.id] ?? app.officerNote ?? ''}
                          onChange={(e) =>
                            setNoteDrafts((p) => ({
                              ...p,
                              [app.id]: e.target.value,
                            }))
                          }
                          placeholder="কর্মকর্তার মন্তব্য লিখুন..."
                          className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { st: 'verifying', label: 'যাচাই চলছে' },
                              { st: 'approved', label: 'অনুমোদন' },
                              { st: 'dispatched', label: 'ডাকঘরে প্রেরণ' },
                              { st: 'rejected', label: 'বাতিল' },
                            ] as const
                          ).map((btn) => (
                            <button
                              key={btn.st}
                              type="button"
                              onClick={() => handleUpdateAppStatus(app.id, btn.st)}
                              className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                                btn.st === 'rejected'
                                  ? 'bg-rose-100 text-[#D41C32] hover:bg-rose-200'
                                  : 'bg-[#006A4E] text-white hover:bg-[#00523C]'
                              }`}
                            >
                              {btn.label}
                            </button>
                          ))}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDeleteApp(app.id)}
                              className="px-2.5 py-1 rounded bg-slate-200 text-slate-800 hover:bg-rose-600 hover:text-white text-xs font-semibold cursor-pointer"
                            >
                              মুছুন
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Complaints Management */}
        {(!isStaff || staffTab === 'complaints') && (
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              {isStaff ? 'নাগরিক অভিযোগ ও পরামর্শ সমূহ' : 'আপনার অভিযোগ ও পরামর্শ'}
            </h2>
            {myComplaints.length === 0 ? (
              <p className="text-sm text-slate-500">কোনো অভিযোগ/পরামর্শ নেই।</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {myComplaints.map((cmp) => (
                  <div key={cmp.id} className="py-3.5 space-y-2">
                    <div className="flex justify-between items-center text-xs text-slate-500">
                      <span className="font-mono">
                        {cmp.referenceId} · {cmp.type} · {cmp.name} ({cmp.mobile})
                      </span>
                      <span className="font-bold text-[#006A4E]">{cmp.status}</span>
                    </div>
                    <p className="font-semibold text-sm text-slate-900">
                      {cmp.subject}
                    </p>
                    <p className="text-xs text-slate-600">{cmp.details}</p>

                    {isStaff && (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={replyDrafts[cmp.id] ?? cmp.officerReply ?? ''}
                          onChange={(e) =>
                            setReplyDrafts((p) => ({
                              ...p,
                              [cmp.id]: e.target.value,
                            }))
                          }
                          placeholder="প্রশাসনিক উত্তর লিখুন..."
                          className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                        />
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateComplaint(cmp.id, 'পর্যালোচনাধীন')
                            }
                            className="px-2.5 py-1 rounded bg-amber-100 text-amber-900 text-xs font-semibold cursor-pointer"
                          >
                            পর্যালোচনাধীন
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateComplaint(cmp.id, 'সমাধানকৃত')
                            }
                            className="px-2.5 py-1 rounded bg-[#006A4E] text-white text-xs font-semibold cursor-pointer"
                          >
                            সমাধানকৃত
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComplaint(cmp.id)}
                              className="px-2.5 py-1 rounded bg-rose-100 text-[#D41C32] text-xs font-semibold cursor-pointer"
                            >
                              মুছুন
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Officer & Admin Publish / Manage Notices */}
        {isStaff && staffTab === 'notices' && (
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                <BellPlus className="w-5 h-5 text-[#006A4E]" />
                নতুন সরকারি নোটিশ প্রকাশ করুন
              </h2>
              <form onSubmit={handlePublishNotice} className="space-y-4 max-w-2xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    value={noticeTitle}
                    onChange={(e) => setNoticeTitle(e.target.value)}
                    placeholder="নোটিশের শিরোনাম *"
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <select
                    value={noticeCategory}
                    onChange={(e) =>
                      setNoticeCategory(e.target.value as NoticeItem['category'])
                    }
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="প্রশাসনিক">প্রশাসনিক</option>
                    <option value="ট্যাক্স ও রাজস্ব">ট্যাক্স ও রাজস্ব</option>
                    <option value="উন্নয়ন ও টেন্ডার">উন্নয়ন ও টেন্ডার</option>
                    <option value="জনসচেতনতা">জনসচেতনতা</option>
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={noticeSummary}
                  onChange={(e) => setNoticeSummary(e.target.value)}
                  placeholder="সংক্ষিপ্ত সারসংক্ষেপ *"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <textarea
                  rows={4}
                  required
                  value={noticeBody}
                  onChange={(e) => setNoticeBody(e.target.value)}
                  placeholder="নোটিশের পূর্ণ বিবরণ লিখুন... *"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={noticeUrgent}
                    onChange={(e) => setNoticeUrgent(e.target.checked)}
                    className="accent-[#F42A41]"
                  />
                  জরুরী বিজ্ঞপ্তি হিসেবে চিহ্নিত করুন
                </label>
                <div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white text-sm font-semibold cursor-pointer"
                  >
                    নোটিশ প্রকাশ করুন
                  </button>
                </div>
              </form>
            </section>

            {isAdmin && (
              <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                <h3 className="text-base font-bold text-slate-900">
                  প্রকাশিত নোটিশসমূহ পরিচালনা ({toBanglaDigits(notices.length)}টি)
                </h3>
                <div className="divide-y divide-slate-100">
                  {notices.map((n) => (
                    <div
                      key={n.id}
                      className="py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-sm text-slate-900">
                          {n.title}
                        </p>
                        <p className="text-slate-500">
                          {n.category} · {n.publishedAt} · {n.refNo}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteNotice(n.id)}
                        className="px-2.5 py-1.5 rounded bg-rose-50 text-[#D41C32] hover:bg-rose-100 font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        মুছুন
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Website Edit, Services Edit, and Credentials / User Management */}
        {isStaff &&
          authToken &&
          (staffTab === 'site-edit' ||
            staffTab === 'services-edit' ||
            staffTab === 'users-creds') && (
            <AdminSiteEditorPanel
              currentUser={currentUser}
              authToken={authToken}
              siteConfig={siteConfig}
              activeSubPanel={staffTab}
              onSiteConfigUpdated={onSiteConfigUpdated}
              onAuthSuccess={onAuthSuccess}
            />
          )}
      </div>
    );
  }

  // Two-Column Login & Citizen Registration Portal matching Screenshot 1
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Card: Login (Citizen / Officer / Admin) */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-[#006A4E]">লগইন করুন</h1>
          <p className="text-sm text-slate-600">
            নাগরিক, কর্মকর্তা অথবা অ্যাডমিন হিসেবে প্রবেশ করুন
          </p>
        </div>

        {/* Role Selector */}
        <div className="space-y-2">
          <p className="text-sm font-medium text-slate-800">আপনি কে?</p>
          <div className="flex flex-wrap items-center gap-5">
            <label className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
              <input
                type="radio"
                name="loginRole"
                checked={loginRole === 'citizen'}
                onChange={() => {
                  setLoginRole('citizen');
                  setClaimMode(false);
                  setAdminClaimMode(false);
                  setLoginError('');
                }}
                className="accent-[#006A4E]"
              />
              নাগরিক
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
              <input
                type="radio"
                name="loginRole"
                checked={loginRole === 'officer'}
                onChange={() => {
                  setLoginRole('officer');
                  setAdminClaimMode(false);
                  setLoginError('');
                }}
                className="accent-[#006A4E]"
              />
              কর্মকর্তা
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-[#F42A41] cursor-pointer">
              <input
                type="radio"
                name="loginRole"
                checked={loginRole === 'admin'}
                onChange={() => {
                  setLoginRole('admin');
                  setClaimMode(false);
                  setLoginError('');
                }}
                className="accent-[#F42A41]"
              />
              অ্যাডমিন
            </label>
          </div>
        </div>

        {loginRole === 'officer' && needsOfficerSetup && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs space-y-2">
            <p className="font-semibold text-amber-900">
              প্রথমবার কর্মকর্তা অ্যাকাউন্ট সেটআপ বাকি রয়েছে।
            </p>
            <button
              type="button"
              onClick={() => setClaimMode((v) => !v)}
              className="font-bold text-[#006A4E] hover:underline cursor-pointer"
            >
              {claimMode
                ? 'সাধারণ লগইনে ফিরে যান'
                : 'নতুন প্রশাসনিক কর্মকর্তা পাসওয়ার্ড সেটআপ করুন →'}
            </button>
          </div>
        )}

        {loginRole === 'admin' && needsAdminSetup && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 text-xs space-y-2">
            <p className="font-semibold text-rose-900">
              প্রথমবার অ্যাডমিন অ্যাকাউন্ট সেটআপ বাকি রয়েছে।
            </p>
            <button
              type="button"
              onClick={() => setAdminClaimMode((v) => !v)}
              className="font-bold text-[#F42A41] hover:underline cursor-pointer"
            >
              {adminClaimMode
                ? 'সাধারণ অ্যাডমিন লগইনে ফিরে যান'
                : 'নতুন অ্যাডমিন ইউজারনেম ও পাসওয়ার্ড সেটআপ করুন →'}
            </button>
          </div>
        )}

        {loginRole === 'admin' && adminClaimMode && needsAdminSetup ? (
          <form onSubmit={handleAdminClaim} className="space-y-3.5">
            <div className="space-y-1">
              <label
                htmlFor="admin-claim-username"
                className="block text-xs font-medium text-slate-700"
              >
                অ্যাডমিন ইউজারনেম *
              </label>
              <input
                id="admin-claim-username"
                type="text"
                required
                value={adminClaimUsername}
                onChange={(e) => setAdminClaimUsername(e.target.value)}
                placeholder="যেমন: admin"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="admin-claim-name"
                className="block text-xs font-medium text-slate-700"
              >
                অ্যাডমিনের নাম *
              </label>
              <input
                id="admin-claim-name"
                type="text"
                required
                value={adminClaimName}
                onChange={(e) => setAdminClaimName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="admin-claim-mobile"
                className="block text-xs font-medium text-slate-700"
              >
                মোবাইল নম্বর (ঐচ্ছিক)
              </label>
              <input
                id="admin-claim-mobile"
                type="tel"
                value={adminClaimMobile}
                onChange={(e) => setAdminClaimMobile(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="admin-claim-pass"
                className="block text-xs font-medium text-slate-700"
              >
                নতুন অ্যাডমিন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *
              </label>
              <input
                id="admin-claim-pass"
                type="password"
                required
                value={adminClaimPassword}
                onChange={(e) => setAdminClaimPassword(e.target.value)}
                placeholder="কমপক্ষে ৬ অক্ষর"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            {adminClaimError && (
              <p className="text-xs text-[#D41C32]">{adminClaimError}</p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-[#F42A41] hover:bg-[#D41C32] text-white font-bold text-sm cursor-pointer"
            >
              অ্যাডমিন অ্যাকাউন্ট সক্রিয় করুন
            </button>
          </form>
        ) : loginRole === 'officer' && claimMode && needsOfficerSetup ? (
          <form onSubmit={handleOfficerClaim} className="space-y-3.5">
            <div className="space-y-1">
              <label
                htmlFor="claim-name"
                className="block text-xs font-medium text-slate-700"
              >
                কর্মকর্তার পূর্ণ নাম *
              </label>
              <input
                id="claim-name"
                type="text"
                required
                value={claimName}
                onChange={(e) => setClaimName(e.target.value)}
                placeholder="যেমন: মোঃ মাহবুবুর রহমান"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="claim-desig"
                className="block text-xs font-medium text-slate-700"
              >
                পদবি
              </label>
              <input
                id="claim-desig"
                type="text"
                value={claimDesignation}
                onChange={(e) => setClaimDesignation(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="claim-mobile"
                className="block text-xs font-medium text-slate-700"
              >
                মোবাইল নম্বর *
              </label>
              <input
                id="claim-mobile"
                type="tel"
                required
                value={claimMobile}
                onChange={(e) => setClaimMobile(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="claim-nid"
                className="block text-xs font-medium text-slate-700"
              >
                এনআইডি নম্বর (ঐচ্ছিক)
              </label>
              <input
                id="claim-nid"
                type="text"
                value={claimNid}
                onChange={(e) => setClaimNid(e.target.value)}
                placeholder="১০ বা ১৭ ডিজিট"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="claim-pass"
                className="block text-xs font-medium text-slate-700"
              >
                নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *
              </label>
              <input
                id="claim-pass"
                type="password"
                required
                value={claimPassword}
                onChange={(e) => setClaimPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            {claimError && (
              <p className="text-xs text-[#D41C32]">{claimError}</p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white font-bold text-sm cursor-pointer"
            >
              কর্মকর্তা অ্যাকাউন্ট সক্রিয় করুন
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="login-id"
                className="block text-sm font-medium text-slate-800"
              >
                {loginRole === 'admin'
                  ? 'অ্যাডমিন ইউজারনেম / মোবাইল নম্বর'
                  : 'মোবাইল নম্বর / এনআইডি'}
              </label>
              <input
                id="login-id"
                type="text"
                required
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                placeholder={
                  loginRole === 'admin'
                    ? 'ইউজারনেম অথবা মোবাইল নম্বর'
                    : '01XXXXXXXXX অথবা NID নম্বর'
                }
                className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-800"
              >
                পাসওয়ার্ড
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="আপনার পাসওয়ার্ড লিখুন"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="accent-[#006A4E]"
              />
              আমাকে মনে রাখুন
            </label>

            {loginError && (
              <div
                role="alert"
                className="bg-rose-50 border border-rose-200 text-[#D41C32] text-xs rounded-lg px-3 py-2"
              >
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-2.5 px-5 rounded-lg bg-[#006A4E] hover:bg-[#00523C] disabled:opacity-60 text-white font-bold text-sm transition-colors cursor-pointer"
            >
              {loggingIn ? 'প্রবেশ করা হচ্ছে...' : 'লগইন করুন'}
            </button>

            <div className="text-center space-y-2 pt-1 text-xs">
              <button
                type="button"
                onClick={() => setShowForgotHelp((v) => !v)}
                className="text-[#006A4E] hover:underline font-medium cursor-pointer"
              >
                পাসওয়ার্ড ভুলে গেছেন?
              </button>
              {showForgotHelp && (
                <p className="text-slate-600 bg-slate-50 border border-slate-200 rounded p-2">
                  পাসওয়ার্ড পুনরুদ্ধারের জন্য হেল্পলাইন ১৬১২৩ নম্বরে যোগাযোগ করুন অথবা মূল এনআইডি নিয়ে ডিজিটাল সেবা ডেস্কে আসুন।
                </p>
              )}
              <p className="text-slate-600">
                অ্যাকাউন্ট নেই?{' '}
                <a
                  href="#citizen-register-form"
                  className="text-[#006A4E] font-semibold hover:underline"
                >
                  নতুন অ্যাকাউন্ট তৈরি করুন
                </a>
              </p>
            </div>

            {loginRole === 'citizen' && (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3 text-xs text-slate-700 flex items-center justify-between gap-2">
                <span>ডেমো নাগরিক: 01711000001 / citizen123</span>
                <button
                  type="button"
                  onClick={() => {
                    setLoginIdentifier('01711000001');
                    setLoginPassword('citizen123');
                  }}
                  className="font-semibold text-[#006A4E] hover:underline shrink-0 cursor-pointer"
                >
                  পূরণ করুন
                </button>
              </div>
            )}
          </form>
        )}
      </div>

      {/* Right Card: Citizen Registration matching Screenshot 1 */}
      <div
        id="citizen-register-form"
        className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5"
      >
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-bold text-[#006A4E]">
            নাগরিক রেজিস্ট্রেশন
          </h2>
          <p className="text-sm text-slate-600">
            নতুন অ্যাকাউন্ট তৈরি করুন (নাগরিকদের জন্য)
          </p>
        </div>

        <div className="bg-[#DCFCE7] border border-emerald-200 rounded-lg px-4 py-3 text-xs sm:text-sm text-[#00523C] font-medium">
          সঠিক তথ্য দিয়ে রেজিস্ট্রেশন করুন। এনআইডি ও মোবাইল নম্বর সঠিক থাকতে হবে।
        </div>

        <form onSubmit={handleRegister} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="reg-name-bn"
                className="block text-sm font-medium text-slate-800"
              >
                পূর্ণ নাম (বাংলায়)
              </label>
              <input
                id="reg-name-bn"
                type="text"
                required
                value={fullNameBn}
                onChange={(e) => setFullNameBn(e.target.value)}
                placeholder="আপনার পূর্ণ নাম"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-name-en"
                className="block text-sm font-medium text-slate-800"
              >
                পূর্ণ নাম (ইংরেজিতে)
              </label>
              <input
                id="reg-name-en"
                type="text"
                value={fullNameEn}
                onChange={(e) => setFullNameEn(e.target.value)}
                placeholder="Full Name in English"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-father"
                className="block text-sm font-medium text-slate-800"
              >
                পিতার নাম
              </label>
              <input
                id="reg-father"
                type="text"
                required
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-mother"
                className="block text-sm font-medium text-slate-800"
              >
                মাতার নাম
              </label>
              <input
                id="reg-mother"
                type="text"
                required
                value={motherName}
                onChange={(e) => setMotherName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-dob"
                className="block text-sm font-medium text-slate-800"
              >
                জন্ম তারিখ
              </label>
              <input
                id="reg-dob"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-gender"
                className="block text-sm font-medium text-slate-800"
              >
                লিঙ্গ
              </label>
              <select
                id="reg-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#006A4E]"
              >
                <option value="">নির্বাচন করুন</option>
                <option value="পুরুষ">পুরুষ</option>
                <option value="মহিলা">মহিলা</option>
                <option value="অন্যান্য">অন্যান্য</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-nid"
                className="block text-sm font-medium text-slate-800"
              >
                জাতীয় পরিচয়পত্র (NID) নম্বর
              </label>
              <input
                id="reg-nid"
                type="text"
                required
                value={nid}
                onChange={(e) => setNid(e.target.value)}
                placeholder="১০ বা ১৭ ডিজিটের NID"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-mobile"
                className="block text-sm font-medium text-slate-800"
              >
                মোবাইল নম্বর
              </label>
              <input
                id="reg-mobile"
                type="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reg-email"
              className="block text-sm font-medium text-slate-800"
            >
              ইমেইল (ঐচ্ছিক)
            </label>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reg-perm-addr"
              className="block text-sm font-medium text-slate-800"
            >
              স্থায়ী ঠিকানা
            </label>
            <textarea
              id="reg-perm-addr"
              rows={2}
              required
              value={permanentAddress}
              onChange={(e) => setPermanentAddress(e.target.value)}
              placeholder="গ্রাম/বাড়ি, ওয়ার্ড, ইউনিয়ন, উপজেলা, জেলা"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reg-pres-addr"
              className="block text-sm font-medium text-slate-800"
            >
              বর্তমান ঠিকানা
            </label>
            <textarea
              id="reg-pres-addr"
              rows={2}
              required
              value={presentAddress}
              onChange={(e) => setPresentAddress(e.target.value)}
              placeholder="বর্তমান ঠিকানা লিখুন"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="reg-pass"
                className="block text-sm font-medium text-slate-800"
              >
                পাসওয়ার্ড
              </label>
              <input
                id="reg-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="কমপক্ষে ৬ অক্ষর"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-confirm"
                className="block text-sm font-medium text-slate-800"
              >
                পাসওয়ার্ড নিশ্চিত করুন
              </label>
              <input
                id="reg-confirm"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#006A4E]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reg-photo"
              className="block text-sm font-medium text-slate-800"
            >
              প্রোফাইল ছবি (ঐচ্ছিক)
            </label>
            <input
              id="reg-photo"
              type="file"
              accept="image/*"
              onChange={(e) =>
                setProfilePhotoName(e.target.files?.[0]?.name || '')
              }
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:bg-slate-100 file:text-slate-700"
            />
            {profilePhotoName && (
              <p className="text-xs text-[#006A4E]">নির্বাচিত: {profilePhotoName}</p>
            )}
          </div>

          {regError && (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 text-[#D41C32] text-xs rounded-lg px-3 py-2"
            >
              {regError}
            </div>
          )}

          <button
            type="submit"
            disabled={registering}
            className="w-full py-3 px-6 rounded-lg bg-[#F42A41] hover:bg-[#D41C32] disabled:opacity-60 text-white font-bold text-base transition-colors cursor-pointer"
          >
            {registering ? 'রেজিস্ট্রেশন হচ্ছে...' : 'রেজিস্ট্রেশন সম্পন্ন করুন'}
          </button>

          <p className="text-center text-xs text-slate-600">
            ইতিমধ্যে অ্যাকাউন্ট আছে?{' '}
            <a href="#login-id" className="text-[#006A4E] font-semibold hover:underline">
              লগইন করুন
            </a>
          </p>
        </form>
      </div>
    </div>
  );
};
