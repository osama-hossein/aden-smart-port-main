import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Download,
  FileCheck,
  Lock,
  Printer,
  QrCode,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  AuditLogEntry,
  BerthSlot,
  ContainerRecord,
  CustomsActionType,
  TariffInput,
  TugPilotLog,
  UserAccount,
  Vessel,
} from '../../types/port';
import { evaluateGateOutEligibility } from '../../utils/customsGateLogic';
import { BerthManagementSection } from '../BerthManagementSection';
import { PortAdminVesselSimulatorPanel } from '../PortAdminVesselSimulatorPanel';
import { TariffCalculatorSection } from '../TariffCalculatorSection';

interface PortAdminDashboardProps {
  currentUser: UserAccount;
  users: UserAccount[];
  auditLogs: AuditLogEntry[];
  berths: BerthSlot[];
  vessels: Vessel[];
  containers: ContainerRecord[];
  tugLogs: TugPilotLog[];
  onReviewUser: (
    userId: string,
    decision: 'approved' | 'rejected',
    reasonAr?: string
  ) => Promise<void>;
  onAllocateBerth: (
    berthId: string,
    vesselId: string,
    assignedCranes: string[]
  ) => Promise<void>;
  onDispatchTug: (payload: {
    vesselId: string;
    tugboatNameAr: string;
    pilotNameAr: string;
    operationTypeAr: TugPilotLog['operationTypeAr'];
  }) => Promise<void>;
  onCustomsAction?: (
    containerNo: string,
    action: CustomsActionType,
    noteAr?: string
  ) => Promise<void>;
  onOpenPrintPass?: (container: ContainerRecord) => void;
  onOpenGateScanner?: (code?: string) => void;
  onExportVesselsCsv?: () => void;
  onExportManifestsCsv?: () => void;
  onExportAuditLogCsv?: () => void;
  onRequestResetDemo?: () => void;
  tariffInput: TariffInput;
  onChangeTariffInput: (next: TariffInput) => void;
  simRunning: boolean;
  simSpeed: 1 | 2 | 5;
  lastSimEventAr: string | null;
  onToggleSim: () => void;
  onChangeSimSpeed: (speed: 1 | 2 | 5) => void;
  onStepSimOnce: () => void;
  onDepartVessel: (vesselId: string) => Promise<void>;
}

export function PortAdminDashboard({
  currentUser,
  users,
  auditLogs,
  berths,
  vessels,
  containers,
  tugLogs,
  onReviewUser,
  onAllocateBerth,
  onDispatchTug,
  onCustomsAction,
  onOpenPrintPass,
  onOpenGateScanner,
  onExportVesselsCsv,
  onExportManifestsCsv,
  onExportAuditLogCsv,
  onRequestResetDemo,
  tariffInput,
  onChangeTariffInput,
  simRunning,
  simSpeed,
  lastSimEventAr,
  onToggleSim,
  onChangeSimSpeed,
  onStepSimOnce,
  onDepartVessel,
}: PortAdminDashboardProps) {
  const { t, tx, isAr, formatDateTime, formatRole, formatCustomsStatus } =
    useLanguage();
  const [subTab, setSubTab] = useState<
    'approvals' | 'simulator' | 'berths' | 'passes' | 'tariffs' | 'audit'
  >('approvals');
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [busyContainerNo, setBusyContainerNo] = useState<string | null>(null);
  const [passFeedback, setPassFeedback] = useState<string | null>(null);
  const [auditFilter, setAuditFilter] = useState<string>('all');

  const pendingUsers = useMemo(
    () => users.filter((u) => u.status === 'pending'),
    [users]
  );

  const eligibleContainersCount = useMemo(
    () => containers.filter((c) => evaluateGateOutEligibility(c).eligible).length,
    [containers]
  );

  const filteredAuditLogs = useMemo(() => {
    if (auditFilter === 'all') return auditLogs;
    return auditLogs.filter((entry) => entry.actionType === auditFilter);
  }, [auditLogs, auditFilter]);

  const occupiedBerths = berths.filter((b) => b.status === 'occupied').length;

  const handleAdminCustomsAction = async (
    containerNo: string,
    action: CustomsActionType
  ) => {
    if (!onCustomsAction) return;
    setBusyContainerNo(containerNo);
    setPassFeedback(null);
    try {
      await onCustomsAction(containerNo, action);
      setPassFeedback(
        t(
          `تم تحديث حالة التفتيش وتصريح الخروج للحاوية ${containerNo} وتوثيق القيد في سجل التدقيق.`,
          `Inspection and Gate-Out status updated for container ${containerNo} and recorded in the audit log.`
        )
      );
    } catch (err) {
      setPassFeedback(
        err instanceof Error
          ? tx(err.message)
          : t('تعذر تنفيذ الإجراء المطلوب.', 'Unable to execute action.')
      );
    } finally {
      setBusyContainerNo(null);
    }
  };

  const handleDecision = async (
    userId: string,
    decision: 'approved' | 'rejected'
  ) => {
    setBusyUserId(userId);
    try {
      await onReviewUser(
        userId,
        decision,
        decision === 'rejected' ? 'عدم مطابقة السجل التجاري المرفق' : undefined
      );
    } finally {
      setBusyUserId(null);
    }
  };

  const fullDateOpts: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };

  return (
    <div className="bg-[#F8FAFC] dark:bg-[#061121] min-h-[75vh]">
      {/* Executive Header */}
      <div className="bg-[#0A192F] text-white border-b border-teal-300/15">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#DFB55B] mb-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {t(
                    'لوحة مدير الميناء والعمليات العليا — صلاحية كاملة',
                    'Port Operations Admin Dashboard — Full Authority'
                  )}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">
                {t(
                  'مركز قيادة عمليات ميناء عدن والرقابة الإدارية',
                  'Port of Aden Operations Command & Governance Center'
                )}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {tx(currentUser.fullNameAr)} · {tx(currentUser.organizationAr)}
              </p>
            </div>

            <div className="flex flex-col items-start lg:items-end gap-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 text-xs border-t lg:border-t-0 pt-4 lg:pt-0 border-white/10">
                <div>
                  <div className="text-slate-400">
                    {t('طلبات الحسابات المعلقة', 'Pending Accounts')}
                  </div>
                  <div className="font-mono-num text-2xl font-bold text-[#DFB55B] mt-0.5">
                    {pendingUsers.length}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">
                    {t('إشغال الأرصفة', 'Berth Occupancy')}
                  </div>
                  <div className="font-mono-num text-2xl font-bold text-white mt-0.5">
                    {occupiedBerths}/{berths.length}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">
                    {t('أوامر القطر والإرشاد', 'Tug & Pilotage Logs')}
                  </div>
                  <div className="font-mono-num text-2xl font-bold text-teal-300 mt-0.5">
                    {tugLogs.length}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">
                    {t('قيود سجل التدقيق', 'Audit Log Entries')}
                  </div>
                  <div className="font-mono-num text-2xl font-bold text-white mt-0.5">
                    {auditLogs.length}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onOpenGateScanner && (
                  <button
                    type="button"
                    onClick={() => onOpenGateScanner()}
                    data-testid="admin-open-gate-scanner-btn"
                    className="px-3 py-1.5 rounded-lg bg-[#D4AF37] hover:bg-[#DFB55B] text-[#061121] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>{t('محاكي بوابة الخروج', 'Gate Scanner')}</span>
                  </button>
                )}
                {onExportVesselsCsv && (
                  <button
                    type="button"
                    onClick={onExportVesselsCsv}
                    data-testid="export-vessels-csv-btn"
                    className="px-3 py-1.5 rounded-lg border border-teal-300/25 bg-[#112240] hover:border-[#DFB55B] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#DFB55B]" />
                    <span>
                      {t('تصدير جدول السفن CSV', 'Export Vessels CSV')}
                    </span>
                  </button>
                )}
                {onExportManifestsCsv && (
                  <button
                    type="button"
                    onClick={onExportManifestsCsv}
                    data-testid="export-manifests-csv-btn"
                    className="px-3 py-1.5 rounded-lg border border-teal-300/25 bg-[#112240] hover:border-[#DFB55B] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-teal-300" />
                    <span>
                      {t('تصدير المانيفست CSV', 'Export Manifests CSV')}
                    </span>
                  </button>
                )}
                {onExportAuditLogCsv && (
                  <button
                    type="button"
                    onClick={onExportAuditLogCsv}
                    data-testid="export-audit-log-header-csv-btn"
                    className="px-3 py-1.5 rounded-lg border border-teal-300/25 bg-[#112240] hover:border-[#DFB55B] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-300" />
                    <span>
                      {t('تصدير سجل التدقيق CSV', 'Export Audit Log CSV')}
                    </span>
                  </button>
                )}
                {onRequestResetDemo && (
                  <button
                    type="button"
                    onClick={onRequestResetDemo}
                    className="px-3 py-1.5 rounded-lg border border-red-400/35 bg-red-950/35 hover:bg-red-900/50 text-xs font-semibold text-red-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t('إعادة ضبط العرض', 'Reset Demo')}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Sub-navigation Tabs */}
          <div
            role="tablist"
            aria-label={t(
              'أقسام لوحة مدير الميناء',
              'Port Admin Dashboard Sections'
            )}
            className="mt-7 flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'approvals'}
              onClick={() => setSubTab('approvals')}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'approvals'
                  ? 'bg-[#D4AF37] text-[#061121]'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              {t(
                `اعتماد الحسابات التجارية (${pendingUsers.length} معلق)`,
                `Commercial Account Approvals (${pendingUsers.length} Pending)`
              )}
            </button>
            <button
              type="button"
              role="tab"
              data-testid="admin-tab-simulator"
              aria-selected={subTab === 'simulator'}
              onClick={() => setSubTab('simulator')}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'simulator'
                  ? 'bg-[#D4AF37] text-[#061121]'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              {t(
                'محاكاة السفن (القادمة والمغادرة)',
                'Vessel Simulator (Inbound & Outbound)'
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'berths'}
              onClick={() => setSubTab('berths')}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'berths'
                  ? 'bg-[#D4AF37] text-[#061121]'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              {t(
                'تخصيص الأرصفة والقاطرات (ACT · المعلا · البريقة)',
                "Berth & Tug Dispatch (ACT · Ma'alla · Oil Harbor)"
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'passes'}
              onClick={() => setSubTab('passes')}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'passes'
                  ? 'bg-[#D4AF37] text-[#061121]'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              {t(
                `التفتيش وتصاريح الخروج (${eligibleContainersCount} مؤهل)`,
                `Inspection & Gate-Out (${eligibleContainersCount} Eligible)`
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'tariffs'}
              onClick={() => setSubTab('tariffs')}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'tariffs'
                  ? 'bg-[#D4AF37] text-[#061121]'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              {t('التعرفة والأرضيات (Tariffs)', 'Port Tariffs & Storage')}
            </button>
            <button
              type="button"
              role="tab"
              data-testid="admin-tab-audit"
              aria-selected={subTab === 'audit'}
              onClick={() => setSubTab('audit')}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'audit'
                  ? 'bg-[#D4AF37] text-[#061121]'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              {t(
                `سجل الرقابة والتدقيق (${auditLogs.length})`,
                `Immutable Audit Log (${auditLogs.length})`
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Tab 1: Pending & Registered Accounts Review */}
      {subTab === 'approvals' && (
        <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0A192F] dark:text-slate-100 flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#0F766E] dark:text-[#14B8A6]" />
                <span>
                  {t(
                    'إدارة الحسابات واعتماد طلبات التجار والوكلاء الملاحيين',
                    'Account Governance & Commercial Registration Review'
                  )}
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                {t(
                  'تخضع جميع الحسابات التجارية الخارجية للمراجعة الصارمة قبل تفعيل صلاحية الدخول.',
                  'All external commercial registrations undergo strict review before portal access is activated.'
                )}
              </p>
            </div>
          </div>

          <div className="maritime-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse min-w-[880px] text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#061121]/80 border-b border-slate-200 dark:border-teal-300/15 text-xs font-bold text-slate-600 dark:text-slate-300">
                    <th className="py-3.5 px-4">
                      {t('صاحب الطلب / البريد', 'Applicant / Email')}
                    </th>
                    <th className="py-3.5 px-4">
                      {t('الجهة التجارية والسجل', 'Organization & Reg. No.')}
                    </th>
                    <th className="py-3.5 px-4">
                      {t('الدور المطلوب', 'Requested Role')}
                    </th>
                    <th className="py-3.5 px-4">{t('الحالة', 'Status')}</th>
                    <th className="py-3.5 px-4">
                      {t('تاريخ التسجيل', 'Registered At')}
                    </th>
                    <th className="py-3.5 px-4 text-center">
                      {t('قرار الإدارة', 'Admin Decision')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-teal-300/10">
                  {users.map((u) => (
                    <tr
                      key={u.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03]"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-display font-bold text-[#0A192F] dark:text-slate-100">
                          {tx(u.fullNameAr)}
                        </div>
                        <div className="font-mono-num text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {u.email}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {tx(u.organizationAr)}
                        </div>
                        {u.commercialRegNo && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {t('سجل تجاري:', 'Commercial Reg:')}{' '}
                            <span className="font-mono-num font-semibold text-slate-700 dark:text-slate-200">
                              {u.commercialRegNo}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-[#0A192F] dark:text-slate-200">
                        {formatRole(u.role)}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-bold">
                        {u.status === 'approved' ? (
                          <span className="text-[#0F766E] dark:text-emerald-400">
                            {t('معتمد ونشط', 'Approved & Active')}
                          </span>
                        ) : u.status === 'pending' ? (
                          <span className="text-amber-700 dark:text-amber-300">
                            {t('قيد المراجعة (Pending)', 'Pending Review')}
                          </span>
                        ) : (
                          <span className="text-red-700 dark:text-red-400">
                            {t('مرفوض', 'Rejected')}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatDateTime(u.createdAtIso, fullDateOpts)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {u.status === 'pending' ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyUserId === u.id}
                              onClick={() => handleDecision(u.id, 'approved')}
                              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{t('اعتماد الحساب', 'Approve')}</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyUserId === u.id}
                              onClick={() => handleDecision(u.id, 'rejected')}
                              className="px-3 py-1.5 text-xs font-bold rounded-lg border border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/10 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{t('رفض', 'Reject')}</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            {u.reviewedByAr
                              ? t(
                                  `بواسطة ${u.reviewedByAr}`,
                                  `By ${tx(u.reviewedByAr)}`
                                )
                              : t('مكتمل', 'Completed')}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Tab 1b: Port-Admin-Only Inbound & Outbound Vessel Simulator */}
      {subTab === 'simulator' && (
        <PortAdminVesselSimulatorPanel
          vessels={vessels}
          simRunning={simRunning}
          simSpeed={simSpeed}
          lastSimEventAr={lastSimEventAr}
          onToggleSim={onToggleSim}
          onChangeSimSpeed={onChangeSimSpeed}
          onStepSimOnce={onStepSimOnce}
          onDepartVessel={onDepartVessel}
        />
      )}

      {/* Tab 2: Berth & Tugboat Management */}
      {subTab === 'berths' && (
        <BerthManagementSection
          berths={berths}
          vessels={vessels}
          tugLogs={tugLogs}
          canManage={true}
          onAllocateBerth={onAllocateBerth}
          onDispatchTug={onDispatchTug}
        />
      )}

      {/* Tab 3: Multi-Stage Inspection & Gate-Out Passes Oversight */}
      {subTab === 'passes' && (
        <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0A192F] dark:text-slate-100 flex items-center gap-2">
                <Printer className="w-5 h-5 text-[#0F766E] dark:text-[#DFB55B]" />
                <span>
                  {t(
                    'الرقابة على التفتيش الجمركي وأهلية تصاريح الخروج (Gate-Out)',
                    'Customs Inspection Oversight & Gate-Out Eligibility'
                  )}
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                {t(
                  'لا يُصدر تصريح خروج صالح إلا بعد استيفاء الفسح الجمركي وسداد الرسوم المينائية إلكترونياً.',
                  'A valid Gate-Out pass requires both Customs Clearance approval and electronic port fee settlement.'
                )}
              </p>
            </div>
            {onOpenGateScanner && (
              <button
                type="button"
                onClick={() => onOpenGateScanner()}
                className="px-4 py-2 rounded-lg bg-[#0A192F] dark:bg-[#D4AF37] text-white dark:text-[#061121] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
              >
                <QrCode className="w-4 h-4" />
                <span>
                  {t('فتح محاكي التحقق عند البوابة', 'Open Gate Scanner')}
                </span>
              </button>
            )}
          </div>

          {passFeedback && (
            <div
              role="status"
              className="p-3.5 rounded-lg bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-500/30 text-xs sm:text-sm font-semibold text-teal-900 dark:text-teal-200"
            >
              {tx(passFeedback)}
            </div>
          )}

          <div className="maritime-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse min-w-[980px] text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#061121]/80 border-b border-slate-200 dark:border-teal-300/15 text-xs font-bold text-slate-600 dark:text-slate-300">
                    <th className="py-3.5 px-4">
                      {t('الحاوية / التصريح', 'Container / Permit')}
                    </th>
                    <th className="py-3.5 px-4">{t('المستورد', 'Importer')}</th>
                    <th className="py-3.5 px-4">
                      {t('السفينة والمحطة', 'Vessel & Terminal')}
                    </th>
                    <th className="py-3.5 px-4">
                      {t(
                        'الحالة الجمركية والسداد والأهلية',
                        'Inspection, Payment & Eligibility'
                      )}
                    </th>
                    <th className="py-3.5 px-4 text-center">
                      {t('إجراءات الإدارة والبوابة', 'Admin & Gate Actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-teal-300/10">
                  {containers.map((c) => {
                    const eligibility = evaluateGateOutEligibility(c);
                    return (
                      <tr
                        key={c.containerNo}
                        className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03] align-top"
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-mono-num font-bold text-[#0A192F] dark:text-slate-100">
                            {c.containerNo}
                          </div>
                          {c.gateOutPermitNo && (
                            <div className="font-mono-num text-xs text-[#0F766E] dark:text-[#14B8A6]">
                              {c.gateOutPermitNo}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 max-w-[200px]">
                          <div>{tx(c.importerNameAr)}</div>
                          {(c.inspectorNoteAr || c.xrayNoteAr) && (
                            <div className="text-[11px] font-normal text-amber-800 dark:text-amber-300 mt-1">
                              {t('ملاحظة:', 'Note:')}{' '}
                              {tx(c.inspectorNoteAr ?? c.xrayNoteAr)}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                          <div className="font-semibold text-[#0A192F] dark:text-slate-100">
                            {c.vesselName}
                          </div>
                          <div>{tx(c.terminalNameAr)}</div>
                        </td>
                        <td className="py-3.5 px-4 text-xs space-y-1">
                          <div className="font-bold text-[#0A192F] dark:text-slate-100">
                            {formatCustomsStatus(c.customsStatus)}
                          </div>
                          <div>
                            {c.feesPaid ? (
                              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                                {t('الرسوم مسددة', 'Fees Paid')}{' '}
                                {c.paymentReceiptNo
                                  ? `(${c.paymentReceiptNo})`
                                  : ''}
                              </span>
                            ) : (
                              <span className="font-semibold text-amber-700 dark:text-amber-300">
                                {t('الرسوم غير مسددة', 'Fees Unpaid')}
                              </span>
                            )}
                          </div>
                          {!eligibility.eligible && (
                            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {isAr
                                  ? eligibility.blockingReasonAr
                                  : eligibility.blockingReasonEn}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex flex-wrap items-center justify-center gap-1.5">
                            {onCustomsAction &&
                              c.customsStatus !== 'gate_out_issued' && (
                                <>
                                  {!c.xrayFlagged && (
                                    <button
                                      type="button"
                                      disabled={busyContainerNo === c.containerNo}
                                      onClick={() =>
                                        void handleAdminCustomsAction(
                                          c.containerNo,
                                          'flag_xray'
                                        )
                                      }
                                      className="px-2 py-1 rounded border border-amber-400 dark:border-amber-500/40 text-[11px] font-bold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                    >
                                      <ShieldAlert className="w-3 h-3" />
                                      <span>{t('أشعة', 'X-Ray')}</span>
                                    </button>
                                  )}
                                  {!c.physicalInspectionRequired &&
                                    c.customsStatus !== 'physical_inspection' && (
                                      <button
                                        type="button"
                                        disabled={
                                          busyContainerNo === c.containerNo
                                        }
                                        onClick={() =>
                                          void handleAdminCustomsAction(
                                            c.containerNo,
                                            'flag_physical_inspection'
                                          )
                                        }
                                        className="px-2 py-1 rounded border border-orange-400 dark:border-orange-500/40 text-[11px] font-bold text-orange-800 dark:text-orange-300 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                      >
                                        <Wrench className="w-3 h-3" />
                                        <span>{t('معاينة', 'Physical')}</span>
                                      </button>
                                    )}
                                  {c.customsStatus !== 'cleared' && (
                                    <button
                                      type="button"
                                      disabled={busyContainerNo === c.containerNo}
                                      onClick={() =>
                                        void handleAdminCustomsAction(
                                          c.containerNo,
                                          'approve_clearance'
                                        )
                                      }
                                      className="px-2 py-1 rounded bg-[#0D9488] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                    >
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>{t('فسح', 'Clear')}</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={
                                      busyContainerNo === c.containerNo ||
                                      !eligibility.eligible
                                    }
                                    onClick={() =>
                                      void handleAdminCustomsAction(
                                        c.containerNo,
                                        'issue_gate_out'
                                      )
                                    }
                                    className="px-2 py-1 rounded bg-[#0A192F] dark:bg-[#D4AF37] text-white dark:text-[#061121] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                  >
                                    <FileCheck className="w-3 h-3" />
                                    <span>{t('تصريح خروج', 'Gate-Out')}</span>
                                  </button>
                                </>
                              )}

                            {onOpenPrintPass &&
                              eligibility.eligible &&
                              c.customsStatus === 'gate_out_issued' && (
                                <button
                                  type="button"
                                  onClick={() => onOpenPrintPass(c)}
                                  className="px-2.5 py-1 rounded bg-[#0A192F] dark:bg-[#D4AF37] text-white dark:text-[#061121] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer hover:opacity-90"
                                >
                                  <Printer className="w-3 h-3" />
                                  <span>{t('طباعة', 'Print')}</span>
                                </button>
                              )}

                            {onOpenGateScanner && (
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenGateScanner(
                                    c.gateOutPermitNo ?? c.containerNo
                                  )
                                }
                                className="px-2 py-1 rounded border border-slate-300 dark:border-teal-300/20 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-[#0D9488] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <QrCode className="w-3 h-3 text-[#0D9488]" />
                                <span>{t('تحقق', 'Scan')}</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Tab 4: Tariffs & Port Charges */}
      {subTab === 'tariffs' && (
        <TariffCalculatorSection
          tariffInput={tariffInput}
          onChangeTariffInput={onChangeTariffInput}
        />
      )}

      {/* Tab 5: Immutable Audit Log */}
      {subTab === 'audit' && (
        <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0A192F] dark:text-slate-100 flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-[#0F766E] dark:text-[#14B8A6]" />
                <span>
                  {t(
                    'سجل الرقابة والتدقيق الشامل (Immutable Audit Log)',
                    'Comprehensive Immutable Audit Log'
                  )}
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#A97B22] dark:text-[#DFB55B]" />
                <span>
                  {t(
                    'سجل رقابي تسلسلي غير قابل للتعديل أو الحذف يوثق كافة الإجراءات الحساسة في الميناء والجمارك.',
                    'Append-only sequential oversight ledger documenting all sensitive port and customs actions.'
                  )}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {onExportAuditLogCsv && (
                <button
                  type="button"
                  onClick={onExportAuditLogCsv}
                  data-testid="export-audit-log-csv-btn"
                  className="h-10 px-3.5 rounded-lg bg-[#0A192F] dark:bg-[#D4AF37] text-white dark:text-[#061121] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {t('تصدير سجل التدقيق CSV', 'Export Audit Log CSV')}
                  </span>
                </button>
              )}

              <label htmlFor="audit-filter" className="sr-only">
                {t('تصفية حسب نوع الإجراء', 'Filter by action type')}
              </label>
              <select
                id="audit-filter"
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-teal-300/20 bg-white dark:bg-[#112240] text-xs sm:text-sm text-[#0A192F] dark:text-slate-100"
              >
                <option value="all">
                  {t('جميع الإجراءات المسجلة', 'All Recorded Actions')}
                </option>
                <option value="GATE_SCAN_ACCEPTED">
                  {t(
                    'تحقق بوابة الخروج — مقبول',
                    'Gate Verification — Accepted'
                  )}
                </option>
                <option value="GATE_SCAN_REJECTED">
                  {t(
                    'تحقق بوابة الخروج — مرفوض',
                    'Gate Verification — Rejected'
                  )}
                </option>
                <option value="XRAY_FLAGGED">
                  {t('إحالة الفحص بالأشعة', 'X-Ray Inspection Flags')}
                </option>
                <option value="PHYSICAL_INSPECTION_FLAGGED">
                  {t('إحالة المعاينة الفعلية', 'Physical Inspection Flags')}
                </option>
                <option value="INSPECTOR_NOTE_ADDED">
                  {t('ملاحظات المفتش الجمركي', 'Inspector Notes Recorded')}
                </option>
                <option value="CUSTOMS_CLEARED">
                  {t('اعتماد التخليص الجمركي', 'Customs Clearances')}
                </option>
                <option value="GATE_OUT_ISSUED">
                  {t('تصاريح خروج البوابة', 'Gate-Out Permits Issued')}
                </option>
                <option value="FEES_PAID">
                  {t('تسديد الرسوم الإلكترونية', 'Electronic Fee Settlements')}
                </option>
                <option value="ACCOUNT_APPROVED">
                  {t('اعتماد الحسابات', 'Account Approvals')}
                </option>
                <option value="ACCOUNT_REJECTED">
                  {t('رفض الحسابات', 'Account Rejections')}
                </option>
                <option value="BERTH_ALLOCATED">
                  {t('تخصيص الأرصفة', 'Berth Allocations')}
                </option>
                <option value="TUG_DISPATCHED">
                  {t('أوامر القطر والإرشاد', 'Tug & Pilotage Dispatches')}
                </option>
                <option value="SIMULATION_STARTED">
                  {t('تشغيل محاكاة حركة السفن', 'Vessel Simulation Started')}
                </option>
                <option value="SIMULATION_PAUSED">
                  {t('إيقاف محاكاة حركة السفن', 'Vessel Simulation Paused')}
                </option>
                <option value="SIMULATION_UPDATE">
                  {t('تحديثات محاكاة VTS', 'VTS Simulation Updates')}
                </option>
                <option value="VESSEL_ARRIVED">
                  {t(
                    'وصول سفينة للمخطاف (محاكاة)',
                    'Vessel Arrived at Anchorage (Simulation)'
                  )}
                </option>
                <option value="VESSEL_DEPARTED">
                  {t(
                    'مغادرة سفينة من الرصيف (محاكاة)',
                    'Vessel Departed Berth (Simulation)'
                  )}
                </option>
                <option value="VESSEL_SUBMITTED">
                  {t('تقديم جداول السفن', 'Vessel Schedules Submitted')}
                </option>
                <option value="MANIFEST_UPLOADED">
                  {t('رفع المانيفست المسبق', 'Pre-Arrival Manifests Uploaded')}
                </option>
              </select>
            </div>
          </div>

          <div
            data-testid="immutable-audit-log"
            className="maritime-card rounded-xl overflow-hidden"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse min-w-[900px] text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#061121]/80 border-b border-slate-200 dark:border-teal-300/15 text-xs font-bold text-slate-600 dark:text-slate-300">
                    <th className="py-3.5 px-4">{t('رقم القيد', 'Entry #')}</th>
                    <th className="py-3.5 px-4">
                      {t('التاريخ والوقت', 'Timestamp')}
                    </th>
                    <th className="py-3.5 px-4">
                      {t('المنفّذ والدور', 'Actor & Role')}
                    </th>
                    <th className="py-3.5 px-4">
                      {t('نوع الإجراء', 'Action Type')}
                    </th>
                    <th className="py-3.5 px-4">{t('الهدف', 'Target ID')}</th>
                    <th className="py-3.5 px-4">
                      {t('التفاصيل الرقابية', 'Audit Details')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-teal-300/10">
                  {filteredAuditLogs.map((entry) => (
                    <tr
                      key={entry.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03]"
                    >
                      <td className="py-3.5 px-4 font-mono-num text-xs font-bold text-[#0A192F] dark:text-[#DFB55B]">
                        #{entry.sequenceNo}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        {formatDateTime(entry.timestampIso, fullDateOpts)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#0A192F] dark:text-slate-100 text-xs sm:text-sm">
                          {tx(entry.actorNameAr)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {formatRole(entry.actorRole)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-bold text-[#0F766E] dark:text-[#14B8A6]">
                        {tx(entry.actionLabelAr)}
                      </td>
                      <td className="py-3.5 px-4 font-mono-num text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {entry.targetId}
                      </td>
                      <td className="py-3.5 px-4 text-xs sm:text-sm text-slate-700 dark:text-slate-300 max-w-md">
                        {tx(entry.detailsAr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
