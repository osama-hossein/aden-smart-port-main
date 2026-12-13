import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ADEN_MARINE_WEATHER,
  ADEN_TERMINALS,
  CUSTOMS_DOCUMENTS,
  INITIAL_BERTHS,
  INITIAL_CONTAINERS,
  INITIAL_TUG_LOGS,
  INITIAL_VESSELS,
  PORT_ANNOUNCEMENTS,
  VTS_CONTACTS,
} from './data/adenPortData';
import {
  AuditLogEntry,
  BerthSlot,
  ContainerRecord,
  ContainerSpecType,
  CustomsActionType,
  CustomsDocument,
  MarineWeather,
  PortAnnouncement,
  PortNotification,
  RoleProjectedContainer,
  SeaRouteCorridor,
  TariffInput,
  TerminalId,
  TerminalInfo,
  TugPilotLog,
  UserAccount,
  UserRole,
  Vessel,
  VesselStatus,
  VtsContact,
} from './types/port';
import { projectContainerForUser } from './utils/rbacLogic';
import {
  allocateBerthApi,
  demoLogin,
  dispatchOutboundVesselApi,
  dispatchTugApi,
  downloadAuthorizedCsv,
  fetchAdminOverview,
  fetchAgentWorkspace,
  fetchCustomsManifests,
  fetchImporterContainers,
  fetchPortalSnapshot,
  logSimulationControl,
  performCustomsAction,
  resetDemoDataApi,
  reviewUserAccount,
  settleImporterFees,
  submitAgentVessel,
  triggerSimulationTick,
  uploadAgentManifest,
  verifyGateOutPassApi,
} from './services/portApi';
import { ActiveAppView, AppTheme, TopBar } from './components/TopBar';
import { useLanguage } from './i18n/LanguageContext';
import { SidebarNav } from './components/SidebarNav';
import { OperationsControlBar } from './components/OperationsControlBar';
import { HeroSection } from './components/HeroSection';
import { TerminalsSection } from './components/TerminalsSection';
import { VesselScheduleSection } from './components/VesselScheduleSection';
import { ContainerTrackerSection } from './components/ContainerTrackerSection';
import { ReeferComplianceSection } from './components/ReeferComplianceSection';
import { TariffCalculatorSection } from './components/TariffCalculatorSection';
import { AnnouncementsCustomsSection } from './components/AnnouncementsCustomsSection';
import { SeaTrackingMapSection } from './components/SeaTrackingMapSection';
import { BerthManagementSection } from './components/BerthManagementSection';
import { AuthView } from './components/AuthView';
import { PortAdminDashboard } from './components/dashboards/PortAdminDashboard';
import { CustomsOfficerDashboard } from './components/dashboards/CustomsOfficerDashboard';
import { ShippingAgentDashboard } from './components/dashboards/ShippingAgentDashboard';
import {
  ImporterDashboard,
  PaymentChannel,
} from './components/dashboards/ImporterDashboard';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { PortSmartAssistantDrawer } from './components/PortSmartAssistantDrawer';
import { PrintableGateOutPassModal } from './components/PrintableGateOutPassModal';
import { GateScannerModal } from './components/GateScannerModal';
import { ResetDemoConfirmModal } from './components/ResetDemoConfirmModal';
import { Footer } from './components/Footer';
import LivingMaritimeBackground from './components/LivingMaritimeBackground';

const VALID_ROLES: UserRole[] = [
  'port_admin',
  'customs_officer',
  'shipping_agent',
  'importer',
  'visitor',
];

function createVisitorAccount(): UserAccount {
  return {
    id: 'public-visitor',
    email: '',
    fullNameAr: 'زائر — صلاحيات اطلاع عامة',
    organizationAr: 'اطلاع عام محدود (Public Read-Only)',
    role: 'visitor',
    status: 'approved',
    createdAtIso: new Date().toISOString(),
  };
}

function getInitialTheme(): AppTheme {
  if (typeof window === 'undefined') return 'dark';
  const saved = window.localStorage.getItem('aden_port_theme');
  return saved === 'light' ? 'light' : 'dark';
}

function getInitialView(): ActiveAppView {
  if (typeof window === 'undefined') return 'auth';
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') return 'portal';
  return 'auth';
}

export function App() {
  // Appearance & localization preferences (non-secret UI prefs only)
  const [theme, setTheme] = useState<AppTheme>(getInitialTheme);
  const { lang, dir, toggleLang } = useLanguage();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [bgMotionPaused, setBgMotionPaused] = useState(false);

  // Navigation & Auth (Bearer token kept strictly in React memory — NEVER in localStorage)
  const [activeView, setActiveView] = useState<ActiveAppView>(getInitialView);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [switchingRole, setSwitchingRole] = useState<UserRole | null>(null);

  // Core Operational Port State (pre-populated with authentic Aden dataset)
  const [weather, setWeather] = useState<MarineWeather>(ADEN_MARINE_WEATHER);
  const [terminals, setTerminals] = useState<TerminalInfo[]>(ADEN_TERMINALS);
  const [vessels, setVessels] = useState<Vessel[]>(INITIAL_VESSELS);
  const [containers, setContainers] = useState<RoleProjectedContainer[]>(() =>
    INITIAL_CONTAINERS.map((c) => projectContainerForUser(null, c))
  );
  const [berths, setBerths] = useState<BerthSlot[]>(INITIAL_BERTHS);
  const [tugLogs, setTugLogs] = useState<TugPilotLog[]>(INITIAL_TUG_LOGS);
  const [announcements, setAnnouncements] =
    useState<PortAnnouncement[]>(PORT_ANNOUNCEMENTS);
  const [documents, setDocuments] =
    useState<CustomsDocument[]>(CUSTOMS_DOCUMENTS);
  const [vtsContacts, setVtsContacts] = useState<VtsContact[]>(VTS_CONTACTS);
  const [notifications, setNotifications] = useState<PortNotification[]>([]);

  // Role-Scoped Workspace State
  const [adminUsers, setAdminUsers] = useState<UserAccount[]>([]);
  const [adminAuditLogs, setAdminAuditLogs] = useState<AuditLogEntry[]>([]);
  const [adminContainers, setAdminContainers] = useState<ContainerRecord[]>([]);
  const [customsContainers, setCustomsContainers] = useState<ContainerRecord[]>(
    []
  );
  const [agentVessels, setAgentVessels] = useState<Vessel[]>([]);
  const [agentContainers, setAgentContainers] = useState<ContainerRecord[]>([]);
  const [importerContainers, setImporterContainers] = useState<
    ContainerRecord[]
  >([]);

  // Drawers, Modals, and Notifications state
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState<Set<string>>(
    () => new Set()
  );
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [printPassContainer, setPrintPassContainer] =
    useState<ContainerRecord | null>(null);
  const [gateScannerOpen, setGateScannerOpen] = useState(false);
  const [gateScannerInitialCode, setGateScannerInitialCode] = useState<
    string | null
  >(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resettingDemo, setResettingDemo] = useState(false);
  const [systemBannerAr, setSystemBannerAr] = useState<string | null>(null);

  // Live Simulation Mode state
  const [simRunning, setSimRunning] = useState(false);
  const [simSpeed, setSimSpeed] = useState<1 | 2 | 5>(1);
  const [lastSimEventAr, setLastSimEventAr] = useState<string | null>(null);
  const simBusyRef = useRef(false);

  // Public Portal interactive filter states
  const [activeStatusTab, setActiveStatusTab] = useState<VesselStatus>('at_sea');
  const [selectedTerminal, setSelectedTerminal] = useState<TerminalId | 'all'>(
    'all'
  );
  const [trackerQuery, setTrackerQuery] = useState<string>('MSKU9043215');
  const [tariffInput, setTariffInput] = useState<TariffInput>({
    size: '40ft',
    cargoType: 'dry',
    storageDays: 10,
    includeXrayInspection: true,
    exchangeRateYer: 1650,
  });

  const isVisitor = currentUser?.role === 'visitor';
  const isPortAdmin = currentUser?.role === 'port_admin';

  // Sync Dark/Light class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem('aden_port_theme', theme);
  }, [theme]);

  // Load live server portal snapshot (server-enforced RBAC projection; never pass visitor token to privileged endpoints)
  const refreshPortal = useCallback(async (token: string | null) => {
    try {
      const snap = await fetchPortalSnapshot(token);
      setWeather(snap.weather);
      setTerminals(snap.terminals);
      setVessels(snap.vessels);
      setContainers(snap.containers);
      setBerths(snap.berths);
      setTugLogs(snap.tugLogs);
      setAnnouncements(snap.announcements);
      setDocuments(snap.documents);
      setVtsContacts(snap.vtsContacts);
      setNotifications(snap.notifications ?? []);
    } catch {
      // Fallback safely to pre-loaded static data if API is momentarily unavailable
    }
  }, []);

  // Load role-specific protected data
  const refreshRoleWorkspace = useCallback(
    async (token: string, user: UserAccount) => {
      if (user.role === 'visitor') {
        setAdminUsers([]);
        setAdminAuditLogs([]);
        setAdminContainers([]);
        setCustomsContainers([]);
        setAgentVessels([]);
        setAgentContainers([]);
        setImporterContainers([]);
        return;
      }
      try {
        if (user.role === 'port_admin') {
          const [overview, manifests] = await Promise.all([
            fetchAdminOverview(token),
            fetchCustomsManifests(token),
          ]);
          setAdminUsers(overview.users);
          setAdminAuditLogs(overview.auditLogs);
          setBerths(overview.berths);
          setTugLogs(overview.tugLogs);
          setAdminContainers(manifests.containers);
        } else if (user.role === 'customs_officer') {
          const data = await fetchCustomsManifests(token);
          setCustomsContainers(data.containers);
        } else if (user.role === 'shipping_agent') {
          const data = await fetchAgentWorkspace(token);
          setAgentVessels(data.vessels);
          setAgentContainers(data.containers);
        } else if (user.role === 'importer') {
          const data = await fetchImporterContainers(token);
          setImporterContainers(data.containers);
        }
      } catch {
        // Keep current workspace view intact
      }
    },
    []
  );

  // Initial mount: restore non-secret demo role session if present, else load public snapshot
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const savedDemoRole = window.localStorage.getItem(
      'aden_port_demo_role'
    ) as UserRole | null;

    if (
      params.get('autostart') !== '1' &&
      savedDemoRole &&
      VALID_ROLES.includes(savedDemoRole)
    ) {
      if (savedDemoRole === 'visitor') {
        const visitorUser = createVisitorAccount();
        setAuthToken(null);
        setCurrentUser(visitorUser);
        setActiveView('portal');
        void refreshPortal(null);
        return;
      }

      let cancelled = false;
      (async () => {
        try {
          const res = await demoLogin(savedDemoRole);
          if (cancelled) return;
          setAuthToken(res.token);
          setCurrentUser(res.user);
          setActiveView('dashboard');
          await Promise.all([
            refreshPortal(res.token),
            refreshRoleWorkspace(res.token, res.user),
          ]);
        } catch {
          window.localStorage.removeItem('aden_port_demo_role');
          if (!cancelled) void refreshPortal(null);
        }
      })();
      return () => {
        cancelled = true;
      };
    }

    void refreshPortal(null);
  }, [refreshPortal, refreshRoleWorkspace]);

  // Execute a single live simulation tick (strictly Port Admin only)
  const handleStepSimOnce = useCallback(async () => {
    if (!authToken || currentUser?.role !== 'port_admin') return;
    if (simBusyRef.current) return;
    simBusyRef.current = true;
    try {
      const res = await triggerSimulationTick(authToken, simSpeed);
      setVessels(res.vessels);
      if (res.notifications) {
        setNotifications(res.notifications);
      }
      if (res.auditLogs) {
        setAdminAuditLogs(res.auditLogs);
      }
      if (res.eventsAr && res.eventsAr.length > 0) {
        setLastSimEventAr(res.eventsAr[0]);
      }
    } catch {
      // Ignore transient tick errors
    } finally {
      simBusyRef.current = false;
    }
  }, [authToken, simSpeed, currentUser?.role]);

  // Toggle Play / Pause for Port-Admin-only vessel simulation & record in Audit Log
  const handleToggleSim = useCallback(() => {
    if (!authToken || currentUser?.role !== 'port_admin') return;
    setSimRunning((prev) => {
      const next = !prev;
      void logSimulationControl(authToken, next ? 'start' : 'pause', simSpeed)
        .then((res) => {
          setAdminAuditLogs(res.auditLogs);
          setLastSimEventAr(res.messageAr);
        })
        .catch(() => {
          // Keep UI responsive if audit sync fails transiently
        });
      return next;
    });
  }, [authToken, currentUser?.role, simSpeed]);

  // Trigger outbound berth departure for a currently berthed vessel (Port Admin only)
  const handleDepartVessel = useCallback(
    async (vesselId: string) => {
      if (!authToken || currentUser?.role !== 'port_admin') return;
      const res = await dispatchOutboundVesselApi(authToken, vesselId);
      setVessels(res.vessels);
      setBerths(res.berths);
      setAdminAuditLogs(res.auditLogs);
      setNotifications(res.notifications);
      setLastSimEventAr(res.eventAr);
    },
    [authToken, currentUser?.role]
  );

  // Continuous live simulation interval when active (strictly Port Admin only)
  useEffect(() => {
    if (!simRunning || currentUser?.role !== 'port_admin' || !authToken) return;
    const intervalId = window.setInterval(() => {
      void handleStepSimOnce();
    }, 2500);
    return () => window.clearInterval(intervalId);
  }, [simRunning, currentUser?.role, authToken, handleStepSimOnce]);

  const scrollToElement = (id: string) => {
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleNavigateView = (view: ActiveAppView, anchorId?: string) => {
    if (view === 'dashboard' && (!currentUser || currentUser.role === 'visitor')) {
      setActiveView('portal');
      scrollToElement('tracker');
      return;
    }
    setActiveView(view);
    if (anchorId) {
      scrollToElement(anchorId);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAuthSuccess = async (
    token: string,
    user: UserAccount,
    isDemoSwitch = false
  ) => {
    if (user.role !== 'port_admin') {
      setSimRunning(false);
      setLastSimEventAr(null);
    }
    setAuthToken(token);
    setCurrentUser(user);
    if (isDemoSwitch) {
      window.localStorage.setItem('aden_port_demo_role', user.role);
    } else {
      window.localStorage.removeItem('aden_port_demo_role');
    }
    setActiveView('dashboard');
    await Promise.all([
      refreshPortal(token),
      refreshRoleWorkspace(token, user),
    ]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Instant 1-Click Role Switcher (including public Visitor read-only mode)
  const handleQuickRoleSwitch = async (role: UserRole) => {
    setSwitchingRole(role);
    try {
      if (role !== 'port_admin') {
        setSimRunning(false);
        setLastSimEventAr(null);
      }

      if (role === 'visitor') {
        const visitorUser = createVisitorAccount();
        setAuthToken(null);
        setCurrentUser(visitorUser);
        setAdminUsers([]);
        setAdminAuditLogs([]);
        setAdminContainers([]);
        setCustomsContainers([]);
        setAgentVessels([]);
        setAgentContainers([]);
        setImporterContainers([]);
        setPrintPassContainer(null);
        setGateScannerOpen(false);
        setResetModalOpen(false);
        window.localStorage.setItem('aden_port_demo_role', 'visitor');
        setActiveView('portal');
        await refreshPortal(null);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const res = await demoLogin(role);
      setAuthToken(res.token);
      setCurrentUser(res.user);
      window.localStorage.setItem('aden_port_demo_role', role);
      if (activeView === 'auth') {
        setActiveView('dashboard');
      }
      await Promise.all([
        refreshPortal(res.token),
        refreshRoleWorkspace(res.token, res.user),
      ]);
    } catch {
      // Keep current session intact on error
    } finally {
      setSwitchingRole(null);
    }
  };

  const handleLogout = async () => {
    setSimRunning(false);
    setLastSimEventAr(null);
    setAuthToken(null);
    setCurrentUser(null);
    window.localStorage.removeItem('aden_port_demo_role');
    setAdminUsers([]);
    setAdminAuditLogs([]);
    setAdminContainers([]);
    setCustomsContainers([]);
    setAgentVessels([]);
    setAgentContainers([]);
    setImporterContainers([]);
    setPrintPassContainer(null);
    setActiveView('auth');
    await refreshPortal(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Role Actions (blocked for visitor)
  const handleReviewUser = async (
    userId: string,
    decision: 'approved' | 'rejected',
    reasonAr?: string
  ) => {
    if (!authToken || isVisitor) return;
    const res = await reviewUserAccount(authToken, userId, decision, reasonAr);
    setAdminUsers(res.users);
    setAdminAuditLogs(res.auditLogs);
    await refreshPortal(authToken);
  };

  const handleAllocateBerth = async (
    berthId: string,
    vesselId: string,
    assignedCranes: string[]
  ) => {
    if (!authToken || isVisitor) return;
    const res = await allocateBerthApi(
      authToken,
      berthId,
      vesselId,
      assignedCranes
    );
    setBerths(res.berths);
    setVessels(res.vessels);
    setAdminAuditLogs(res.auditLogs);
    await refreshPortal(authToken);
  };

  const handleDispatchTug = async (payload: {
    vesselId: string;
    tugboatNameAr: string;
    pilotNameAr: string;
    operationTypeAr: TugPilotLog['operationTypeAr'];
  }) => {
    if (!authToken || isVisitor) return;
    const res = await dispatchTugApi(authToken, payload);
    setTugLogs(res.tugLogs);
    setAdminAuditLogs(res.auditLogs);
    await refreshPortal(authToken);
  };

  const handleCustomsAction = async (
    containerNo: string,
    action: CustomsActionType,
    noteAr?: string
  ) => {
    if (!authToken || isVisitor) return;
    const res = await performCustomsAction(
      authToken,
      containerNo,
      action,
      noteAr
    );
    setCustomsContainers(res.containers);
    setAdminContainers(res.containers);
    if (res.auditLogs) {
      setAdminAuditLogs(res.auditLogs);
    }
    await refreshPortal(authToken);
  };

  const handleOpenGateScanner = useCallback(
    (initialCode?: string) => {
      if (isVisitor) return;
      setGateScannerInitialCode(initialCode ?? null);
      setGateScannerOpen(true);
    },
    [isVisitor]
  );

  const handleVerifyGatePass = useCallback(
    async (code: string) => {
      const res = await verifyGateOutPassApi(authToken, code);
      if (res.auditLogs) {
        setAdminAuditLogs(res.auditLogs);
      }
      return res.result;
    },
    [authToken]
  );

  const handleResetDemoData = useCallback(async () => {
    if (!authToken || !currentUser || isVisitor) return;
    setResettingDemo(true);
    try {
      const res = await resetDemoDataApi(authToken);
      setSimRunning(false);
      setLastSimEventAr(null);
      setPrintPassContainer(null);
      setReadNotifIds(new Set());
      await Promise.all([
        refreshPortal(authToken),
        refreshRoleWorkspace(authToken, currentUser),
      ]);
      setResetModalOpen(false);
      setSystemBannerAr(res.messageAr);
      window.setTimeout(() => {
        setSystemBannerAr((prev) => (prev === res.messageAr ? null : prev));
      }, 6000);
    } finally {
      setResettingDemo(false);
    }
  }, [authToken, currentUser, isVisitor, refreshPortal, refreshRoleWorkspace]);

  const handleSubmitAgentVessel = async (payload: {
    name: string;
    imo: string;
    shippingLine: string;
    originPortAr: string;
    terminalId: TerminalId;
    routeCorridor: SeaRouteCorridor;
    etaHours: number;
    speedKnots: number;
    draftMeters: number;
    cargoSummaryAr: string;
  }) => {
    if (!authToken || isVisitor) return;
    const res = await submitAgentVessel(authToken, payload);
    setAgentVessels(res.vessels);
    await refreshPortal(authToken);
  };

  const handleUploadAgentManifest = async (payload: {
    vesselId: string;
    containerNo: string;
    billOfLading: string;
    specType: ContainerSpecType;
    temperatureC?: number;
    grossWeightKg: number;
    hsCode: string;
    importerId: string;
    importerNameAr: string;
    cargoManifestAr: string;
    customsValueUsd: number;
  }) => {
    if (!authToken || isVisitor) return;
    const res = await uploadAgentManifest(authToken, payload);
    setAgentContainers(res.containers);
    await refreshPortal(authToken);
  };

  const handlePayImporterFees = async (
    containerNo: string,
    paymentChannel: PaymentChannel
  ) => {
    if (!authToken || isVisitor) return;
    const res = await settleImporterFees(authToken, containerNo, paymentChannel);
    setImporterContainers(res.containers);
    await refreshPortal(authToken);
  };

  const handleExportVesselsCsv = async () => {
    if (!authToken || isVisitor) return;
    try {
      await downloadAuthorizedCsv(
        authToken,
        '/api/export/vessels.csv',
        'aden-port-vessels.csv'
      );
    } catch {
      // Ignore unauthorized or network failure gracefully
    }
  };

  const handleExportManifestsCsv = async () => {
    if (!authToken || isVisitor) return;
    try {
      await downloadAuthorizedCsv(
        authToken,
        '/api/export/manifests.csv',
        'aden-port-manifests.csv'
      );
    } catch {
      // Ignore unauthorized or network failure gracefully
    }
  };

  const handleExportAuditLogCsv = async () => {
    if (!authToken || isVisitor) return;
    try {
      await downloadAuthorizedCsv(
        authToken,
        '/api/export/audit-log.csv',
        'aden-port-audit-log.csv'
      );
    } catch {
      // Ignore unauthorized or network failure gracefully
    }
  };

  // Public Portal Handlers
  const handleQuickContainerSearch = (query: string) => {
    setTrackerQuery(query);
    setActiveView('portal');
    scrollToElement('tracker');
  };

  const handleSelectTerminalFromCard = (terminalId: TerminalId) => {
    setSelectedTerminal(terminalId);
    if (terminalId === 'anchorage') {
      setActiveStatusTab('anchorage');
    } else {
      setActiveStatusTab('berthed');
    }
    scrollToElement('vessels');
  };

  const handleSendContainerToTariff = (params: {
    size: '20ft' | '40ft';
    cargoType: 'dry' | 'reefer';
    storageDays: number;
  }) => {
    setTariffInput((prev) => ({
      ...prev,
      size: params.size,
      cargoType: params.cargoType,
      storageDays: params.storageDays,
    }));
    scrollToElement('tariff');
  };

  const handleSelectNotification = (notif: PortNotification) => {
    setReadNotifIds((prev) => {
      const next = new Set(prev);
      next.add(notif.id);
      return next;
    });
    setNotificationsOpen(false);
    if (notif.targetContainerNo) {
      setTrackerQuery(notif.targetContainerNo);
    }
    const target = notif.targetView ?? 'portal';
    if (target === 'dashboard' && (!currentUser || isVisitor)) {
      setActiveView('portal');
      return;
    }
    setActiveView(target);
    if (target === 'portal' && notif.targetContainerNo) {
      scrollToElement('tracker');
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !readNotifIds.has(n.id)).length,
    [notifications, readNotifIds]
  );

  const kpiCounts = useMemo(
    () => ({
      berthed: vessels.filter((v) => v.status === 'berthed').length,
      atSea: vessels.filter((v) => v.status === 'at_sea').length,
      anchorage: vessels.filter((v) => v.status === 'anchorage').length,
      containersTotal: containers.length,
    }),
    [vessels, containers]
  );

  return (
    <div
      dir={dir}
      className="min-h-screen flex flex-col overflow-x-clip bg-transparent text-[#0F172A] dark:text-[#F8FAFC] transition-colors"
    >
      <LivingMaritimeBackground
        isDark={theme === 'dark'}
        isPaused={bgMotionPaused}
      />

      {/* Top Executive Glassmorphic Header */}
      <TopBar
        activeView={activeView}
        currentUser={currentUser}
        weather={weather}
        theme={theme}
        lang={lang}
        sidebarCollapsed={sidebarCollapsed}
        unreadNotificationsCount={unreadNotificationsCount}
        switchingRole={switchingRole}
        bgMotionPaused={bgMotionPaused}
        onToggleBgMotion={() => setBgMotionPaused((prev) => !prev)}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
        }
        onToggleLang={toggleLang}
        onToggleSidebarCollapsed={() => setSidebarCollapsed((prev) => !prev)}
        onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
        onOpenNotifications={() => setNotificationsOpen(true)}
        onOpenAssistant={() => setAssistantOpen(true)}
        onQuickRoleSwitch={(role) => void handleQuickRoleSwitch(role)}
        onNavigateView={handleNavigateView}
        onLogout={() => void handleLogout()}
      />

      {/* Executive App Shell: Sidebar + Main Workspace */}
      <div className="flex flex-1 min-w-0">
        <SidebarNav
          activeView={activeView}
          currentUser={currentUser}
          collapsed={sidebarCollapsed}
          mobileOpen={mobileSidebarOpen}
          lang={lang}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onNavigateView={handleNavigateView}
          onOpenAssistant={() => setAssistantOpen(true)}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          {/* Always-accessible Instant 1-Click Role Switcher, Gate Scanner, Reset Demo & Port-Admin-Only Live Simulation Strip */}
          {currentUser && (
            <OperationsControlBar
              currentUser={currentUser}
              lang={lang}
              switchingRole={switchingRole}
              simRunning={simRunning}
              simSpeed={simSpeed}
              lastSimEventAr={lastSimEventAr}
              systemBannerAr={systemBannerAr}
              onQuickRoleSwitch={(role) => void handleQuickRoleSwitch(role)}
              onToggleSim={handleToggleSim}
              onChangeSimSpeed={setSimSpeed}
              onStepSimOnce={() => void handleStepSimOnce()}
              onOpenGateScanner={() => handleOpenGateScanner()}
              onRequestResetDemo={() => setResetModalOpen(true)}
            />
          )}

          {/* Visitor Read-Only CTA Banner: Sign In or Request New Commercial Account */}
          {isVisitor && (
            <div
              role="region"
              aria-label={lang === 'ar' ? 'تنبيه وضع الزائر' : 'Visitor mode notice'}
              className="bg-sky-500/10 dark:bg-sky-950/50 border-b border-sky-400/25 px-4 sm:px-6 py-2.5 backdrop-blur-sm"
            >
              <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="font-bold text-sky-900 dark:text-sky-200">
                  {lang === 'ar'
                    ? 'زائر — صلاحيات اطلاع عامة: يمكنك استعراض المحطات، مواعيد السفن، تتبع الحاويات الأساسي، حاسبة الرسوم التقديرية، ودليل المحظورات. للحصول على الخدمات التشغيلية الكاملة، سجّل الدخول أو قدّم طلب حساب تجاري جديد.'
                    : 'Visitor — Public Read-Only Access: Browse terminals, public schedules, basic container status, tariff estimator, and prohibited goods directory. Sign in or submit a new commercial account request for full operational access.'}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveView('auth')}
                    className="px-3 py-1.5 rounded-lg bg-[#D4AF37] hover:bg-[#C99A3B] text-[#061121] font-display font-bold transition-colors cursor-pointer"
                  >
                    {lang === 'ar'
                      ? 'تسجيل الدخول / طلب حساب تجاري جديد'
                      : 'Sign In / Request Commercial Account'}
                  </button>
                </div>
              </div>
            </div>
          )}

          <main className="flex-1 min-w-0">
            {activeView === 'portal' && (
              <>
                <HeroSection
                  weather={weather}
                  kpiCounts={kpiCounts}
                  onQuickSearch={handleQuickContainerSearch}
                />

                <TerminalsSection
                  terminals={terminals}
                  vessels={vessels}
                  activeTerminalFilter={selectedTerminal}
                  onSelectTerminal={handleSelectTerminalFromCard}
                />

                <VesselScheduleSection
                  vessels={vessels}
                  containers={containers}
                  terminals={terminals}
                  activeStatusTab={activeStatusTab}
                  onStatusTabChange={setActiveStatusTab}
                  selectedTerminal={selectedTerminal}
                  onTerminalChange={setSelectedTerminal}
                  onTrackContainer={handleQuickContainerSearch}
                  onExportVesselsCsv={
                    currentUser &&
                    !isVisitor &&
                    (currentUser.role === 'port_admin' ||
                      currentUser.role === 'customs_officer' ||
                      currentUser.role === 'shipping_agent')
                      ? () => void handleExportVesselsCsv()
                      : undefined
                  }
                />

                <ContainerTrackerSection
                  containers={containers}
                  searchQuery={trackerQuery}
                  onSearchQueryChange={setTrackerQuery}
                  currentUser={currentUser}
                  onOpenAuth={() => setActiveView('auth')}
                  onOpenDashboard={() => handleNavigateView('dashboard')}
                  onSendToTariff={handleSendContainerToTariff}
                />

                <ReeferComplianceSection
                  containers={containers}
                  onTrackContainer={handleQuickContainerSearch}
                />

                <TariffCalculatorSection
                  tariffInput={tariffInput}
                  onChangeTariffInput={setTariffInput}
                />

                <AnnouncementsCustomsSection
                  announcements={announcements}
                  documents={documents}
                  vtsContacts={vtsContacts}
                />
              </>
            )}

            {activeView === 'sea_map' && (
              <SeaTrackingMapSection
                vessels={vessels}
                containers={containers}
                currentUser={currentUser}
                simRunning={isPortAdmin ? simRunning : false}
                simSpeed={simSpeed}
                onToggleSim={handleToggleSim}
                onChangeSimSpeed={setSimSpeed}
                onStepSimOnce={() => void handleStepSimOnce()}
                onOpenAuth={() => setActiveView('auth')}
                onCustomsFlagXray={
                  !isVisitor && currentUser?.role === 'customs_officer'
                    ? (containerNo) =>
                        void handleCustomsAction(containerNo, 'flag_xray')
                    : undefined
                }
              />
            )}

            {activeView === 'berths' && (
              <BerthManagementSection
                berths={berths}
                vessels={vessels}
                tugLogs={tugLogs}
                canManage={!isVisitor && isPortAdmin}
                onAllocateBerth={
                  !isVisitor && isPortAdmin ? handleAllocateBerth : undefined
                }
                onDispatchTug={
                  !isVisitor && isPortAdmin ? handleDispatchTug : undefined
                }
              />
            )}

            {activeView === 'auth' && (
              <AuthView
                onAuthSuccess={handleAuthSuccess}
                onBrowsePublicPortal={() => handleNavigateView('portal')}
              />
            )}

            {activeView === 'dashboard' && currentUser && !isVisitor && (
              <>
                {currentUser.role === 'port_admin' && (
                  <PortAdminDashboard
                    currentUser={currentUser}
                    users={adminUsers}
                    auditLogs={adminAuditLogs}
                    berths={berths}
                    vessels={vessels}
                    containers={adminContainers}
                    tugLogs={tugLogs}
                    onReviewUser={handleReviewUser}
                    onAllocateBerth={handleAllocateBerth}
                    onDispatchTug={handleDispatchTug}
                    onCustomsAction={handleCustomsAction}
                    onOpenPrintPass={setPrintPassContainer}
                    onOpenGateScanner={handleOpenGateScanner}
                    onExportVesselsCsv={() => void handleExportVesselsCsv()}
                    onExportManifestsCsv={() => void handleExportManifestsCsv()}
                    onExportAuditLogCsv={() => void handleExportAuditLogCsv()}
                    onRequestResetDemo={() => setResetModalOpen(true)}
                    tariffInput={tariffInput}
                    onChangeTariffInput={setTariffInput}
                    simRunning={simRunning}
                    simSpeed={simSpeed}
                    lastSimEventAr={lastSimEventAr}
                    onToggleSim={handleToggleSim}
                    onChangeSimSpeed={setSimSpeed}
                    onStepSimOnce={() => void handleStepSimOnce()}
                    onDepartVessel={handleDepartVessel}
                  />
                )}

                {currentUser.role === 'customs_officer' && (
                  <CustomsOfficerDashboard
                    currentUser={currentUser}
                    containers={customsContainers}
                    onCustomsAction={handleCustomsAction}
                    onOpenPrintPass={setPrintPassContainer}
                    onOpenGateScanner={handleOpenGateScanner}
                    onExportVesselsCsv={() => void handleExportVesselsCsv()}
                    onExportManifestsCsv={() => void handleExportManifestsCsv()}
                  />
                )}

                {currentUser.role === 'shipping_agent' && (
                  <ShippingAgentDashboard
                    currentUser={currentUser}
                    vessels={agentVessels}
                    containers={agentContainers}
                    onSubmitVessel={handleSubmitAgentVessel}
                    onUploadManifest={handleUploadAgentManifest}
                    onExportVesselsCsv={() => void handleExportVesselsCsv()}
                    onExportManifestsCsv={() => void handleExportManifestsCsv()}
                  />
                )}

                {currentUser.role === 'importer' && (
                  <ImporterDashboard
                    currentUser={currentUser}
                    containers={importerContainers}
                    onPayFees={handlePayImporterFees}
                    onOpenPrintPass={setPrintPassContainer}
                    onOpenGateScanner={handleOpenGateScanner}
                    onExportManifestsCsv={() => void handleExportManifestsCsv()}
                  />
                )}
              </>
            )}
          </main>

          <Footer />
        </div>
      </div>

      {/* Slide-Over Notifications Drawer */}
      <NotificationsDrawer
        isOpen={notificationsOpen}
        notifications={notifications}
        readIds={readNotifIds}
        onMarkAllRead={() =>
          setReadNotifIds(new Set(notifications.map((n) => n.id)))
        }
        onSelectNotification={handleSelectNotification}
        onClose={() => setNotificationsOpen(false)}
      />

      {/* Slide-Over Data-Grounded Smart Port Assistant Drawer & Floating Launcher */}
      <PortSmartAssistantDrawer
        isOpen={assistantOpen}
        vessels={vessels}
        containers={containers}
        berths={berths}
        currentUser={currentUser}
        onOpen={() => setAssistantOpen(true)}
        onClose={() => setAssistantOpen(false)}
        onNavigateView={(view) => handleNavigateView(view)}
        onTrackContainer={handleQuickContainerSearch}
        onCalculateTariff={(params) => {
          setActiveView('portal');
          handleSendContainerToTariff(params);
        }}
      />

      {/* Official Printable Gate-Out Pass Modal with Scannable SVG QR */}
      <PrintableGateOutPassModal
        container={isVisitor ? null : printPassContainer}
        onClose={() => setPrintPassContainer(null)}
        onOpenGateScanner={(code) => handleOpenGateScanner(code)}
      />

      {/* Interactive Gate-Out QR / Pass Verification Simulator Modal */}
      <GateScannerModal
        isOpen={!isVisitor && gateScannerOpen}
        initialCode={gateScannerInitialCode}
        containers={containers}
        onVerifyCode={handleVerifyGatePass}
        onClose={() => {
          setGateScannerOpen(false);
          setGateScannerInitialCode(null);
        }}
      />

      {/* Safe Demo Data Reset Confirmation Modal */}
      <ResetDemoConfirmModal
        isOpen={!isVisitor && resetModalOpen}
        resetting={resettingDemo}
        onConfirm={handleResetDemoData}
        onClose={() => setResetModalOpen(false)}
      />
    </div>
  );
}

export default App;