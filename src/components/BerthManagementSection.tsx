import { FormEvent, useMemo, useState } from 'react';
import { Anchor, Compass, Ship, Wrench } from 'lucide-react';
import { BerthSlot, TerminalId, TugPilotLog, Vessel } from '../types/port';
import { useLanguage } from '../i18n/LanguageContext';

interface BerthManagementSectionProps {
  berths: BerthSlot[];
  vessels: Vessel[];
  tugLogs: TugPilotLog[];
  canManage: boolean;
  onAllocateBerth?: (
    berthId: string,
    vesselId: string,
    assignedCranes: string[]
  ) => Promise<void>;
  onDispatchTug?: (payload: {
    vesselId: string;
    tugboatNameAr: string;
    pilotNameAr: string;
    operationTypeAr: TugPilotLog['operationTypeAr'];
  }) => Promise<void>;
}

const TERMINAL_LABELS: Record<
  Exclude<TerminalId, 'anchorage'>,
  { ar: string; en: string }
> = {
  act: {
    ar: 'محطة عدن للحاويات (ACT — أرصفة 1 إلى 4)',
    en: 'Aden Container Terminal (ACT — Berths 1 to 4)',
  },
  maalla: {
    ar: 'ميناء المعلا (أرصفة 1 إلى 6)',
    en: "Ma'alla Terminal (Berths 1 to 6)",
  },
  oil_harbor: {
    ar: 'ميناء الزيت — البريقة (أرصفة 1 إلى 4)',
    en: 'Oil Harbor — Al-Buraiqa (Berths 1 to 4)',
  },
};

const TUGBOAT_OPTIONS = [
  'القاطرة شمسان 1',
  'القاطرة صيرة 2',
  'القاطرة خليج عدن 3',
  'القاطرة البريقة 4 (مكافحة حريق)',
];

const PILOT_OPTIONS = [
  'الربان محمد باحارثة',
  'الربان سالم العمودي',
  'الربان خالد المقطري',
  'الربان عبد الله الكازمي',
];

const TUG_OP_OPTIONS: TugPilotLog['operationTypeAr'][] = [
  'إرشاد دخول ورسو',
  'تحويل من المخطاف',
  'مغادرة وفك رباط',
  'تأمين رصيف بترولي',
];

export function BerthManagementSection({
  berths,
  vessels,
  tugLogs,
  canManage,
  onAllocateBerth,
  onDispatchTug,
}: BerthManagementSectionProps) {
  const { t, tx, isAr, formatDateTime } = useLanguage();
  const [terminalFilter, setTerminalFilter] = useState<
    'all' | Exclude<TerminalId, 'anchorage'>
  >('all');

  // Berth allocation form state (Port Admin only)
  const availableBerths = useMemo(
    () => berths.filter((b) => b.status === 'available'),
    [berths]
  );
  const waitingVessels = useMemo(
    () => vessels.filter((v) => v.status === 'anchorage' || v.status === 'at_sea'),
    [vessels]
  );

  const [selectedBerthId, setSelectedBerthId] = useState(
    availableBerths[0]?.id ?? ''
  );
  const [selectedVesselId, setSelectedVesselId] = useState(
    waitingVessels[0]?.id ?? ''
  );
  const [craneInput, setCraneInput] = useState('STS-06, STS-07');
  const [allocStatus, setAllocStatus] = useState<{
    type: 'ok' | 'err';
    msg: string;
  } | null>(null);
  const [submittingAlloc, setSubmittingAlloc] = useState(false);

  // Tugboat & Pilotage dispatch form state (Port Admin only)
  const [tugVesselId, setTugVesselId] = useState(vessels[0]?.id ?? '');
  const [tugboatName, setTugboatName] = useState(TUGBOAT_OPTIONS[0]);
  const [pilotName, setPilotName] = useState(PILOT_OPTIONS[0]);
  const [opType, setOpType] =
    useState<TugPilotLog['operationTypeAr']>('إرشاد دخول ورسو');
  const [tugStatus, setTugStatus] = useState<string | null>(null);

  const visibleTerminalGroups: Exclude<TerminalId, 'anchorage'>[] =
    terminalFilter === 'all' ? ['act', 'maalla', 'oil_harbor'] : [terminalFilter];

  const handleAllocateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!onAllocateBerth) return;
    const berthToUse = selectedBerthId || availableBerths[0]?.id;
    const vesselToUse = selectedVesselId || waitingVessels[0]?.id;
    if (!berthToUse || !vesselToUse) {
      setAllocStatus({
        type: 'err',
        msg: 'يرجى اختيار رصيف متاح وسفينة منتظرة لإتمام التخصيص.',
      });
      return;
    }

    setSubmittingAlloc(true);
    setAllocStatus(null);
    try {
      const cranes = craneInput
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      await onAllocateBerth(berthToUse, vesselToUse, cranes);
      setAllocStatus({
        type: 'ok',
        msg: 'تم تخصيص الرصيف والرافعات وتحديث سجل الرقابة والتدقيق بنجاح.',
      });
    } catch (err) {
      setAllocStatus({
        type: 'err',
        msg: err instanceof Error ? err.message : 'تعذر تخصيص الرصيف.',
      });
    } finally {
      setSubmittingAlloc(false);
    }
  };

  const handleDispatchTugSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!onDispatchTug || !tugVesselId) return;
    setTugStatus(null);
    try {
      await onDispatchTug({
        vesselId: tugVesselId,
        tugboatNameAr: tugboatName,
        pilotNameAr: pilotName,
        operationTypeAr: opType,
      });
      setTugStatus('تم إصدار أمر القطر والإرشاد البحري وإضافته للسجل.');
    } catch (err) {
      setTugStatus(err instanceof Error ? err.message : 'تعذر إصدار أمر القطر.');
    }
  };

  return (
    <section className="py-8 lg:py-10 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      {/* Header & Terminal Filter */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] mb-1">
            {t(
              'التشغيل الميداني للمراسي والرافعات الجسرية والقاطرات',
              'Field Operations for Berths, Gantry Cranes & Tugboats'
            )}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A192F] dark:text-white">
            {t(
              'لوحة إشغال الأرصفة والمعدات البحرية (ACT · المعلا · البريقة)',
              "Berth Occupancy & Marine Equipment Board (ACT · Ma'alla · Al-Buraiqa)"
            )}
          </h2>
        </div>

        <div
          role="tablist"
          aria-label={t('تصفية محطات الأرصفة', 'Filter berth terminals')}
          className="flex items-center gap-1 p-1 bg-slate-200/80 dark:bg-[#112240] border border-transparent dark:border-[#64FFDA]/14 rounded-lg overflow-x-auto"
        >
          {(
            [
              { id: 'all', labelAr: 'جميع المحطات (14 رصيفاً)', labelEn: 'All Terminals (14 Berths)' },
              { id: 'act', labelAr: 'ACT (1–4)', labelEn: 'ACT (1–4)' },
              { id: 'maalla', labelAr: 'المعلا (1–6)', labelEn: "Ma'alla (1–6)" },
              { id: 'oil_harbor', labelAr: 'البريقة (1–4)', labelEn: 'Oil Harbor (1–4)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={terminalFilter === tab.id}
              onClick={() => setTerminalFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                terminalFilter === tab.id
                  ? 'bg-[#D4AF37] text-[#061121]'
                  : 'text-slate-700 dark:text-slate-300 hover:text-[#0A192F] dark:hover:text-white'
              }`}
            >
              {isAr ? tab.labelAr : tab.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Port Admin Berth Allocation Bar */}
      {canManage && onAllocateBerth && (
        <form
          onSubmit={handleAllocateSubmit}
          className="bg-[#0A192F] dark:bg-[#112240] text-white border border-slate-800 dark:border-[#64FFDA]/18 rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
            <h3 className="font-display text-base font-bold flex items-center gap-2">
              <Anchor className="w-4 h-4 text-[#DFB55B]" />
              <span>
                {t(
                  'تخصيص رصيف ورافعات لسفينة قادمة أو في المخطاف (صلاحية مدير الميناء)',
                  'Allocate Berth & Cranes to Waiting Vessel (Port Admin Authority)'
                )}
              </span>
            </h3>
            <span className="text-xs text-slate-300">
              {t('الأرصفة المتاحة:', 'Available Berths:')}{' '}
              <strong className="font-mono-num text-[#DFB55B]">{availableBerths.length}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5 items-end">
            <div>
              <label
                htmlFor="alloc-berth"
                className="block text-xs text-slate-300 mb-1.5"
              >
                {t('اختر الرصيف المتاح', 'Select Available Berth')}
              </label>
              <select
                id="alloc-berth"
                value={selectedBerthId || availableBerths[0]?.id || ''}
                onChange={(e) => setSelectedBerthId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#112240] dark:bg-[#061121] border border-white/15 text-xs sm:text-sm text-white focus:outline-none focus:border-[#DFB55B]"
              >
                {availableBerths.map((b) => (
                  <option key={b.id} value={b.id}>
                    {tx(b.berthNameAr)} ({t('غاطس', 'Draft')} {b.maxDraftMeters}
                    {t('م', 'm')})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="alloc-vessel"
                className="block text-xs text-slate-300 mb-1.5"
              >
                {t('السفينة القادمة / المنتظرة', 'Inbound / Waiting Vessel')}
              </label>
              <select
                id="alloc-vessel"
                value={selectedVesselId || waitingVessels[0]?.id || ''}
                onChange={(e) => setSelectedVesselId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#112240] dark:bg-[#061121] border border-white/15 text-xs sm:text-sm text-white focus:outline-none focus:border-[#DFB55B]"
              >
                {waitingVessels.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} — {t('غاطس', 'Draft')} {v.draftMeters}
                    {t('م', 'm')} (
                    {v.status === 'anchorage'
                      ? t('المخطاف', 'Anchorage')
                      : t('في البحر', 'At Sea')}
                    )
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="alloc-cranes"
                className="block text-xs text-slate-300 mb-1.5"
              >
                {t('الرافعات الجسرية / المعدات المخصصة', 'Assigned Gantry Cranes / Equipment')}
              </label>
              <input
                id="alloc-cranes"
                type="text"
                value={craneInput}
                onChange={(e) => setCraneInput(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#112240] dark:bg-[#061121] border border-white/15 font-mono-num text-xs text-white focus:outline-none focus:border-[#DFB55B]"
              />
            </div>

            <button
              type="submit"
              disabled={submittingAlloc || availableBerths.length === 0}
              className="h-10 px-5 rounded-lg bg-[#D4AF37] hover:bg-[#C99A3B] text-[#061121] font-display text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              {submittingAlloc
                ? t('جاري التخصيص...', 'Allocating...')
                : t('اعتماد تخصيص الرصيف', 'Confirm Berth Allocation')}
            </button>
          </div>

          {allocStatus && (
            <p
              role="status"
              className={`text-xs font-semibold ${
                allocStatus.type === 'ok' ? 'text-teal-300' : 'text-red-300'
              }`}
            >
              {tx(allocStatus.msg)}
            </p>
          )}
        </form>
      )}

      {/* Visual Berth Occupancy Grids */}
      <div className="space-y-8">
        {visibleTerminalGroups.map((termId) => {
          const termBerths = berths.filter((b) => b.terminalId === termId);
          const occupiedCount = termBerths.filter((b) => b.status === 'occupied').length;

          return (
            <div key={termId} className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-[#64FFDA]/14">
                <h3 className="font-display text-lg font-bold text-[#0A192F] dark:text-white">
                  {isAr ? TERMINAL_LABELS[termId].ar : TERMINAL_LABELS[termId].en}
                </h3>
                <span className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  {t('الإشغال الحالي:', 'Current Occupancy:')}{' '}
                  <strong className="text-[#0F766E] dark:text-[#14B8A6]">
                    {occupiedCount} / {termBerths.length}
                  </strong>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {termBerths.map((berth) => {
                  const dockedVessel = berth.vesselId
                    ? vessels.find((v) => v.id === berth.vesselId)
                    : null;

                  return (
                    <article
                      key={berth.id}
                      className={`rounded-xl border p-5 flex flex-col justify-between gap-3 transition-all duration-200 ${
                        berth.status === 'occupied'
                          ? 'bg-white dark:bg-[#112240] border-[#0A192F]/25 dark:border-[#14B8A6]/35'
                          : berth.status === 'maintenance'
                            ? 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-500/30'
                            : 'bg-slate-50/70 dark:bg-[#0A192F] border-slate-200 dark:border-[#64FFDA]/14'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-display text-sm font-bold text-[#0A192F] dark:text-white">
                            {t(`رصيف رقم ${berth.berthNumber}`, `Berth #${berth.berthNumber}`)}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              berth.status === 'occupied'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : berth.status === 'maintenance'
                                  ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                  : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                            }`}
                          >
                            {berth.status === 'occupied'
                              ? t('مشغول — تشغيل', 'Occupied — Active')
                              : berth.status === 'maintenance'
                                ? t('صيانة دورية', 'Maintenance')
                                : t('متاح للرسو', 'Available')}
                          </span>
                        </div>

                        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mb-3">
                          <span>
                            {t('الطول:', 'Length:')}{' '}
                            <strong className="font-mono-num text-slate-700 dark:text-slate-200">
                              {berth.lengthMeters}m
                            </strong>
                          </span>
                          <span>·</span>
                          <span>
                            {t('الغاطس:', 'Draft:')}{' '}
                            <strong className="font-mono-num text-slate-700 dark:text-slate-200">
                              {berth.maxDraftMeters.toFixed(1)}m
                            </strong>
                          </span>
                        </div>

                        {dockedVessel ? (
                          <div className="p-3 rounded-lg bg-[#0A192F] dark:bg-[#061121] border border-white/10 text-white space-y-1.5">
                            <div className="flex items-center gap-1.5 text-xs text-[#DFB55B] font-semibold">
                              <Ship className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{dockedVessel.name}</span>
                            </div>
                            <div className="text-[11px] text-slate-300 flex items-center justify-between">
                              <span className="font-mono-num">{dockedVessel.imo}</span>
                              <span>{dockedVessel.shippingLine}</span>
                            </div>
                            <div className="pt-1">
                              <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                                <span>{t('تقدم التفريغ', 'Discharge Progress')}</span>
                                <span className="font-mono-num">
                                  {dockedVessel.operationProgressPct ?? 45}%
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#14B8A6] rounded-full"
                                  style={{
                                    width: `${dockedVessel.operationProgressPct ?? 45}%`,
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="p-3 rounded-lg bg-white dark:bg-[#061121]/70 border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            {berth.status === 'maintenance' ? (
                              <span className="inline-flex items-center gap-1.5 text-amber-800 dark:text-amber-300 font-medium">
                                <Wrench className="w-3.5 h-3.5" />
                                {tx(berth.specializationAr)}
                              </span>
                            ) : (
                              tx(berth.specializationAr)
                            )}
                          </div>
                        )}
                      </div>

                      <div className="pt-2.5 border-t border-slate-200/80 dark:border-white/10 text-xs">
                        <span className="text-slate-500 dark:text-slate-400">
                          {t('المعدات والرافعات:', 'Cranes & Equipment:')}{' '}
                        </span>
                        <span className="font-mono-num font-semibold text-[#0A192F] dark:text-[#5EEAD4]">
                          {berth.assignedCranes.length > 0
                            ? berth.assignedCranes.join(' · ')
                            : t('لا توجد رافعات مخصصة', 'No cranes assigned')}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Tugboat & Pilotage Dispatch Logs */}
      <div className="maritime-card rounded-xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-[#64FFDA]/14 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0A192F] dark:text-white flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#0F766E] dark:text-[#14B8A6]" />
              <span>
                {t(
                  'سجل القاطرات البحرية وأوامر الإرشاد (Tugboat & Pilotage Dispatch)',
                  'Tugboat & Marine Pilotage Dispatch Log'
                )}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {t(
                'متابعة تحركات قاطرات ميناء عدن (شمسان، صيرة، خليج عدن، البريقة) والمرشدين البحريين',
                'Live tracking of Aden Port tugboats (Shamsan, Sira, Gulf of Aden, Al-Buraiqa) and harbor pilots'
              )}
            </p>
          </div>
        </div>

        {canManage && onDispatchTug && (
          <form
            onSubmit={handleDispatchTugSubmit}
            className="p-5 bg-slate-50 dark:bg-[#0A192F] border-b border-slate-200 dark:border-[#64FFDA]/14 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label
                htmlFor="tug-vessel"
                className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
              >
                {t('السفينة', 'Vessel')}
              </label>
              <select
                id="tug-vessel"
                value={tugVesselId}
                onChange={(e) => setTugVesselId(e.target.value)}
                className="w-full h-10 px-2.5 rounded-lg border border-slate-300 dark:border-[#64FFDA]/20 bg-white dark:bg-[#061121] text-xs text-[#0F172A] dark:text-white"
              >
                {vessels.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.imo})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="tug-boat"
                className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
              >
                {t('القاطرة البحرية', 'Tugboat')}
              </label>
              <select
                id="tug-boat"
                value={tugboatName}
                onChange={(e) => setTugboatName(e.target.value)}
                className="w-full h-10 px-2.5 rounded-lg border border-slate-300 dark:border-[#64FFDA]/20 bg-white dark:bg-[#061121] text-xs text-[#0F172A] dark:text-white"
              >
                {TUGBOAT_OPTIONS.map((tb) => (
                  <option key={tb} value={tb}>
                    {tx(tb)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="tug-pilot"
                className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
              >
                {t('المرشد البحري', 'Marine Pilot')}
              </label>
              <select
                id="tug-pilot"
                value={pilotName}
                onChange={(e) => setPilotName(e.target.value)}
                className="w-full h-10 px-2.5 rounded-lg border border-slate-300 dark:border-[#64FFDA]/20 bg-white dark:bg-[#061121] text-xs text-[#0F172A] dark:text-white"
              >
                {PILOT_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {tx(p)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="tug-op"
                className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
              >
                {t('نوع المهمة', 'Operation Type')}
              </label>
              <select
                id="tug-op"
                value={opType}
                onChange={(e) =>
                  setOpType(e.target.value as TugPilotLog['operationTypeAr'])
                }
                className="w-full h-10 px-2.5 rounded-lg border border-slate-300 dark:border-[#64FFDA]/20 bg-white dark:bg-[#061121] text-xs text-[#0F172A] dark:text-white"
              >
                {TUG_OP_OPTIONS.map((op) => (
                  <option key={op} value={op}>
                    {tx(op)}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="h-10 px-4 rounded-lg bg-[#D4AF37] hover:bg-[#C99A3B] text-[#061121] font-display text-xs font-bold cursor-pointer"
            >
              {t('إصدار أمر قطر وإرشاد', 'Dispatch Tug & Pilot')}
            </button>
            {tugStatus && (
              <p
                role="status"
                className="md:col-span-5 text-xs font-semibold text-[#0F766E] dark:text-[#5EEAD4]"
              >
                {tx(tugStatus)}
              </p>
            )}
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse min-w-[780px] text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-[#0A192F] border-b border-slate-200 dark:border-[#64FFDA]/14 text-xs font-bold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4 text-start">{t('الوقت', 'Time')}</th>
                <th className="py-3 px-4 text-start">{t('السفينة / IMO', 'Vessel / IMO')}</th>
                <th className="py-3 px-4 text-start">{t('القاطرة البحرية', 'Tugboat')}</th>
                <th className="py-3 px-4 text-start">{t('المرشد البحري', 'Marine Pilot')}</th>
                <th className="py-3 px-4 text-start">{t('المهمة والرصيف', 'Mission & Terminal')}</th>
                <th className="py-3 px-4 text-start">{t('الحالة', 'Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {tugLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03]">
                  <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                    {formatDateTime(log.timestampIso, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-display font-bold text-[#0A192F] dark:text-white text-xs sm:text-sm">
                      {log.vesselName}
                    </div>
                    <div className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                      {log.vesselImo}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200">
                    {tx(log.tugboatNameAr)}
                  </td>
                  <td className="py-3 px-4 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                    {tx(log.pilotNameAr)}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                    <div className="font-semibold text-[#0A192F] dark:text-white">
                      {tx(log.operationTypeAr)}
                    </div>
                    <div>{tx(log.terminalNameAr)}</div>
                  </td>
                  <td className="py-3 px-4 text-xs font-bold whitespace-nowrap">
                    <span
                      className={
                        log.status === 'active'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : log.status === 'scheduled'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {log.status === 'active'
                        ? t('قيد التنفيذ الآن', 'Active Now')
                        : log.status === 'scheduled'
                          ? t('مجدولة', 'Scheduled')
                          : t('مكتملة', 'Completed')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
