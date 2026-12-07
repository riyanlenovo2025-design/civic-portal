import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Plus,
  Save,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { SERVICE_CATEGORIES } from '../data/services';
import {
  AuthUser,
  EmergencyContact,
  InstitutionInfo,
  OfficerProfile,
  ServiceItem,
  SiteConfig,
  UserRole,
} from '../types/portal';
import { toBanglaDigits } from '../utils/portalLogic';

interface ManagedUserRow extends AuthUser {
  createdAt?: string;
}

interface AdminSiteEditorPanelProps {
  currentUser: AuthUser;
  authToken: string;
  siteConfig: SiteConfig;
  activeSubPanel: 'site-edit' | 'services-edit' | 'users-creds';
  onSiteConfigUpdated: (config: SiteConfig) => void;
  onAuthSuccess: (user: AuthUser, token: string) => void;
}

const AVAILABLE_PORTRAITS = [
  { label: 'কোনো ছবি নয়', value: '' },
  {
    label: 'প্রশাসকের প্রতিকৃতি',
    value: '/src/assets/images/officer_administrator_1796574859470.jpg',
  },
  {
    label: 'সচিব / নির্বাহী কর্মকর্তা',
    value: '/src/assets/images/officer_secretary_1796574858740.jpg',
  },
  {
    label: 'রাজস্ব কর্মকর্তা',
    value: '/src/assets/images/officer_revenue_1796574859542.jpg',
  },
  {
    label: 'নির্বাহী প্রকৌশলী',
    value: '/src/assets/images/officer_engineer_1796574859060.jpg',
  },
];

export const AdminSiteEditorPanel: React.FC<AdminSiteEditorPanelProps> = ({
  currentUser,
  authToken,
  siteConfig,
  activeSubPanel,
  onSiteConfigUpdated,
  onAuthSuccess,
}) => {
  const isAdmin = currentUser.role === 'admin';

  // Site Config Drafts
  const [institutionDraft, setInstitutionDraft] = useState<InstitutionInfo>(
    siteConfig.institution
  );
  const [officialsDraft, setOfficialsDraft] = useState<OfficerProfile[]>(
    siteConfig.officials
  );
  const [contactsDraft, setContactsDraft] = useState<EmergencyContact[]>(
    siteConfig.emergencyContacts
  );
  const [servicesDraft, setServicesDraft] = useState<ServiceItem[]>(
    siteConfig.services
  );
  const [serviceFilter, setServiceFilter] = useState('');
  const [savingSite, setSavingSite] = useState(false);

  // Own Credentials Draft
  const [credUsername, setCredUsername] = useState(currentUser.username || 'admin');
  const [credName, setCredName] = useState(currentUser.fullNameBn || '');
  const [credDesignation, setCredDesignation] = useState(
    currentUser.designation || ''
  );
  const [credMobile, setCredMobile] = useState(currentUser.mobile || '');
  const [credNid, setCredNid] = useState(currentUser.nid || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingCreds, setSavingCreds] = useState(false);

  // Admin User Management
  const [usersList, setUsersList] = useState<ManagedUserRow[]>([]);
  const [newUserRole, setNewUserRole] = useState<UserRole>('officer');
  const [newUserName, setNewUserName] = useState('');
  const [newUserDesig, setNewUserDesig] = useState('');
  const [newUserUsername, setNewUserUsername] = useState('');
  const [newUserMobile, setNewUserMobile] = useState('');
  const [newUserNid, setNewUserNid] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [resetPassDrafts, setResetPassDrafts] = useState<Record<string, string>>({});

  // Feedback
  const [panelMsg, setPanelMsg] = useState('');
  const [panelErr, setPanelErr] = useState('');

  useEffect(() => {
    setInstitutionDraft(siteConfig.institution);
    setOfficialsDraft(siteConfig.officials);
    setContactsDraft(siteConfig.emergencyContacts);
    setServicesDraft(siteConfig.services);
  }, [siteConfig]);

  useEffect(() => {
    setCredUsername(currentUser.username || 'admin');
    setCredName(currentUser.fullNameBn || '');
    setCredDesignation(currentUser.designation || '');
    setCredMobile(currentUser.mobile || '');
    setCredNid(currentUser.nid || '');
  }, [currentUser]);

  useEffect(() => {
    if (isAdmin && activeSubPanel === 'users-creds') {
      fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${authToken}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && Array.isArray(data.users)) {
            setUsersList(data.users);
          }
        })
        .catch(() => {});
    }
  }, [isAdmin, activeSubPanel, authToken]);

  const handleSaveSiteConfig = async (includeServices = false) => {
    setPanelMsg('');
    setPanelErr('');
    setSavingSite(true);
    try {
      const endpoint = isAdmin
        ? '/api/admin/site-config'
        : '/api/officer/site-config';
      const payload: Record<string, unknown> = {
        institution: institutionDraft,
        officials: officialsDraft,
        emergencyContacts: contactsDraft,
      };
      if (isAdmin && includeServices) {
        payload.services = servicesDraft;
      }

      const res = await fetch(endpoint, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setPanelErr(data.error || 'তথ্য সংরক্ষণ করা যায়নি।');
        return;
      }
      onSiteConfigUpdated(data.siteConfig);
      setPanelMsg(data.message || 'ওয়েবসাইটের তথ্য সফলভাবে হালনাগাদ হয়েছে।');
    } catch {
      setPanelErr('সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setSavingSite(false);
    }
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setPanelMsg('');
    setPanelErr('');
    setSavingCreds(true);
    try {
      const endpoint = isAdmin
        ? '/api/admin/credentials'
        : '/api/officer/credentials';
      const bodyPayload = isAdmin
        ? {
            username: credUsername,
            fullNameBn: credName,
            mobile: credMobile,
            currentPassword,
            newPassword,
          }
        : {
            fullNameBn: credName,
            designation: credDesignation,
            mobile: credMobile,
            nid: credNid,
            currentPassword,
            newPassword,
          };

      const res = await fetch(endpoint, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();
      if (!res.ok) {
        setPanelErr(data.error || 'লগইন তথ্য পরিবর্তন করা যায়নি।');
        return;
      }
      if (data.user && data.token) {
        onAuthSuccess(data.user, data.token);
      }
      setCurrentPassword('');
      setNewPassword('');
      setPanelMsg(data.message || 'লগইন তথ্য সফলভাবে পরিবর্তন হয়েছে।');
    } catch {
      setPanelErr('সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setSavingCreds(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setPanelMsg('');
    setPanelErr('');
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          role: newUserRole,
          fullNameBn: newUserName,
          designation: newUserDesig,
          username: newUserRole === 'admin' ? newUserUsername : undefined,
          mobile: newUserMobile,
          nid: newUserNid,
          password: newUserPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPanelErr(data.error || 'অ্যাকাউন্ট তৈরি করা যায়নি।');
        return;
      }
      setUsersList((prev) => [...prev, data.user]);
      setNewUserName('');
      setNewUserDesig('');
      setNewUserUsername('');
      setNewUserMobile('');
      setNewUserNid('');
      setNewUserPassword('');
      setPanelMsg(data.message || 'নতুন অ্যাকাউন্ট তৈরি হয়েছে।');
    } catch {
      setPanelErr('সার্ভারের সাথে সংযোগ করা যায়নি।');
    }
  };

  const handleResetUserPassword = async (userId: string) => {
    const pass = resetPassDrafts[userId] || '';
    if (pass.length < 6) {
      setPanelErr('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন।');
      return;
    }
    setPanelMsg('');
    setPanelErr('');
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ newPassword: pass }),
    });
    const data = await res.json();
    if (!res.ok) {
      setPanelErr(data.error || 'পাসওয়ার্ড পরিবর্তন করা যায়নি।');
      return;
    }
    setResetPassDrafts((p) => ({ ...p, [userId]: '' }));
    setPanelMsg(data.message || 'পাসওয়ার্ড হালনাগাদ হয়েছে।');
  };

  const handleDeleteUser = async (userId: string) => {
    setPanelMsg('');
    setPanelErr('');
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = await res.json();
    if (!res.ok) {
      setPanelErr(data.error || 'ব্যবহারকারী মুছে ফেলা যায়নি।');
      return;
    }
    setUsersList((prev) => prev.filter((u) => u.id !== userId));
    setPanelMsg(data.message || 'অ্যাকাউন্ট মুছে ফেলা হয়েছে।');
  };

  const filteredServices = servicesDraft.filter((s) => {
    const q = serviceFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.code.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {panelMsg && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 text-sm text-[#006A4E] font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {panelMsg}
        </div>
      )}
      {panelErr && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 text-sm text-[#D41C32] font-medium"
        >
          {panelErr}
        </div>
      )}

      {/* SUBPANEL 1: Institution, Officials & Emergency Contacts Editor */}
      {activeSubPanel === 'site-edit' && (
        <div className="space-y-8">
          {/* Institution Info */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  প্রতিষ্ঠান ও ওয়েবসাইটের মূল তথ্য সম্পাদনা
                </h2>
                <p className="text-xs text-slate-600">
                  এখান থেকে হেডার, হোম ব্যানার, ঠিকানা, হেল্পলাইন ও ফুটারের বিবরণ পরিবর্তন করুন
                </p>
              </div>
              <button
                type="button"
                disabled={savingSite}
                onClick={() => handleSaveSiteConfig(false)}
                className="px-4 py-2 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 w-fit cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {savingSite ? 'সংরক্ষণ হচ্ছে...' : 'সকল পরিবর্তন সংরক্ষণ করুন'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">
                  প্রতিষ্ঠানের নাম (লগোর পাশে ও শিরোনাম)
                </label>
                <input
                  type="text"
                  value={institutionDraft.brandTitle}
                  onChange={(e) =>
                    setInstitutionDraft((p) => ({
                      ...p,
                      brandTitle: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">
                  সাবটাইটেল
                </label>
                <input
                  type="text"
                  value={institutionDraft.subtitle}
                  onChange={(e) =>
                    setInstitutionDraft((p) => ({
                      ...p,
                      subtitle: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">
                  ট্যাগলাইন
                </label>
                <input
                  type="text"
                  value={institutionDraft.tagline}
                  onChange={(e) =>
                    setInstitutionDraft((p) => ({
                      ...p,
                      tagline: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">
                  হেল্পলাইন নম্বর
                </label>
                <input
                  type="text"
                  value={institutionDraft.helpline}
                  onChange={(e) =>
                    setInstitutionDraft((p) => ({
                      ...p,
                      helpline: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">
                  ইমেইল
                </label>
                <input
                  type="email"
                  value={institutionDraft.email}
                  onChange={(e) =>
                    setInstitutionDraft((p) => ({ ...p, email: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">
                  স্থাপিত / প্রতিষ্ঠান তথ্য
                </label>
                <input
                  type="text"
                  value={institutionDraft.established}
                  onChange={(e) =>
                    setInstitutionDraft((p) => ({
                      ...p,
                      established: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="block text-xs font-medium text-slate-700">
                  কার্যালয়ের ঠিকানা
                </label>
                <input
                  type="text"
                  value={institutionDraft.address}
                  onChange={(e) =>
                    setInstitutionDraft((p) => ({
                      ...p,
                      address: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="block text-xs font-medium text-slate-700">
                  অফিস সময়সূচি
                </label>
                <input
                  type="text"
                  value={institutionDraft.officeHours}
                  onChange={(e) =>
                    setInstitutionDraft((p) => ({
                      ...p,
                      officeHours: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="block text-xs font-medium text-slate-700">
                  ফুটারে প্রদর্শিত প্রতিষ্ঠানের বিস্তারিত বিবরণ
                </label>
                <textarea
                  rows={3}
                  value={institutionDraft.aboutParagraph}
                  onChange={(e) =>
                    setInstitutionDraft((p) => ({
                      ...p,
                      aboutParagraph: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </section>

          {/* Officials Editor */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                কর্মকর্তাবৃন্দের তালিকা সম্পাদনা ({toBanglaDigits(officialsDraft.length)} জন)
              </h2>
              <button
                type="button"
                onClick={() =>
                  setOfficialsDraft((prev) => [
                    ...prev,
                    {
                      id: `off-${Date.now()}`,
                      name: 'নতুন কর্মকর্তা',
                      designation: 'দায়িত্বপ্রাপ্ত কর্মকর্তা',
                      department: 'সাধারণ শাখা',
                      phone: '01700-000000',
                      email: 'officer@localgov.gov.bd',
                      roomNo: 'কক্ষ নং - ২০১',
                      officeHours: 'রবি - বৃহঃ, সকাল ৯টা - বিকাল ৫টা',
                    },
                  ])
                }
                className="px-3 py-1.5 rounded-lg bg-emerald-50 text-[#006A4E] border border-emerald-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                কর্মকর্তা যোগ করুন
              </button>
            </div>

            <div className="space-y-4">
              {officialsDraft.map((off, idx) => (
                <div
                  key={off.id}
                  className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/60"
                >
                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#006A4E]">
                      <input
                        type="checkbox"
                        checked={Boolean(off.isAdministrator)}
                        onChange={(e) =>
                          setOfficialsDraft((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, isAdministrator: e.target.checked }
                                : item
                            )
                          )
                        }
                        className="accent-[#006A4E]"
                      />
                      প্রধান প্রশাসক হিসেবে দেখান
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setOfficialsDraft((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-xs text-[#D41C32] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      মুছুন
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    <input
                      type="text"
                      value={off.name}
                      onChange={(e) =>
                        setOfficialsDraft((p) =>
                          p.map((it, i) =>
                            i === idx ? { ...it, name: e.target.value } : it
                          )
                        )
                      }
                      placeholder="নাম"
                      className="px-2.5 py-2 bg-white border border-slate-300 rounded"
                    />
                    <input
                      type="text"
                      value={off.designation}
                      onChange={(e) =>
                        setOfficialsDraft((p) =>
                          p.map((it, i) =>
                            i === idx
                              ? { ...it, designation: e.target.value }
                              : it
                          )
                        )
                      }
                      placeholder="পদবি"
                      className="px-2.5 py-2 bg-white border border-slate-300 rounded"
                    />
                    <input
                      type="text"
                      value={off.department}
                      onChange={(e) =>
                        setOfficialsDraft((p) =>
                          p.map((it, i) =>
                            i === idx
                              ? { ...it, department: e.target.value }
                              : it
                          )
                        )
                      }
                      placeholder="বিভাগ / শাখা"
                      className="px-2.5 py-2 bg-white border border-slate-300 rounded"
                    />
                    <input
                      type="text"
                      value={off.phone}
                      onChange={(e) =>
                        setOfficialsDraft((p) =>
                          p.map((it, i) =>
                            i === idx ? { ...it, phone: e.target.value } : it
                          )
                        )
                      }
                      placeholder="ফোন"
                      className="px-2.5 py-2 font-mono bg-white border border-slate-300 rounded"
                    />
                    <input
                      type="text"
                      value={off.email}
                      onChange={(e) =>
                        setOfficialsDraft((p) =>
                          p.map((it, i) =>
                            i === idx ? { ...it, email: e.target.value } : it
                          )
                        )
                      }
                      placeholder="ইমেইল"
                      className="px-2.5 py-2 bg-white border border-slate-300 rounded"
                    />
                    <input
                      type="text"
                      value={off.roomNo}
                      onChange={(e) =>
                        setOfficialsDraft((p) =>
                          p.map((it, i) =>
                            i === idx ? { ...it, roomNo: e.target.value } : it
                          )
                        )
                      }
                      placeholder="কক্ষ নং"
                      className="px-2.5 py-2 bg-white border border-slate-300 rounded"
                    />
                    <input
                      type="text"
                      value={off.officeHours}
                      onChange={(e) =>
                        setOfficialsDraft((p) =>
                          p.map((it, i) =>
                            i === idx
                              ? { ...it, officeHours: e.target.value }
                              : it
                          )
                        )
                      }
                      placeholder="সাক্ষাতের সময়"
                      className="px-2.5 py-2 bg-white border border-slate-300 rounded"
                    />
                    <select
                      value={off.photoUrl || ''}
                      onChange={(e) =>
                        setOfficialsDraft((p) =>
                          p.map((it, i) =>
                            i === idx
                              ? { ...it, photoUrl: e.target.value || undefined }
                              : it
                          )
                        )
                      }
                      className="px-2.5 py-2 bg-white border border-slate-300 rounded"
                    >
                      {AVAILABLE_PORTRAITS.map((pt) => (
                        <option key={pt.label} value={pt.value}>
                          ছবি: {pt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {off.isAdministrator && (
                    <textarea
                      rows={2}
                      value={off.message || ''}
                      onChange={(e) =>
                        setOfficialsDraft((p) =>
                          p.map((it, i) =>
                            i === idx ? { ...it, message: e.target.value } : it
                          )
                        )
                      }
                      placeholder="প্রশাসকের বাণী..."
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded"
                    />
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Emergency Contacts Editor */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                জরুরী নম্বরসমূহ সম্পাদনা ({toBanglaDigits(contactsDraft.length)}টি)
              </h2>
              <button
                type="button"
                onClick={() =>
                  setContactsDraft((prev) => [
                    ...prev,
                    {
                      id: `emg-${Date.now()}`,
                      title: 'নতুন হেল্পলাইন',
                      number: '01700-000000',
                      availability: '২৪ ঘণ্টা',
                      category: 'পৌর সেবা',
                      note: 'সেবার বিবরণ লিখুন',
                    },
                  ])
                }
                className="px-3 py-1.5 rounded-lg bg-emerald-50 text-[#006A4E] border border-emerald-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                জরুরী নম্বর যোগ করুন
              </button>
            </div>

            <div className="space-y-3">
              {contactsDraft.map((cnt, idx) => (
                <div
                  key={cnt.id}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center border border-slate-200 rounded-xl p-3 bg-slate-50/60 text-xs"
                >
                  <input
                    type="text"
                    value={cnt.title}
                    onChange={(e) =>
                      setContactsDraft((p) =>
                        p.map((it, i) =>
                          i === idx ? { ...it, title: e.target.value } : it
                        )
                      )
                    }
                    placeholder="সেবার নাম"
                    className="sm:col-span-3 px-2.5 py-2 bg-white border border-slate-300 rounded"
                  />
                  <input
                    type="text"
                    value={cnt.number}
                    onChange={(e) =>
                      setContactsDraft((p) =>
                        p.map((it, i) =>
                          i === idx ? { ...it, number: e.target.value } : it
                        )
                      )
                    }
                    placeholder="নম্বর"
                    className="sm:col-span-2 px-2.5 py-2 font-mono bg-white border border-slate-300 rounded"
                  />
                  <select
                    value={cnt.category}
                    onChange={(e) =>
                      setContactsDraft((p) =>
                        p.map((it, i) =>
                          i === idx
                            ? {
                                ...it,
                                category: e.target
                                  .value as EmergencyContact['category'],
                              }
                            : it
                        )
                      )
                    }
                    className="sm:col-span-2 px-2.5 py-2 bg-white border border-slate-300 rounded"
                  >
                    <option value="জরুরী">জরুরী</option>
                    <option value="পৌর সেবা">পৌর সেবা</option>
                    <option value="স্বাস্থ্য ও নিরাপত্তা">স্বাস্থ্য ও নিরাপত্তা</option>
                  </select>
                  <input
                    type="text"
                    value={cnt.availability}
                    onChange={(e) =>
                      setContactsDraft((p) =>
                        p.map((it, i) =>
                          i === idx
                            ? { ...it, availability: e.target.value }
                            : it
                        )
                      )
                    }
                    placeholder="সময়"
                    className="sm:col-span-2 px-2.5 py-2 bg-white border border-slate-300 rounded"
                  />
                  <input
                    type="text"
                    value={cnt.note}
                    onChange={(e) =>
                      setContactsDraft((p) =>
                        p.map((it, i) =>
                          i === idx ? { ...it, note: e.target.value } : it
                        )
                      )
                    }
                    placeholder="মন্তব্য"
                    className="sm:col-span-2 px-2.5 py-2 bg-white border border-slate-300 rounded"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setContactsDraft((p) => p.filter((_, i) => i !== idx))
                    }
                    className="sm:col-span-1 p-2 text-[#D41C32] hover:bg-rose-50 rounded cursor-pointer justify-self-end"
                    aria-label="মুছুন"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <button
                type="button"
                disabled={savingSite}
                onClick={() => handleSaveSiteConfig(false)}
                className="px-5 py-2.5 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {savingSite ? 'সংরক্ষণ হচ্ছে...' : 'ওয়েবসাইট তথ্য সংরক্ষণ করুন'}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* SUBPANEL 2: Services & Fees Editor (Admin Only) */}
      {activeSubPanel === 'services-edit' && isAdmin && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                সনদ সেবা, সরকারি ফি ও প্রক্রিয়াকরণ সময় সম্পাদনা ({toBanglaDigits(servicesDraft.length)}টি)
              </h2>
              <p className="text-xs text-slate-600">
                যেকোনো সনদের নাম, ফি (টাকা), সময় এবং বিবরণ পরিবর্তন করলে সাথে সাথে অফলাইন ও ডিজিটাল সেবায় কার্যকর হবে
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={serviceFilter}
                  onChange={(e) => setServiceFilter(e.target.value)}
                  placeholder="সেবা খুঁজুন..."
                  className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  setServicesDraft((prev) => [
                    {
                      id: `custom-srv-${Date.now()}`,
                      code: `SRV-${String(prev.length + 1).padStart(2, '0')}`,
                      name: 'নতুন সনদ সেবা',
                      category: 'নাগরিক ও পরিচয়',
                      baseFee: 50,
                      processingDays: 3,
                      description: 'নতুন ডিজিটাল ও অফলাইন সনদ সেবা।',
                      requiredDocs: ['জাতীয় পরিচয়পত্রের কপি'],
                    },
                    ...prev,
                  ])
                }
                className="px-3 py-1.5 rounded-lg bg-emerald-50 text-[#006A4E] border border-emerald-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                নতুন সেবা
              </button>
              <button
                type="button"
                disabled={savingSite}
                onClick={() => handleSaveSiteConfig(true)}
                className="px-4 py-1.5 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {savingSite ? 'সংরক্ষণ হচ্ছে...' : 'সেবা তালিকা সংরক্ষণ'}
              </button>
            </div>
          </div>

          <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
            {filteredServices.map((srv) => (
              <div
                key={srv.id}
                className="border border-slate-200 rounded-xl p-4 bg-slate-50/60 space-y-2.5 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <input
                    type="text"
                    value={srv.name}
                    onChange={(e) =>
                      setServicesDraft((p) =>
                        p.map((it) =>
                          it.id === srv.id ? { ...it, name: e.target.value } : it
                        )
                      )
                    }
                    placeholder="সেবার নাম"
                    className="sm:col-span-4 px-2.5 py-2 font-semibold bg-white border border-slate-300 rounded"
                  />
                  <select
                    value={srv.category}
                    onChange={(e) =>
                      setServicesDraft((p) =>
                        p.map((it) =>
                          it.id === srv.id
                            ? {
                                ...it,
                                category: e.target.value as ServiceItem['category'],
                              }
                            : it
                        )
                      )
                    }
                    className="sm:col-span-3 px-2.5 py-2 bg-white border border-slate-300 rounded"
                  >
                    {SERVICE_CATEGORIES.filter((c) => c !== 'সকল').map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <div className="sm:col-span-2 flex items-center gap-1 bg-white border border-slate-300 rounded px-2">
                    <span className="text-slate-500">ফি:</span>
                    <input
                      type="number"
                      min={0}
                      value={srv.baseFee}
                      onChange={(e) =>
                        setServicesDraft((p) =>
                          p.map((it) =>
                            it.id === srv.id
                              ? { ...it, baseFee: Number(e.target.value) || 0 }
                              : it
                          )
                        )
                      }
                      className="w-full py-1.5 font-mono focus:outline-none"
                    />
                    <span>৳</span>
                  </div>
                  <div className="sm:col-span-2 flex items-center gap-1 bg-white border border-slate-300 rounded px-2">
                    <span className="text-slate-500">দিন:</span>
                    <input
                      type="number"
                      min={1}
                      value={srv.processingDays}
                      onChange={(e) =>
                        setServicesDraft((p) =>
                          p.map((it) =>
                            it.id === srv.id
                              ? {
                                  ...it,
                                  processingDays: Math.max(
                                    1,
                                    Number(e.target.value) || 1
                                  ),
                                }
                              : it
                          )
                        )
                      }
                      className="w-full py-1.5 font-mono focus:outline-none"
                    />
                  </div>
                  <span className="sm:col-span-1 font-mono text-slate-500 self-center text-right">
                    {srv.code}
                  </span>
                </div>
                <input
                  type="text"
                  value={srv.description}
                  onChange={(e) =>
                    setServicesDraft((p) =>
                      p.map((it) =>
                        it.id === srv.id
                          ? { ...it, description: e.target.value }
                          : it
                      )
                    )
                  }
                  placeholder="বিবরণ"
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SUBPANEL 3: Own Login Credentials + Admin User/Officer Accounts */}
      {activeSubPanel === 'users-creds' && (
        <div className="space-y-8">
          {/* Update Own Credentials */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
              <KeyRound className="w-5 h-5 text-[#006A4E]" />
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {isAdmin
                    ? 'অ্যাডমিন ইউজারনেম ও পাসওয়ার্ড পরিবর্তন'
                    : 'কর্মকর্তার লগইন নম্বর ও পাসওয়ার্ড পরিবর্তন'}
                </h2>
                <p className="text-xs text-slate-600">
                  নিরাপত্তার স্বার্থে তথ্য পরিবর্তনের জন্য বর্তমান পাসওয়ার্ড দিন
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSaveCredentials}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl text-sm"
            >
              {isAdmin && (
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700">
                    অ্যাডমিন ইউজারনেম *
                  </label>
                  <input
                    type="text"
                    required
                    value={credUsername}
                    onChange={(e) => setCredUsername(e.target.value)}
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">
                  পূর্ণ নাম *
                </label>
                <input
                  type="text"
                  required
                  value={credName}
                  onChange={(e) => setCredName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              {!isAdmin && (
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700">
                    পদবি
                  </label>
                  <input
                    type="text"
                    value={credDesignation}
                    onChange={(e) => setCredDesignation(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">
                  লগইন / যোগাযোগ মোবাইল নম্বর *
                </label>
                <input
                  type="tel"
                  required
                  value={credMobile}
                  onChange={(e) => setCredMobile(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                />
              </div>

              {!isAdmin && (
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700">
                    এনআইডি নম্বর (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={credNid}
                    onChange={(e) => setCredNid(e.target.value)}
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">
                  বর্তমান পাসওয়ার্ড *
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">
                  নতুন পাসওয়ার্ড (পরিবর্তন করতে চাইলে লিখুন)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="কমপক্ষে ৬ অক্ষর"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={savingCreds}
                  className="px-5 py-2.5 rounded-lg bg-[#006A4E] hover:bg-[#00523C] text-white font-semibold text-sm cursor-pointer"
                >
                  {savingCreds ? 'সংরক্ষণ হচ্ছে...' : 'লগইন তথ্য পরিবর্তন করুন'}
                </button>
              </div>
            </form>
          </section>

          {/* Admin-only: Create & Manage Officer / Citizen Accounts */}
          {isAdmin && (
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <UserPlus className="w-5 h-5 text-[#F42A41]" />
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    কর্মকর্তা, অ্যাডমিন ও নাগরিক অ্যাকাউন্ট ব্যবস্থাপনা
                  </h2>
                  <p className="text-xs text-slate-600">
                    নতুন কর্মকর্তা অ্যাকাউন্ট তৈরি করুন অথবা বিদ্যমান অ্যাকাউন্টের পাসওয়ার্ড রিসেট / নিয়ন্ত্রণ করুন
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleCreateUser}
                className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs"
              >
                <p className="font-bold text-sm text-slate-900">
                  নতুন কর্মকর্তা / ব্যবহারকারী যোগ করুন
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                    className="px-2.5 py-2 bg-white border border-slate-300 rounded"
                  >
                    <option value="officer">কর্মকর্তা (Officer)</option>
                    <option value="citizen">নাগরিক (Citizen)</option>
                    <option value="admin">অ্যাডমিন (Admin)</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="পূর্ণ নাম *"
                    className="px-2.5 py-2 bg-white border border-slate-300 rounded"
                  />
                  <input
                    type="text"
                    value={newUserDesig}
                    onChange={(e) => setNewUserDesig(e.target.value)}
                    placeholder="পদবি (যেমন: সচিব)"
                    className="px-2.5 py-2 bg-white border border-slate-300 rounded"
                  />
                  {newUserRole === 'admin' && (
                    <input
                      type="text"
                      required
                      value={newUserUsername}
                      onChange={(e) => setNewUserUsername(e.target.value)}
                      placeholder="অ্যাডমিন ইউজারনেম *"
                      className="px-2.5 py-2 font-mono bg-white border border-slate-300 rounded"
                    />
                  )}
                  <input
                    type="tel"
                    required
                    value={newUserMobile}
                    onChange={(e) => setNewUserMobile(e.target.value)}
                    placeholder="মোবাইল নম্বর (01XXXXXXXXX) *"
                    className="px-2.5 py-2 font-mono bg-white border border-slate-300 rounded"
                  />
                  <input
                    type="text"
                    value={newUserNid}
                    onChange={(e) => setNewUserNid(e.target.value)}
                    placeholder="এনআইডি নম্বর (ঐচ্ছিক)"
                    className="px-2.5 py-2 font-mono bg-white border border-slate-300 rounded"
                  />
                  <input
                    type="password"
                    required
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    placeholder="পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *"
                    className="px-2.5 py-2 bg-white border border-slate-300 rounded"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#F42A41] hover:bg-[#D41C32] text-white font-semibold cursor-pointer"
                >
                  নতুন অ্যাকাউন্ট তৈরি করুন
                </button>
              </form>

              <div className="divide-y divide-slate-100">
                {usersList.map((u) => (
                  <div
                    key={u.id}
                    className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-sm text-slate-900">
                        {u.fullNameBn}{' '}
                        <span className="font-mono text-xs text-[#006A4E]">
                          [{u.role === 'admin' ? 'অ্যাডমিন' : u.role === 'officer' ? 'কর্মকর্তা' : 'নাগরিক'}]
                        </span>
                      </p>
                      <p className="text-slate-600 font-mono">
                        {u.username ? `ইউজারনেম: ${u.username} · ` : ''}
                        মোবাইল: {u.mobile}
                        {u.nid ? ` · NID: ${u.nid}` : ''}
                        {u.designation ? ` · ${u.designation}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="password"
                        value={resetPassDrafts[u.id] || ''}
                        onChange={(e) =>
                          setResetPassDrafts((p) => ({
                            ...p,
                            [u.id]: e.target.value,
                          }))
                        }
                        placeholder="নতুন পাসওয়ার্ড..."
                        className="px-2.5 py-1.5 border border-slate-300 rounded w-40"
                      />
                      <button
                        type="button"
                        onClick={() => handleResetUserPassword(u.id)}
                        className="px-2.5 py-1.5 rounded bg-[#006A4E] text-white font-semibold cursor-pointer"
                      >
                        পাসওয়ার্ড সেট
                      </button>
                      {u.id !== currentUser.id && (
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u.id)}
                          className="px-2.5 py-1.5 rounded bg-rose-50 text-[#D41C32] font-semibold cursor-pointer"
                        >
                          মুছুন
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
