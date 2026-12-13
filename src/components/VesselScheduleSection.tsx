import { useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  Clock,
  Download,
  Navigation,
  RotateCcw,
  Search,
  Ship,
  X,
} from 'lucide-react';
import {
  RoleProjectedContainer,
  TerminalId,
  TerminalInfo,
  Vessel,
  VesselStatus,
} from '../types/port';
import { filterVessels, formatEtaCountdown } from '../utils/portLogic';
import { useLanguage } from '../i18n/LanguageContext';

interface VesselScheduleSectionProps {
  vessels: Vessel[];
  containers: RoleProjectedContainer[];
  terminals: TerminalInfo[];
  activeStatusTab: VesselStatus;
  onStatusTabChange: (status: VesselStatus) => void;
  selectedTerminal: TerminalId | 'all';
  onTerminalChange: (terminal: TerminalId | 'all') => void;
  onTrackContainer: (containerNo: string) => void;
  onExportVesselsCsv?: () => void;
}

const STATUS_TABS: { id: VesselStatus; labelAr: string; labelEn: string }[] = [
  { id: 'at_sea', labelAr: 'السفن القادمة في البحر', labelEn: 'Inbound at Sea' },
  { id: 'berthed', labelAr: 'السفن الراسية على الأرصفة', labelEn: 'Berthed Vessels' },
  { id: 'anchorage', labelAr: 'السفن في منطقة المخطاف', labelEn: 'At Anchorage' },
  { id: 'departed', labelAr: 'السفن المغادرة', labelEn: 'Departed Vessels' },
];

export function VesselScheduleSection({
  vessels,
  containers,
  terminals,
  activeStatusTab,
  onStatusTabChange,
  selectedTerminal,
  onTerminalChange,
  onTrackContainer,
  onExportVesselsCsv,
}: VesselScheduleSectionProps) {
  const { t, tx, isAr, formatDateTime, formatVesselStatus } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [inspectedVessel, setInspectedVessel] = useState<Vessel | null>(null);

  // Live 1-second countdown ticker
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const countsByStatus = useMemo(() => {
    return {
      at_sea: vessels.filter((v) => v.status === 'at_sea').length,
      berthed: vessels.filter((v) => v.status === 'berthed').length,
      anchorage: vessels.filter((v) => v.status === 'anchorage').length,
      departed: vessels.filter((v) => v.status === 'departed').length,
    };
  }, [vessels]);

  const filteredVessels = useMemo(() => {
    const base = filterVessels(vessels, activeStatusTab, selectedTerminal, '');
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((v) => {
      const hay = [
        v.name,
        v.imo,
        v.shippingLine,
        v.originPortAr,
        tx(v.originPortAr),
        v.nextPortAr,
        tx(v.nextPortAr),
        v.berthLabelAr,
        tx(v.berthLabelAr),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [vessels, activeStatusTab, selectedTerminal, searchQuery, tx]);

  const inspectedContainers = useMemo(() => {
    if (!inspectedVessel) return [];
    return containers.filter((c) => c.vesselId === inspectedVessel.id);
  }, [containers, inspectedVessel]);

  const hasFilters = selectedTerminal !== 'all' || searchQuery.trim().length > 0;

  return (
    <section
      id="vessels"
      className="scroll-mt-20 py-12 lg:py-14 bg-white dark:bg-[#0A192F]/80 border-y border-slate-200 dark:border-teal-300/15"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] mb-1.5">
              {t(
                'جدول الملاحة اليومي — تحديث حي من برج المراقبة VTS',
                'Daily Maritime Schedule — Live Feed from VTS Control Tower'
              )}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A192F] dark:text-slate-100 text-balance">
              {t('حركة السفن الحية في ميناء عدن', 'Live Vessel Traffic at Aden Port')}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
              <span>
                {t('التوقيت المحلي لعدن (AST / UTC+3)', 'Aden Local Time (AST / UTC+3)')}
              </span>
            </span>
            {onExportVesselsCsv && (
              <button
                type="button"
                onClick={onExportVesselsCsv}
                data-testid="export-vessels-csv-btn"
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-teal-300/20 bg-slate-50 dark:bg-[#112240] text-[#0A192F] dark:text-slate-100 hover:border-[#D4AF37] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{t('تصدير جدول السفن CSV', 'Export Vessel Schedule CSV')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Status Filter Tabs + Terminal Filter & Search */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-6">
          <div
            role="tablist"
            aria-label={t('تصنيف حركة السفن', 'Vessel traffic status tabs')}
            className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#061121] border border-slate-200/80 dark:border-teal-300/15 rounded-lg overflow-x-auto"
          >
            {STATUS_TABS.map((tab) => {
              const isActive = activeStatusTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onStatusTabChange(tab.id)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                    isActive
                      ? 'bg-[#0A192F] dark:bg-[#D4AF37] text-white dark:text-[#061121] shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0A192F] dark:hover:text-white hover:bg-white/70 dark:hover:bg-white/5'
                  }`}
                >
                  <span>{isAr ? tab.labelAr : tab.labelEn}</span>
                  <span
                    className={`font-mono-num text-xs ${
                      isActive
                        ? 'text-[#DFB55B] dark:text-[#061121]/80'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    ({countsByStatus[tab.id]})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <label htmlFor="vessel-search-input" className="sr-only">
                {t(
                  'بحث باسم السفينة أو رقم IMO أو الخط الملاحي',
                  'Search by vessel name, IMO number, or shipping line'
                )}
              </label>
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="vessel-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  'بحث بالسفينة، IMO، أو الميناء...',
                  'Search vessel, IMO, or port...'
                )}
                className="w-full sm:w-56 h-10 ps-9 pe-3 rounded-lg border border-slate-200 dark:border-teal-300/20 bg-slate-50 dark:bg-[#061121] text-xs sm:text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#112240] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label htmlFor="terminal-filter-select" className="sr-only">
                {t('تصفية حسب المحطة', 'Filter by terminal')}
              </label>
              <select
                id="terminal-filter-select"
                value={selectedTerminal}
                onChange={(e) =>
                  onTerminalChange(e.target.value as TerminalId | 'all')
                }
                className="w-full sm:w-auto h-10 px-3 rounded-lg border border-slate-200 dark:border-teal-300/20 bg-slate-50 dark:bg-[#061121] text-xs sm:text-sm text-[#0F172A] dark:text-slate-100 focus:bg-white dark:focus:bg-[#112240] focus:outline-none focus:border-[#0D9488] cursor-pointer"
              >
                <option value="all">
                  {t('جميع المحطات والأرصفة', 'All Terminals & Berths')}
                </option>
                {terminals.map((term) => (
                  <option key={term.id} value={term.id}>
                    {tx(term.nameAr)}
                  </option>
                ))}
              </select>
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  onTerminalChange('all');
                  setSearchQuery('');
                }}
                className="h-10 px-3 rounded-lg border border-slate-200 dark:border-teal-300/20 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0A192F] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/5 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('إعادة التصفية', 'Reset Filters')}</span>
              </button>
            )}
          </div>
        </div>

        {/* High-Density Vessel Data Table */}
        <div className="maritime-card rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse min-w-[980px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#061121]/80 border-b border-slate-200 dark:border-teal-300/15 text-xs font-bold text-slate-600 dark:text-slate-300">
                  <th className="py-3.5 px-4 text-start min-w-[210px]">
                    {t('السفينة ورقم IMO', 'Vessel & IMO')}
                  </th>
                  <th className="py-3.5 px-4 text-start min-w-[130px]">
                    {t('الخط الملاحي', 'Shipping Line')}
                  </th>
                  <th className="py-3.5 px-4 text-start">
                    {t('ميناء القدوم', 'Port of Origin')}
                  </th>
                  <th className="py-3.5 px-4 text-start">
                    {t('المحطة / الرصيف', 'Terminal / Berth')}
                  </th>
                  <th className="py-3.5 px-4 text-start">
                    {t('الموقع البحري الحالي', 'Current Sea Position')}
                  </th>
                  <th className="py-3.5 px-4 text-end">{t('السرعة', 'Speed')}</th>
                  <th className="py-3.5 px-4 text-end">
                    {activeStatusTab === 'at_sea' ||
                    activeStatusTab === 'anchorage'
                      ? t('العد التنازلي للوصول (ETA)', 'ETA Countdown')
                      : activeStatusTab === 'berthed'
                        ? t('تقدم العمليات / المغادرة', 'Ops Progress / ETD')
                        : t('وقت المغادرة (ATD)', 'Departure Time (ATD)')}
                  </th>
                  <th className="py-3.5 px-4 text-center">
                    {t('التفاصيل', 'Details')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-teal-300/10 text-sm">
                {filteredVessels.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 px-6 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <Ship className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                          {t(
                            'لا توجد سفن مطابقة لمعايير التصفية الحالية في هذا القسم',
                            'No vessels match the current filters in this tab'
                          )}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {t(
                            'يمكنك تبديل تبويب حالة السفن أو إعادة تعيين محطة التصفية لعرض جميع السفن.',
                            'Try switching vessel status tabs or resetting the terminal filter to view all vessels.'
                          )}
                        </p>
                        {hasFilters && (
                          <button
                            type="button"
                            onClick={() => {
                              onTerminalChange('all');
                              setSearchQuery('');
                            }}
                            className="mt-1 px-4 py-2 text-xs font-semibold rounded-lg bg-[#0A192F] dark:bg-[#D4AF37] text-white dark:text-[#061121] hover:opacity-90 cursor-pointer"
                          >
                            {t('عرض جميع المحطات', 'Show All Terminals')}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredVessels.map((vessel) => {
                    const countdown = formatEtaCountdown(vessel.etaIso, nowMs);
                    const etdCountdown = formatEtaCountdown(vessel.etdIso, nowMs);

                    return (
                      <tr
                        key={vessel.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-display font-bold text-[#0A192F] dark:text-slate-100 whitespace-nowrap">
                            {vessel.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-1 whitespace-nowrap">
                            <span className="font-mono-num">{vessel.imo}</span>
                            <span aria-hidden="true">·</span>
                            <span>{tx(vessel.vesselTypeAr)}</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <div className="font-medium text-slate-800 dark:text-slate-200">
                            {vessel.shippingLine}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {t('علم:', 'Flag:')} {tx(vessel.flagAr)}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <div className="text-slate-800 dark:text-slate-200 font-medium">
                            {tx(vessel.originPortAr)}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {t('التالي:', 'Next:')} {tx(vessel.nextPortAr)}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <div className="text-slate-800 dark:text-slate-200 font-medium">
                            {tx(vessel.berthLabelAr)}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            {t('الغاطس:', 'Draft:')} {vessel.draftMeters} {t('م', 'm')} ·{' '}
                            {tx(vessel.teuOrCapacityLabel)}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top max-w-[260px]">
                          <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-snug">
                            {tx(vessel.currentLocationAr)}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top text-end whitespace-nowrap">
                          <span className="font-mono-num text-sm font-semibold text-[#0A192F] dark:text-sky-300">
                            {vessel.speedKnots.toFixed(1)} kn
                          </span>
                        </td>

                        <td className="py-3.5 px-4 align-top text-end whitespace-nowrap">
                          {vessel.status === 'at_sea' ||
                          vessel.status === 'anchorage' ? (
                            <div>
                              <div className="font-mono-num text-sm font-bold text-[#0F766E] dark:text-[#14B8A6]">
                                {tx(countdown.label)}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {formatDateTime(vessel.etaIso, {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </div>
                            </div>
                          ) : vessel.status === 'berthed' ? (
                            <div>
                              <div className="text-xs font-semibold text-[#0A192F] dark:text-slate-200 tabular-nums">
                                {t('إنجاز التفريغ:', 'Discharge:')} {vessel.operationProgressPct ?? 60}%
                              </div>
                              <div className="w-28 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden ms-auto mt-1.5">
                                <div
                                  className="h-full bg-[#14B8A6] rounded-full"
                                  style={{
                                    width: `${vessel.operationProgressPct ?? 60}%`,
                                  }}
                                />
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono-num">
                                ETD: {tx(etdCountdown.label)}
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                {formatDateTime(vessel.etdIso, {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {t('باتجاه', 'Bound for')} {tx(vessel.nextPortAr)}
                              </div>
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 align-top text-center">
                          <button
                            type="button"
                            onClick={() => setInspectedVessel(vessel)}
                            aria-label={t(
                              `عرض تفاصيل السفينة ${vessel.name}`,
                              `View vessel details for ${vessel.name}`
                            )}
                            className="px-3 py-1.5 text-xs font-semibold text-[#0A192F] dark:text-slate-100 border border-slate-300 dark:border-teal-300/20 hover:border-[#D4AF37] hover:bg-slate-50 dark:hover:bg-white/5 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            {t('التفاصيل', 'Details')}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Vessel Operational Details Modal */}
      {inspectedVessel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="vessel-modal-title"
          className="fixed inset-0 z-50 bg-[#06101F]/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInspectedVessel(null)}
        >
          <div
            className="bg-white dark:bg-[#112240] rounded-xl max-w-2xl w-full max-h-[88vh] overflow-y-auto border border-slate-200 dark:border-teal-300/20 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0A192F] text-white p-5 sm:p-6 flex items-start justify-between gap-4 border-b border-teal-300/15">
              <div>
                <div className="text-xs text-[#DFB55B] font-semibold mb-1">
                  {t('بطاقة العمليات البحرية', 'Maritime Operations Card')} —{' '}
                  {formatVesselStatus(inspectedVessel.status)}
                </div>
                <h3
                  id="vessel-modal-title"
                  className="font-display text-xl font-bold"
                >
                  {inspectedVessel.name}
                </h3>
                <div className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-2">
                  <span className="font-mono-num">{inspectedVessel.imo}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">MMSI {inspectedVessel.mmsi}</span>
                  <span aria-hidden="true">·</span>
                  <span>{inspectedVessel.shippingLine}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectedVessel(null)}
                aria-label={t('إغلاق نافذة تفاصيل السفينة', 'Close vessel details modal')}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm pb-5 border-b border-slate-100 dark:border-teal-300/10">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t('المحطة والرصيف', 'Terminal & Berth')}
                  </div>
                  <div className="font-semibold text-[#0A192F] dark:text-slate-100 mt-0.5">
                    {tx(inspectedVessel.berthLabelAr)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t('ميناء القدوم', 'Origin Port')}
                  </div>
                  <div className="font-semibold text-[#0A192F] dark:text-slate-100 mt-0.5">
                    {tx(inspectedVessel.originPortAr)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t('الوكيل الملاحي في عدن', 'Aden Shipping Agent')}
                  </div>
                  <div className="font-semibold text-[#0A192F] dark:text-slate-100 mt-0.5">
                    {tx(inspectedVessel.shippingAgentAr)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t('الطول الكلي / الغاطس', 'LOA / Draft')}
                  </div>
                  <div className="font-mono-num font-semibold text-[#0A192F] dark:text-slate-100 mt-0.5">
                    {inspectedVessel.loaMeters}m / {inspectedVessel.draftMeters}m
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t('الحمولة التصميمية', 'Design Capacity')}
                  </div>
                  <div className="font-semibold text-[#0A192F] dark:text-slate-100 mt-0.5 tabular-nums">
                    {tx(inspectedVessel.teuOrCapacityLabel)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t('السرعة الحالية', 'Current Speed')}
                  </div>
                  <div className="font-mono-num font-semibold text-[#0F766E] dark:text-[#14B8A6] mt-0.5">
                    {inspectedVessel.speedKnots.toFixed(1)} Knots
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#14B8A6]" />
                  <span>{t('الموقع الملاحي وملخص العملية', 'Position & Cargo Summary')}</span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {tx(inspectedVessel.currentLocationAr)} — {tx(inspectedVessel.cargoSummaryAr)}.
                </p>
              </div>

              {/* Linked containers on this vessel */}
              <div className="pt-4 border-t border-slate-100 dark:border-teal-300/10">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-display text-sm font-bold text-[#0A192F] dark:text-slate-100 flex items-center gap-1.5">
                    <Anchor className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
                    <span>
                      {t('الحاويات المرتبطة بهذه السفينة', 'Linked Containers on Vessel')} (
                      {inspectedContainers.length})
                    </span>
                  </h4>
                </div>
                {inspectedContainers.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t(
                      'سفينة بضائع سائبة / مشتقات نفطية — لا تحمل حاويات قياسية مسجلة في نظام التتبع.',
                      'Bulk cargo / petroleum tanker — no ISO containers registered in the tracking system.'
                    )}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-teal-300/10 border border-slate-200 dark:border-teal-300/15 rounded-lg overflow-hidden">
                    {inspectedContainers.map((c) => (
                      <div
                        key={c.containerNo}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-slate-50/50 dark:bg-[#061121]/60 hover:bg-slate-50 dark:hover:bg-white/5"
                      >
                        <div>
                          <span className="font-mono-num text-sm font-bold text-[#0A192F] dark:text-slate-100">
                            {c.containerNo}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 ms-2">
                            {c.specType}
                            {c.temperatureC !== undefined ? ` (${c.temperatureC}°C)` : ''} ·{' '}
                            {tx(c.statusLabelAr)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setInspectedVessel(null);
                            onTrackContainer(c.containerNo);
                          }}
                          className="text-xs font-bold text-[#0F766E] dark:text-[#DFB55B] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          {t('تتبع الحاوية', 'Track Container')}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
