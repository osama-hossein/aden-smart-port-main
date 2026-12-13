import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardEdit,
  Download,
  FileCheck,
  Printer,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Wrench,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  ContainerRecord,
  CustomsActionType,
  UserAccount,
} from '../../types/port';
import { evaluateGateOutEligibility } from '../../utils/customsGateLogic';

interface CustomsOfficerDashboardProps {
  currentUser: UserAccount;
  containers: ContainerRecord[];
  onCustomsAction: (
    containerNo: string,
    action: CustomsActionType,
    noteAr?: string
  ) => Promise<void>;
  onOpenPrintPass?: (container: ContainerRecord) => void;
  onOpenGateScanner?: (code?: string) => void;
  onExportVesselsCsv?: () => void;
  onExportManifestsCsv?: () => void;
}

export function CustomsOfficerDashboard({
  currentUser,
  containers,
  onCustomsAction,
  onOpenPrintPass,
  onOpenGateScanner,
  onExportVesselsCsv,
  onExportManifestsCsv,
}: CustomsOfficerDashboardProps) {
  const { t, tx, isAr, formatCustomsStatus } = useLanguage();
  const [filterMode, setFilterMode] = useState<
    | 'all'
    | 'xray_flagged'
    | 'physical_inspection'
    | 'under_review'
    | 'cleared'
    | 'gate_out_issued'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyNo, setBusyNo] = useState<string | null>(null);
  const [editingNoteNo, setEditingNoteNo] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return containers.filter((c) => {
      if (filterMode === 'xray_flagged' && !c.xrayFlagged) return false;
      if (
        filterMode === 'physical_inspection' &&
        !c.physicalInspectionRequired &&
        c.customsStatus !== 'physical_inspection'
      ) {
        return false;
      }
      if (
        filterMode === 'under_review' &&
        c.customsStatus !== 'under_review' &&
        c.customsStatus !== 'pre_arrival'
      ) {
        return false;
      }
      if (filterMode === 'cleared' && c.customsStatus !== 'cleared') return false;
      if (filterMode === 'gate_out_issued' && c.customsStatus !== 'gate_out_issued') {
        return false;
      }
      if (!q) return true;
      return (
        c.containerNo.toLowerCase().includes(q) ||
        c.hsCode.toLowerCase().includes(q) ||
        c.importerNameAr.toLowerCase().includes(q) ||
        tx(c.importerNameAr).toLowerCase().includes(q) ||
        c.cargoManifestAr.toLowerCase().includes(q) ||
        tx(c.cargoManifestAr).toLowerCase().includes(q) ||
        c.vesselName.toLowerCase().includes(q)
      );
    });
  }, [containers, filterMode, searchQuery, tx]);

  const counts = useMemo(
    () => ({
      total: containers.length,
      xray: containers.filter((c) => c.xrayFlagged).length,
      physical: containers.filter(
        (c) =>
          c.physicalInspectionRequired ||
          c.customsStatus === 'physical_inspection'
      ).length,
      cleared: containers.filter((c) => c.customsStatus === 'cleared').length,
      gateOut: containers.filter((c) => c.customsStatus === 'gate_out_issued').length,
    }),
    [containers]
  );

  const handleAction = async (
    containerNo: string,
    action: CustomsActionType,
    customNote?: string
  ) => {
    setBusyNo(containerNo);
    setFeedbackMsg(null);
    const noteToSend =
      customNote !== undefined ? customNote : noteDrafts[containerNo];
    try {
      await onCustomsAction(containerNo, action, noteToSend);
      const label =
        action === 'flag_xray'
          ? t(
              `تم تحويل الحاوية ${containerNo} للفحص بالأشعة (X-Ray) وتوثيق الإجراء في سجل التدقيق.`,
              `Container ${containerNo} flagged for X-Ray inspection and recorded in the audit log.`
            )
          : action === 'flag_physical_inspection'
            ? t(
                `تم تحويل الحاوية ${containerNo} للمعاينة الفعلية الميدانية وتوثيق الإجراء.`,
                `Container ${containerNo} flagged for physical inspection and logged.`
              )
            : action === 'save_inspector_note'
              ? t(
                  `تم حفظ ملاحظة المفتش الجمركي على الحاوية ${containerNo} بنجاح.`,
                  `Customs inspector note saved for container ${containerNo}.`
                )
              : action === 'approve_clearance'
                ? t(
                    `تم اعتماد الفسح والتخليص الجمركي للحاوية ${containerNo} بنجاح.`,
                    `Customs clearance approved for container ${containerNo}.`
                  )
                : t(
                    `تم إصدار تصريح الخروج الإلكتروني (Gate-Out) للحاوية ${containerNo}.`,
                    `Electronic Gate-Out Permit issued for container ${containerNo}.`
                  );
      setFeedbackMsg({ type: 'ok', text: label });
      if (action === 'save_inspector_note') {
        setEditingNoteNo(null);
      }
    } catch (err) {
      setFeedbackMsg({
        type: 'err',
        text:
          err instanceof Error
            ? tx(err.message)
            : t(
                'تعذر تنفيذ الإجراء الجمركي المطلوب.',
                'Unable to complete the requested customs action.'
              ),
      });
    } finally {
      setBusyNo(null);
    }
  };

  return (
    <div className="bg-[#F8FAFC] dark:bg-[#061121] min-h-[75vh]">
      {/* Customs Header */}
      <div className="bg-[#0A192F] text-white border-b border-teal-300/15">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#DFB55B] mb-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {t(
                    'لوحة موظف الجمارك — مصلحة جمارك ميناء عدن',
                    'Customs Officer Portal — Aden Port Customs Authority'
                  )}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">
                {t(
                  'سير عمل التفتيش الجمركي متعدد المراحل وتصاريح الخروج',
                  'Multi-Stage Customs Inspection & Gate-Out Permit Workflow'
                )}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {tx(currentUser.fullNameAr)} · {tx(currentUser.organizationAr)}
              </p>
            </div>

            <div className="flex flex-col items-start lg:items-end gap-4">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-xs border-t lg:border-t-0 pt-4 lg:pt-0 border-white/10">
                <div>
                  <div className="text-slate-400">
                    {t('إجمالي المانيفست', 'Total Manifests')}
                  </div>
                  <div className="font-mono-num text-2xl font-bold text-white mt-0.5">
                    {counts.total}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">
                    {t('مطلوب أشعة X-Ray', 'X-Ray Required')}
                  </div>
                  <div className="font-mono-num text-2xl font-bold text-amber-400 mt-0.5">
                    {counts.xray}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">
                    {t('معاينة فعلية', 'Physical Insp.')}
                  </div>
                  <div className="font-mono-num text-2xl font-bold text-orange-400 mt-0.5">
                    {counts.physical}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">
                    {t('مفسوح جمركياً', 'Customs Cleared')}
                  </div>
                  <div className="font-mono-num text-2xl font-bold text-teal-300 mt-0.5">
                    {counts.cleared}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">
                    {t('تصاريح خروج صادرة', 'Gate-Out Issued')}
                  </div>
                  <div className="font-mono-num text-2xl font-bold text-[#DFB55B] mt-0.5">
                    {counts.gateOut}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onOpenGateScanner && (
                  <button
                    type="button"
                    onClick={() => onOpenGateScanner()}
                    data-testid="customs-open-gate-scanner-btn"
                    className="px-3.5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#DFB55B] text-[#061121] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>
                      {t('محاكي التحقق عند البوابة', 'Gate Scanner Simulator')}
                    </span>
                  </button>
                )}
                {onExportVesselsCsv && (
                  <button
                    type="button"
                    onClick={onExportVesselsCsv}
                    data-testid="export-vessels-csv-btn"
                    className="px-3.5 py-2 rounded-lg border border-teal-300/25 bg-[#112240] hover:border-[#DFB55B] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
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
                    className="px-3.5 py-2 rounded-lg border border-teal-300/25 bg-[#112240] hover:border-[#DFB55B] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-teal-300" />
                    <span>
                      {t(
                        'تصدير المانيفست الجمركي CSV',
                        'Export Customs Manifest CSV'
                      )}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
        {/* Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label={t(
              'تصفية المانيفست الجمركي',
              'Filter Customs Manifest'
            )}
            className="flex items-center gap-1 p-1 bg-slate-200/80 dark:bg-[#112240] border border-slate-200 dark:border-teal-300/15 rounded-lg overflow-x-auto"
          >
            {(
              [
                { id: 'all', label: t('الكل', 'All') },
                {
                  id: 'xray_flagged',
                  label: t('مطلوب أشعة X-Ray', 'X-Ray Required'),
                },
                {
                  id: 'physical_inspection',
                  label: t('معاينة فعلية', 'Physical Inspection'),
                },
                {
                  id: 'under_review',
                  label: t('قيد المراجعة / مسبق', 'Under Review / Pre-Arrival'),
                },
                {
                  id: 'cleared',
                  label: t('معتمد ومفسوح جمركياً', 'Customs Cleared'),
                },
                {
                  id: 'gate_out_issued',
                  label: t('تصاريح خروج صادرة', 'Gate-Out Issued'),
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filterMode === tab.id}
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterMode === tab.id
                    ? 'bg-[#0A192F] dark:bg-[#D4AF37] text-white dark:text-[#061121]'
                    : 'text-slate-700 dark:text-slate-300 hover:text-[#0A192F] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <label htmlFor="customs-search" className="sr-only">
              {t(
                'بحث برقم الحاوية أو HS Code أو المستورد أو البضاعة',
                'Search by container number, HS Code, importer, or cargo'
              )}
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="customs-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(
                'بحث بالحاوية، HS Code، المستورد، أو الوصف...',
                'Search container, HS Code, importer, or cargo...'
              )}
              className="w-full h-10 ps-9 pe-3 rounded-lg border border-slate-300 dark:border-teal-300/20 bg-white dark:bg-[#112240] text-xs sm:text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#14B8A6]"
            />
          </div>
        </div>

        {feedbackMsg && (
          <div
            role="status"
            data-testid="customs-action-feedback"
            className={`p-3.5 rounded-lg border text-xs sm:text-sm font-semibold ${
              feedbackMsg.type === 'ok'
                ? 'bg-teal-50 dark:bg-teal-950/40 border-teal-200 dark:border-teal-500/30 text-teal-900 dark:text-teal-200'
                : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-500/30 text-red-800 dark:text-red-200'
            }`}
          >
            {tx(feedbackMsg.text)}
          </div>
        )}

        {/* Full Manifest Table */}
        <div
          data-testid="customs-manifest-table"
          className="maritime-card rounded-xl overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse min-w-[940px] text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#061121]/80 border-b border-slate-200 dark:border-teal-300/15 text-xs font-bold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-3">
                    {t('الحاوية / السفينة', 'Container / Vessel')}
                  </th>
                  <th className="py-3 px-3">
                    {t('المستورد والبيان', 'Importer & Decl.')}
                  </th>
                  <th className="py-3 px-3">
                    {t(
                      'HS Code والوصف وملاحظة المفتش',
                      'HS Code, Cargo & Inspector Note'
                    )}
                  </th>
                  <th className="py-3 px-3">
                    {t('المواصفات', 'Specs')}
                  </th>
                  <th className="py-3 px-3">
                    {t(
                      'التفتيش وأهلية الخروج',
                      'Inspection & Eligibility'
                    )}
                  </th>
                  <th className="py-3 px-3 text-center w-[158px]">
                    {t('الإجراءات الجمركية', 'Actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-teal-300/10">
                {filtered.map((c) => {
                  const eligibility = evaluateGateOutEligibility(c);
                  const noteValue =
                    noteDrafts[c.containerNo] ??
                    c.inspectorNoteAr ??
                    c.xrayNoteAr ??
                    '';
                  const isEditingNote = editingNoteNo === c.containerNo;

                  return (
                    <tr
                      key={c.containerNo}
                      data-testid={`customs-row-${c.containerNo}`}
                      className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03] align-top"
                    >
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-mono-num font-bold text-xs sm:text-sm text-[#0A192F] dark:text-slate-100">
                          {c.containerNo}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 max-w-[140px] truncate">
                          {c.vesselName}
                        </div>
                        <div className="font-mono-num text-[10px] text-slate-400">
                          {c.billOfLading}
                        </div>
                      </td>

                      <td className="py-3 px-3 max-w-[175px]">
                        <div className="font-semibold text-[#0A192F] dark:text-slate-100 text-xs">
                          {tx(c.importerNameAr)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          {t('بيان:', 'Decl:')}{' '}
                          <span className="font-mono-num text-slate-700 dark:text-slate-200">
                            {c.customsDeclarationNo}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t('القيمة:', 'Value:')}{' '}
                          <span className="font-mono-num font-semibold text-[#0A192F] dark:text-slate-200">
                            ${c.customsValueUsd.toLocaleString('en-US')}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 max-w-[300px] space-y-2">
                        <div>
                          <div className="font-mono-num text-xs font-bold text-[#0F766E] dark:text-[#14B8A6] mb-1">
                            HS {c.hsCode}
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                            {tx(c.cargoManifestAr)}
                          </p>
                        </div>

                        {(c.inspectorNoteAr || c.xrayNoteAr) && !isEditingNote && (
                          <div
                            data-testid={`inspector-note-text-${c.containerNo}`}
                            className="p-2 rounded-md bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-500/25 text-[11px] text-amber-900 dark:text-amber-200"
                          >
                            <span className="font-bold">
                              {t('ملاحظة المفتش:', 'Inspector Note:')}{' '}
                            </span>
                            <span>{tx(c.inspectorNoteAr ?? c.xrayNoteAr)}</span>
                          </div>
                        )}

                        {isEditingNote ? (
                          <div className="space-y-1.5 pt-1">
                            <label
                              htmlFor={`note-input-${c.containerNo}`}
                              className="sr-only"
                            >
                              {t('ملاحظة المفتش الجمركي', 'Customs Inspector Note')}
                            </label>
                            <input
                              id={`note-input-${c.containerNo}`}
                              data-testid={`inspector-note-input-${c.containerNo}`}
                              type="text"
                              value={noteValue}
                              onChange={(e) =>
                                setNoteDrafts((prev) => ({
                                  ...prev,
                                  [c.containerNo]: e.target.value,
                                }))
                              }
                              placeholder={t(
                                'أدخل ملاحظة المفتش (مثلاً: مطابقة الأختام والفحص)...',
                                'Enter inspector note (e.g. seals & docs verified)...'
                              )}
                              className="w-full h-8 px-2.5 rounded-md border border-slate-300 dark:border-teal-300/25 bg-white dark:bg-[#061121] text-xs text-[#0A192F] dark:text-slate-100 focus:outline-none focus:border-[#0D9488]"
                            />
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                data-testid={`save-note-btn-${c.containerNo}`}
                                disabled={busyNo === c.containerNo}
                                onClick={() =>
                                  void handleAction(
                                    c.containerNo,
                                    'save_inspector_note',
                                    noteValue
                                  )
                                }
                                className="px-2.5 py-1 rounded bg-[#0D9488] hover:bg-[#0F766E] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                              >
                                {t('حفظ الملاحظة', 'Save Note')}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingNoteNo(null)}
                                className="px-2 py-1 rounded border border-slate-300 dark:border-teal-300/20 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                              >
                                {t('إلغاء', 'Cancel')}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            data-testid={`edit-note-btn-${c.containerNo}`}
                            onClick={() => {
                              setNoteDrafts((prev) => ({
                                ...prev,
                                [c.containerNo]:
                                  prev[c.containerNo] ??
                                  c.inspectorNoteAr ??
                                  c.xrayNoteAr ??
                                  '',
                              }));
                              setEditingNoteNo(c.containerNo);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F766E] dark:text-[#5EEAD4] hover:underline cursor-pointer"
                          >
                            <ClipboardEdit className="w-3 h-3" />
                            <span>
                              {c.inspectorNoteAr || c.xrayNoteAr
                                ? t('تعديل ملاحظة المفتش', 'Edit Inspector Note')
                                : t('إضافة ملاحظة مفتش', 'Add Inspector Note')}
                            </span>
                          </button>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-xs space-y-1">
                        <div className="font-semibold text-[#0A192F] dark:text-slate-100">
                          {c.specType}
                        </div>
                        {c.temperatureC !== undefined && (
                          <div>
                            <span className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-300 font-bold">
                              <Snowflake className="w-3.5 h-3.5 shrink-0" />
                              <span className="font-mono-num">
                                {c.temperatureC > 0
                                  ? `+${c.temperatureC}`
                                  : c.temperatureC}
                                °C
                              </span>
                            </span>
                          </div>
                        )}
                        <div className="text-slate-500 dark:text-slate-400">
                          <span className="font-mono-num">
                            {c.grossWeightKg.toLocaleString('en-US')} kg
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs space-y-1.5 min-w-[210px]">
                        <div
                          className={`font-bold ${
                            c.xrayFlagged
                              ? 'text-amber-700 dark:text-amber-300'
                              : c.physicalInspectionRequired ||
                                  c.customsStatus === 'physical_inspection'
                                ? 'text-orange-700 dark:text-orange-300'
                                : c.customsStatus === 'gate_out_issued'
                                  ? 'text-[#0F766E] dark:text-[#14B8A6]'
                                  : c.customsStatus === 'cleared'
                                    ? 'text-teal-700 dark:text-teal-300'
                                    : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {formatCustomsStatus(c.customsStatus)}
                        </div>

                        <div className="text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                          <div>
                            {t('الرسوم المينائية:', 'Port Fees:')}{' '}
                            <strong
                              className={
                                c.feesPaid
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-700 dark:text-amber-300'
                              }
                            >
                              {c.feesPaid
                                ? t('مسددة إلكترونياً', 'Settled')
                                : t('غير مسددة', 'Unpaid')}
                            </strong>
                          </div>
                          {!eligibility.eligible && (
                            <div
                              data-testid={`blocking-reason-${c.containerNo}`}
                              className="inline-flex items-start gap-1 text-amber-800 dark:text-amber-300 font-semibold pt-0.5"
                            >
                              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>
                                {isAr
                                  ? eligibility.blockingReasonAr
                                  : eligibility.blockingReasonEn}
                              </span>
                            </div>
                          )}
                          {eligibility.eligible && (
                            <div className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold pt-0.5">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {t(
                                  'مؤهلة لإصدار تصريح الخروج',
                                  'Eligible for Gate-Out'
                                )}
                              </span>
                            </div>
                          )}
                        </div>

                        {c.gateOutPermitNo && (
                          <div className="font-mono-num text-[11px] text-[#0A192F] dark:text-[#DFB55B] font-semibold">
                            {c.gateOutPermitNo}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap w-[158px]">
                        <div className="flex flex-col gap-1.5 items-stretch">
                          {c.customsStatus !== 'gate_out_issued' && (
                            <>
                              {!c.xrayFlagged && (
                                <button
                                  type="button"
                                  data-testid={`flag-xray-btn-${c.containerNo}`}
                                  disabled={busyNo === c.containerNo}
                                  onClick={() =>
                                    void handleAction(c.containerNo, 'flag_xray')
                                  }
                                  className="px-2.5 py-1.5 text-[11px] font-bold rounded-md border border-amber-400 dark:border-amber-500/40 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/10 inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                                >
                                  <ShieldAlert className="w-3.5 h-3.5" />
                                  <span>
                                    {t('مطلوب أشعة X-Ray', 'Flag X-Ray')}
                                  </span>
                                </button>
                              )}

                              {!c.physicalInspectionRequired &&
                                c.customsStatus !== 'physical_inspection' && (
                                  <button
                                    type="button"
                                    data-testid={`flag-physical-btn-${c.containerNo}`}
                                    disabled={busyNo === c.containerNo}
                                    onClick={() =>
                                      void handleAction(
                                        c.containerNo,
                                        'flag_physical_inspection'
                                      )
                                    }
                                    className="px-2.5 py-1.5 text-[11px] font-bold rounded-md border border-orange-400 dark:border-orange-500/40 text-orange-800 dark:text-orange-300 hover:bg-orange-50 dark:hover:bg-orange-500/10 inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                                  >
                                    <Wrench className="w-3.5 h-3.5" />
                                    <span>
                                      {t('معاينة فعلية', 'Physical Inspection')}
                                    </span>
                                  </button>
                                )}

                              {c.customsStatus !== 'cleared' && (
                                <button
                                  type="button"
                                  data-testid={`approve-clearance-btn-${c.containerNo}`}
                                  disabled={busyNo === c.containerNo}
                                  onClick={() =>
                                    void handleAction(
                                      c.containerNo,
                                      'approve_clearance'
                                    )
                                  }
                                  className="px-2.5 py-1.5 text-[11px] font-bold rounded-md bg-[#0D9488] hover:bg-[#0F766E] text-white inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>
                                    {t(
                                      'اعتماد ومفسوح جمركياً',
                                      'Approve Clearance'
                                    )}
                                  </span>
                                </button>
                              )}

                              <button
                                type="button"
                                data-testid={`issue-gate-out-btn-${c.containerNo}`}
                                disabled={
                                  busyNo === c.containerNo || !eligibility.eligible
                                }
                                title={
                                  eligibility.eligible
                                    ? t(
                                        'إصدار تصريح الخروج الإلكتروني',
                                        'Issue Electronic Gate-Out Permit'
                                      )
                                    : isAr
                                      ? eligibility.blockingReasonAr ?? ''
                                      : eligibility.blockingReasonEn ?? ''
                                }
                                onClick={() =>
                                  void handleAction(
                                    c.containerNo,
                                    'issue_gate_out'
                                  )
                                }
                                className="px-2.5 py-1.5 text-[11px] font-bold rounded-md bg-[#0A192F] dark:bg-[#D4AF37] hover:bg-[#112240] dark:hover:bg-[#DFB55B] text-white dark:text-[#061121] inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <FileCheck className="w-3.5 h-3.5 text-[#DFB55B] dark:text-[#061121]" />
                                <span>
                                  {t('إصدار تصريح خروج', 'Issue Gate-Out')}
                                </span>
                              </button>
                            </>
                          )}

                          {onOpenPrintPass &&
                            eligibility.eligible &&
                            c.customsStatus === 'gate_out_issued' && (
                              <button
                                type="button"
                                onClick={() => onOpenPrintPass(c)}
                                className="px-2.5 py-1.5 text-[11px] font-bold rounded-md border border-slate-300 dark:border-teal-300/25 text-[#0A192F] dark:text-slate-100 hover:border-[#D4AF37] inline-flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5 text-[#D4AF37]" />
                                <span>
                                  {t(
                                    'طباعة تصريح الخروج',
                                    'Print Gate-Out Pass'
                                  )}
                                </span>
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
                              className="px-2.5 py-1.5 text-[11px] font-bold rounded-md border border-slate-200 dark:border-teal-300/15 text-slate-700 dark:text-slate-300 hover:border-[#0D9488] inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#14B8A6]" />
                              <span>{t('فحص بالبوابة', 'Test at Gate')}</span>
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
    </div>
  );
}
