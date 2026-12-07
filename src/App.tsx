/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AuthPortalSection } from './components/AuthPortalSection';
import { ComplaintSection } from './components/ComplaintSection';
import { DigitalServiceSection } from './components/DigitalServiceSection';
import { EmergencyContactSection } from './components/EmergencyContactSection';
import { Footer } from './components/Footer';
import { HomeSection } from './components/HomeSection';
import { Navbar } from './components/Navbar';
import { NoticesSection } from './components/NoticesSection';
import { OfficialsSection } from './components/OfficialsSection';
import { OfflineFormsSection } from './components/OfflineFormsSection';
import {
  PrintableCertificateModal,
  PrintableOfflineFormModal,
} from './components/PrintableDocuments';
import { TrackingSection } from './components/TrackingSection';
import {
  EMERGENCY_CONTACTS,
  INITIAL_OFFICIALS,
  INSTITUTION_INFO,
  SEEDED_NOTICES,
} from './data/portalContent';
import { SERVICES_CATALOG } from './data/services';
import {
  AuthUser,
  DigitalApplication,
  NoticeItem,
  PortalSection,
  ServiceItem,
  SiteConfig,
} from './types/portal';

const DEFAULT_SITE_CONFIG: SiteConfig = {
  institution: INSTITUTION_INFO,
  officials: INITIAL_OFFICIALS,
  emergencyContacts: EMERGENCY_CONTACTS,
  services: SERVICES_CATALOG,
};

export default function App() {
  const [activeSection, setActiveSection] = useState<PortalSection>('home');
  const [notices, setNotices] = useState<NoticeItem[]>(SEEDED_NOTICES);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [selectedNotice, setSelectedNotice] = useState<NoticeItem | null>(null);
  const [preselectedServiceId, setPreselectedServiceId] = useState<string>('nagorikotto-sonod');

  // Auth held strictly in JS/React memory (never localStorage/sessionStorage)
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);

  // Tracking prefill
  const [trackingPrefill, setTrackingPrefill] = useState<{
    trackingId: string;
    mobile: string;
  }>({ trackingId: '', mobile: '' });

  // Printable modals
  const [offlineFormModalService, setOfflineFormModalService] =
    useState<ServiceItem | null>(null);
  const [certificateModalApp, setCertificateModalApp] =
    useState<DigitalApplication | null>(null);

  useEffect(() => {
    fetch('/api/notices')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.notices) && data.notices.length > 0) {
          setNotices(data.notices);
        }
      })
      .catch(() => {});

    fetch('/api/site-config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.siteConfig?.institution) {
          setSiteConfig({
            institution: data.siteConfig.institution,
            officials: Array.isArray(data.siteConfig.officials)
              ? data.siteConfig.officials
              : INITIAL_OFFICIALS,
            emergencyContacts: Array.isArray(data.siteConfig.emergencyContacts)
              ? data.siteConfig.emergencyContacts
              : EMERGENCY_CONTACTS,
            services:
              Array.isArray(data.siteConfig.services) &&
              data.siteConfig.services.length > 0
                ? data.siteConfig.services
                : SERVICES_CATALOG,
          });
        }
      })
      .catch(() => {});
  }, []);

  const navigateTo = (section: PortalSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectServiceForDigital = (serviceId: string) => {
    setPreselectedServiceId(serviceId);
    navigateTo('digital-services');
  };

  const handleTrackApplication = (trackingId: string, mobile: string) => {
    setTrackingPrefill({ trackingId, mobile });
    navigateTo('tracking');
  };

  const handleAuthSuccess = (user: AuthUser, token: string) => {
    setCurrentUser(user);
    setAuthToken(token);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAuthToken(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Navbar
        activeSection={activeSection}
        onNavigate={navigateTo}
        currentUser={currentUser}
        brandTitle={siteConfig.institution.brandTitle}
      />

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 lg:px-8 py-8 sm:py-10 no-print">
        {activeSection === 'home' && (
          <HomeSection
            institution={siteConfig.institution}
            emergencyContacts={siteConfig.emergencyContacts}
            services={siteConfig.services}
            notices={notices}
            onNavigate={navigateTo}
            onSelectServiceForDigital={handleSelectServiceForDigital}
            onSelectNotice={(n) => setSelectedNotice(n)}
          />
        )}

        {activeSection === 'notices' && (
          <NoticesSection
            brandTitle={siteConfig.institution.brandTitle}
            notices={notices}
            selectedNotice={selectedNotice}
            onSelectNotice={setSelectedNotice}
          />
        )}

        {activeSection === 'officials' && (
          <OfficialsSection
            brandTitle={siteConfig.institution.brandTitle}
            officials={siteConfig.officials}
          />
        )}

        {activeSection === 'offline-forms' && (
          <OfflineFormsSection
            services={siteConfig.services}
            onOpenFormModal={(srv) => setOfflineFormModalService(srv)}
            onApplyDigital={handleSelectServiceForDigital}
          />
        )}

        {activeSection === 'digital-services' && (
          <DigitalServiceSection
            services={siteConfig.services}
            preselectedServiceId={preselectedServiceId}
            currentUser={currentUser}
            authToken={authToken}
            onTrackApplication={handleTrackApplication}
          />
        )}

        {activeSection === 'tracking' && (
          <TrackingSection
            initialTrackingId={trackingPrefill.trackingId}
            initialMobile={trackingPrefill.mobile}
            onDownloadCertificate={(app) => setCertificateModalApp(app)}
          />
        )}

        {activeSection === 'complaints' && (
          <ComplaintSection currentUser={currentUser} authToken={authToken} />
        )}

        {activeSection === 'emergency' && (
          <EmergencyContactSection
            institution={siteConfig.institution}
            emergencyContacts={siteConfig.emergencyContacts}
          />
        )}

        {activeSection === 'auth' && (
          <AuthPortalSection
            currentUser={currentUser}
            authToken={authToken}
            siteConfig={siteConfig}
            notices={notices}
            onAuthSuccess={handleAuthSuccess}
            onLogout={handleLogout}
            onTrackApplication={handleTrackApplication}
            onDownloadCertificate={(app) => setCertificateModalApp(app)}
            onNoticesUpdated={(updated) => setNotices(updated)}
            onSiteConfigUpdated={(updated) => setSiteConfig(updated)}
          />
        )}
      </main>

      <Footer
        institution={siteConfig.institution}
        emergencyContacts={siteConfig.emergencyContacts}
        onNavigate={navigateTo}
      />

      <PrintableOfflineFormModal
        institution={siteConfig.institution}
        service={offlineFormModalService}
        onClose={() => setOfflineFormModalService(null)}
      />

      <PrintableCertificateModal
        institution={siteConfig.institution}
        application={certificateModalApp}
        onClose={() => setCertificateModalApp(null)}
      />
    </div>
  );
}
