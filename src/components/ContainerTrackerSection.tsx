import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Lock,
  Package,
  Search,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Unlock,
} from 'lucide-react';
import { RoleProjectedContainer, UserAccount } from '../types/port';
import { searchContainers } from '../utils/portLogic';
import { useLanguage } from '../i18n/LanguageContext';

interface ContainerTrackerSectionProps {
  containers: RoleProjectedContainer[];
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  currentUser: UserAccount | null;
  onOpenAuth: () => void;
  onOpenDashboard: () => void;
  onSendToTariff: (container: {
    size: '20ft' | '40ft';
    cargoType: 'dry' | 'reefer';
    storageDays: number;
  }) => void;
}

const FEATURED_CONTAINERS = [
  { iso: 'MSKU9043215', hintAr: 'في البحر · 40\' HC', hintEn: 'At Sea · 40\' HC' },
  {
    iso: 'CMAU4512980',
    hintAr: 'معاينة جمركية · مبرد -18°C',
    hintEn: 'Customs Inspection · Reefer -18°C',
  },
  {
    iso: 'MSCU7731042',
    hintAr: 'في البحر · مبرد +4°C',
    hintEn: 'At Sea · Reefer +4°C',
  },
  { iso: 'HLCU3398120', hintAr: 'في البحر · 20\' Dry', hintEn: 'At Sea · 20\' Dry' },
  {
    iso: 'OOLU6194823',
    hintAr: 'تسديد الرسوم · مبرد -20°C',
    hintEn: 'Fee Payment · Reefer -20°C',
  },
  {
    iso: 'PONU2047891',
    hintAr: 'خروج من البوابة · 20\' Dry',
    hintEn: 'Gate Out · 20\' Dry',
  },
];

export function ContainerTrackerSection({
  containers,
  searchQuery,
  onSearchQueryChange,
  currentUser,
  onOpenAuth,
  onOpenDashboard,
  onSendToTariff,
}: ContainerTrackerSectionProps) {
  const { t, tx, isAr, formatDateTime, formatRole } = useLanguage();
  const [inputValue, setInputValue] = useState(searchQuery);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [lastSyncedQuery, setLastSyncedQuery] = useState(searchQuery);
  if (searchQuery !== lastSyncedQuery) {
    setLastSyncedQuery(searchQuery);
    setInputValue(searchQuery);
    setValidationError(null);
  }

  const matchedContainers = useMemo(
    () => searchContainers(containers, searchQuery),
    [containers, searchQuery]
  );

  const selected = matchedContainers[0] ?? null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) {
      setValidationError(
        'يرجى إدخال رقم حاوية (ISO 6346) أو رقم بوليصة شحن للبحث.'
      );
      return;
    }
    setValidationError(null);
    onSearchQueryChange(trimmed);
  };

  const handleSelectQuickContainer = (iso: string) => {
    setValidationError(null);
    setInputValue(iso);
    onSearchQueryChange(iso);
  };

  const formatStepDate = (iso: string | null) =>
    iso ? formatDateTime(iso) : t('قيد الانتظار', 'Pending');

  return (
    <section
      id="tracker"
      className="scroll-mt-20 py-12 lg:py-14 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] mb-1.5">
            {t('نظام التتبع العام للحاويات — ISO 6346', 'Public Container Tracking System — ISO 6346')}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A192F] dark:text-slate-100 text-balance">
            {t('تتبع الحاويات ومراحل التخليص الملاحي', 'Container Tracking & Clearance Stages')}
          </h2>
        </div>

        <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
          {currentUser ? (
            <>
              <Unlock className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6] shrink-0" />
              <span className="font-semibold text-[#0F766E] dark:text-[#14B8A6]">
                {t(
                  `صلاحية الجلسة النشطة: ${formatRole(currentUser.role)} — عزل البيانات مُطبّق من الخادم`,
                  `Active Session Role: ${formatRole(currentUser.role)} — Server-Enforced Data Isolation`
                )}
              </span>
            </>
          ) : (
            <>
              <Lock className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              <span>
                {t(
                  'بوابة الزوار العامة — بيانات المستورد وبيان البضائع محجوبة بالكامل من الخادم',
                  'Public Visitor Gate — Importer identity and cargo manifest are redacted server-side'
                )}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Search Card */}
      <div className="maritime-card rounded-xl p-5 sm:p-6 mb-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <label htmlFor="tracker-search-input" className="sr-only">
                {t('رقم الحاوية أو بوليصة الشحن', 'Container Number or Bill of Lading')}
              </label>
              <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="tracker-search-input"
                type="text"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder={t(
                  'ابحث برقم الحاوية (مثال: MSKU9043215) أو بوليصة الشحن (BL-SHA-2026-4512)',
                  'Search by Container No. (e.g. MSKU9043215) or Bill of Lading (BL-SHA-2026-4512)'
                )}
                className="w-full h-11 ps-10 pe-4 rounded-lg border border-slate-300 dark:border-teal-300/20 bg-slate-50 dark:bg-[#061121] text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#0A192F] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
              />
            </div>
            <button
              type="submit"
              className="h-11 px-6 rounded-lg bg-[#0A192F] dark:bg-[#D4AF37] hover:bg-[#112240] dark:hover:bg-[#DFB55B] text-white dark:text-[#061121] font-display text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('بحث وتتبع', 'Search & Track')}
            </button>
          </div>

          {validationError && (
            <p role="alert" className="text-xs font-medium text-red-700 dark:text-red-300">
              {tx(validationError)}
            </p>
          )}

          {/* Quick-pick real ISO containers */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">
              {t('حاويات مسجلة للعرض السريع:', 'Quick-Pick Registered Containers:')}
            </span>
            {FEATURED_CONTAINERS.map((item) => {
              const isSelected = selected?.containerNo === item.iso;
              return (
                <button
                  key={item.iso}
                  type="button"
                  onClick={() => handleSelectQuickContainer(item.iso)}
                  className={`px-2.5 py-1.5 rounded-md border text-xs transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#0A192F] dark:bg-[#D4AF37] text-white dark:text-[#061121] border-[#0A192F] dark:border-[#D4AF37]'
                      : 'bg-slate-50 dark:bg-[#061121] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-teal-300/15 hover:border-slate-400 dark:hover:border-teal-300/40'
                  }`}
                >
                  <span className="font-mono-num font-semibold">{item.iso}</span>
                  <span
                    className={
                      isSelected
                        ? 'text-slate-300 dark:text-[#061121]/80 ms-1.5'
                        : 'text-slate-500 dark:text-slate-400 ms-1.5'
                    }
                  >
                    · {isAr ? item.hintAr : item.hintEn}
                  </span>
                </button>
              );
            })}
          </div>
        </form>
      </div>

      {/* Results View */}
      {!selected ? (
        <div className="maritime-card rounded-xl p-10 text-center">
          <Package className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-[#0A192F] dark:text-slate-100 mb-1">
            {t(
              `لم يتم العثور على حاوية مطابقة للرقم "${searchQuery}"`,
              `No container found matching "${searchQuery}"`
            )}
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-5">
            {t(
              'تأكد من إدخال رقم الحاوية المكون من 4 أحرف و7 أرقام وفق معيار ISO 6346 (مثل MSKU9043215) أو رقم بوليصة الشحن المسجل.',
              'Ensure you enter a valid ISO 6346 container number (4 letters + 7 digits, e.g. MSKU9043215) or a registered Bill of Lading.'
            )}
          </p>
          <button
            type="button"
            onClick={() => handleSelectQuickContainer('MSKU9043215')}
            className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0A192F] dark:bg-[#D4AF37] text-white dark:text-[#061121] hover:opacity-90 cursor-pointer"
          >
            {t('عرض مثال تتبع (MSKU9043215)', 'Load Sample Container (MSKU9043215)')}
          </button>
        </div>
      ) : (
        <div className="maritime-card rounded-xl overflow-hidden">
          {matchedContainers.length > 1 && (
            <div className="px-6 py-3 bg-slate-50 dark:bg-[#061121]/80 border-b border-slate-200 dark:border-teal-300/15 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-600 dark:text-slate-300 font-semibold">
                {t('نتائج مطابقة', 'Matching Results')} ({matchedContainers.length}):
              </span>
              {matchedContainers.slice(0, 6).map((c) => (
                <button
                  key={c.containerNo}
                  type="button"
                  onClick={() => handleSelectQuickContainer(c.containerNo)}
                  className="font-mono-num underline text-[#0F766E] dark:text-[#14B8A6] hover:text-[#0A192F] dark:hover:text-white cursor-pointer"
                >
                  {c.containerNo}
                </button>
              ))}
            </div>
          )}

          {/* Top Operational Summary Header */}
          <div className="p-6 border-b border-slate-200 dark:border-teal-300/15 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                <span>
                  {t('بوليصة الشحن:', 'Bill of Lading:')}{' '}
                  <strong className="font-mono-num text-slate-700 dark:text-slate-200">
                    {selected.billOfLading}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>{selected.shippingLine}</span>
                <span aria-hidden="true">·</span>
                <span>{selected.specType}</span>
                {selected.temperatureC !== undefined && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-sky-700 dark:text-sky-300">
                      <Snowflake className="w-3.5 h-3.5" />
                      <span className="font-mono-num">
                        {selected.temperatureC > 0
                          ? `+${selected.temperatureC}`
                          : selected.temperatureC}
                        °C
                      </span>
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-baseline gap-3">
                <h3 className="font-mono-num text-2xl sm:text-3xl font-bold text-[#0A192F] dark:text-white tracking-tight">
                  {selected.containerNo}
                </h3>
                <span className="text-sm font-bold text-[#0F766E] dark:text-[#14B8A6]">
                  {tx(selected.statusLabelAr)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  onSendToTariff({
                    size: selected.size,
                    cargoType: selected.cargoType,
                    storageDays: Math.max(selected.storageDays, 1),
                  })
                }
                className="px-4 py-2 text-xs font-bold text-[#0A192F] dark:text-slate-100 border border-slate-300 dark:border-teal-300/20 hover:border-[#D4AF37] hover:bg-slate-50 dark:hover:bg-white/5 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <span>
                  {t(
                    'احسب التعرفة والأرضيات لهذه الحاوية',
                    'Calculate Tariff & Demurrage for Container'
                  )}
                </span>
                {isAr ? (
                  <ArrowLeft className="w-3.5 h-3.5" />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Core Operational Particulars */}
          <div
            className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x ${
              isAr ? 'sm:divide-x-reverse' : ''
            } divide-slate-200 dark:divide-teal-300/15 border-b border-slate-200 dark:border-teal-300/15 bg-slate-50/60 dark:bg-[#061121]/60 text-sm`}
          >
            <div className="p-4 text-start">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                {t('السفينة الناقلة', 'Carrier Vessel')}
              </div>
              <div className="font-display font-bold text-[#0A192F] dark:text-slate-100">
                {selected.vesselName}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                <span className="font-mono-num">{selected.vesselImo}</span>
              </div>
            </div>

            <div className="p-4 text-start">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                {t('المحطة المستقبلة', 'Receiving Terminal')}
              </div>
              <div className="font-semibold text-[#0A192F] dark:text-slate-100">
                {tx(selected.terminalNameAr)}
              </div>
            </div>

            <div className="p-4 text-start">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                {t('ميناء الشحن', 'Port of Loading')}
              </div>
              <div className="font-semibold text-[#0A192F] dark:text-slate-100">
                {tx(selected.originPortAr)}
              </div>
            </div>

            <div className="p-4 text-start">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                {t('الوزن القائم', 'Gross Weight')}
              </div>
              <div className="font-semibold text-[#0A192F] dark:text-slate-100">
                <span className="font-mono-num">
                  {selected.grossWeightKg.toLocaleString('en-US')} kg
                </span>
              </div>
            </div>

            <div className="p-4 text-start">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                {t('موعد الوصول (ETA)', 'Arrival (ETA)')}
              </div>
              <div className="text-xs font-semibold text-[#0A192F] dark:text-slate-100 tabular-nums">
                {formatStepDate(selected.etaIso)}
              </div>
            </div>

            <div className="p-4 text-start">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                {t('أيام البقاء بالساحة', 'Yard Dwell Days')}
              </div>
              <div className="font-semibold text-[#0A192F] dark:text-slate-100 tabular-nums">
                <span className="font-mono-num">{selected.storageDays}</span>{' '}
                <span>
                  {isAr
                    ? selected.storageDays >= 3 && selected.storageDays <= 10
                      ? 'أيام'
                      : 'يوم'
                    : selected.storageDays === 1
                      ? 'day'
                      : 'days'}
                </span>
              </div>
            </div>
          </div>

          {/* 6-Stage Visual Tracking Timeline */}
          <div className="p-6 border-b border-slate-200 dark:border-teal-300/15">
            <h4 className="font-display text-sm font-bold text-[#0A192F] dark:text-slate-100 mb-5">
              {t(
                'المسار الزمني ومراحل الإفراج (6 مراحل تشغيلية)',
                'Clearance Timeline & Release Stages (6 Operational Milestones)'
              )}
            </h4>

            <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
              {selected.timeline.map((step, idx) => {
                const isDone = step.completed;
                const isCurrent = step.isCurrent;

                return (
                  <li
                    key={step.stage}
                    className={`relative p-4 rounded-lg border transition-colors ${
                      isCurrent
                        ? 'bg-[#0A192F] dark:bg-[#061121] text-white border-[#0A192F] dark:border-[#D4AF37]/60'
                        : isDone
                          ? 'bg-teal-50/50 dark:bg-teal-950/30 text-[#0A192F] dark:text-slate-100 border-teal-200 dark:border-teal-500/30'
                          : 'bg-slate-50/70 dark:bg-[#061121]/40 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono-num font-bold ${
                          isCurrent
                            ? 'bg-[#DFB55B] text-[#0A192F]'
                            : isDone
                              ? 'bg-[#0D9488] text-white'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {isDone ? <Check className="w-4 h-4" /> : idx + 1}
                      </span>

                      <span
                        className={`text-[11px] font-semibold ${
                          isCurrent
                            ? 'text-[#DFB55B]'
                            : isDone
                              ? 'text-[#0F766E] dark:text-[#14B8A6]'
                              : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {isCurrent
                          ? t('المرحلة الحالية', 'Current')
                          : isDone
                            ? t('مكتمل', 'Done')
                            : t('مجدول', 'Upcoming')}
                      </span>
                    </div>

                    <div
                      className={`font-display text-sm font-bold leading-snug mb-1.5 ${
                        isCurrent
                          ? 'text-white'
                          : isDone
                            ? 'text-[#0A192F] dark:text-slate-100'
                            : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {tx(step.labelAr)}
                    </div>

                    <div
                      className={`text-xs mb-2 ${
                        isCurrent ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {tx(step.locationAr)}
                    </div>

                    <div
                      className={`text-[11px] flex items-center gap-1 tabular-nums ${
                        isCurrent ? 'text-teal-300' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{formatStepDate(step.timestampIso)}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Server-Enforced RBAC Redaction vs Authorized Manifest Panel */}
          {selected.isRedactedForPublic ? (
            <div
              data-testid="public-privacy-notice"
              className="p-6 bg-slate-50 dark:bg-[#061121]/70 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-[#A97B22] dark:text-[#DFB55B] shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-display text-sm font-bold text-[#0A192F] dark:text-slate-100 mb-1">
                    {currentUser
                      ? t(
                          'سياسة عزل البيانات حسب الصلاحية — هذه الحاوية خارج نطاق حسابك التجاري',
                          'Role-Based Isolation Policy — This container is outside your commercial account scope'
                        )
                      : t(
                          'سياسة أمن بيانات الميناء — بيانات المستورد والمانيفست محجوبة للزوار',
                          'Port Data Security Policy — Importer & Manifest Details Redacted for Visitors'
                        )}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                    {t(
                      'حفاظاً على السرية التجارية وأمن سلاسل الإمداد، تُعرض الحالة التشغيلية واسم السفينة وموعد الوصول فقط. لا تُرسل بيانات المستورد، وصف البضائع التفصيلي، البند الجمركي (HS Code)، أو القيمة الجمركية من الخادم إلا لموظفي الجمارك وإدارة الميناء أو صاحب الشحنة والوكيل المعين لها.',
                      'To protect commercial confidentiality and supply-chain security, only operational status, vessel name, and ETA are shown publicly. Importer identity, cargo descriptions, HS Codes, and customs valuations are released server-side solely to Customs Officers, Port Admin, or the assigned importer/agent.'
                    )}
                  </p>
                </div>
              </div>
              {!currentUser ? (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="px-4 py-2.5 text-xs font-bold rounded-lg bg-[#0A192F] dark:bg-[#D4AF37] hover:bg-[#112240] dark:hover:bg-[#DFB55B] text-white dark:text-[#061121] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('تسجيل الدخول حسب الدور', 'Sign In by Role')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="px-4 py-2.5 text-xs font-bold rounded-lg bg-[#0A192F] dark:bg-[#D4AF37] hover:bg-[#112240] dark:hover:bg-[#DFB55B] text-white dark:text-[#061121] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('الانتقال إلى لوحة التحكم', 'Go to Role Dashboard')}
                </button>
              )}
            </div>
          ) : (
            <div
              data-testid="authorized-manifest-panel"
              className="p-6 bg-[#0A192F]/[0.03] dark:bg-[#061121]/80 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-teal-300/15">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#0F766E] dark:text-[#14B8A6]" />
                  <div>
                    <h4 className="font-display text-sm font-bold text-[#0A192F] dark:text-slate-100">
                      {t(
                        `بيان البضائع والمانيفست الجمركي (مُصرح به وفق صلاحية: ${
                          currentUser ? formatRole(currentUser.role) : ''
                        })`,
                        `Customs Cargo Manifest (Authorized for Role: ${
                          currentUser ? formatRole(currentUser.role) : ''
                        })`
                      )}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t('رقم البيان الجمركي:', 'Customs Declaration No.:')}{' '}
                      <span className="font-mono-num font-semibold text-slate-700 dark:text-slate-200">
                        {selected.customsDeclarationNo}
                      </span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('إدارة الإجراءات في لوحة التحكم', 'Manage in Role Dashboard')}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
                <div className="text-start">
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                    {t('اسم المستورد', 'Importer Name')}
                  </div>
                  <div className="font-bold text-[#0A192F] dark:text-slate-100">
                    {tx(selected.importerNameAr)}
                  </div>
                </div>
                <div className="text-start">
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                    {t('الوكيل الملاحي', 'Shipping Agent')}
                  </div>
                  <div className="font-semibold text-[#0A192F] dark:text-slate-100">
                    {tx(selected.shippingAgentAr)}
                  </div>
                </div>
                <div className="text-start">
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                    {t('البند الجمركي (HS Code) / القيمة', 'HS Code / Customs Value')}
                  </div>
                  <div className="font-semibold text-[#0A192F] dark:text-slate-100">
                    <span className="font-mono-num">
                      {selected.hsCode} · $
                      {selected.customsValueUsd.toLocaleString('en-US')}
                    </span>
                  </div>
                </div>
                <div className="text-start">
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                    {t('موقع الساحة (Yard Bay)', 'Yard Bay Location')}
                  </div>
                  <div className="font-semibold text-[#0F766E] dark:text-[#14B8A6]">
                    <span className="font-mono-num">{tx(selected.yardBay)}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200/80 dark:border-teal-300/15">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {t('وصف البضاعة التفصيلي (Cargo Manifest)', 'Detailed Cargo Manifest')}
                </div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {tx(selected.cargoManifestAr)}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
