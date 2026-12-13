import { FormEvent, useState } from 'react';
import {
  Anchor,
  Compass,
  Eye,
  Search,
  ShieldCheck,
  Waves,
  Wind,
} from 'lucide-react';
import { MarineWeather } from '../types/port';
import { useLanguage } from '../i18n/LanguageContext';

interface HeroSectionProps {
  weather: MarineWeather;
  kpiCounts: {
    berthed: number;
    atSea: number;
    anchorage: number;
    containersTotal: number;
  };
  onQuickSearch: (query: string) => void;
}

const SAMPLE_CONTAINERS = [
  'MSKU9043215',
  'CMAU4512980',
  'MSCU7731042',
  'HLCU3398120',
];

export function HeroSection({
  weather,
  kpiCounts,
  onQuickSearch,
}: HeroSectionProps) {
  const { t, tx } = useLanguage();
  const [query, setQuery] = useState('');
  const [imgError, setImgError] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onQuickSearch(query.trim());
  };

  const handleSampleClick = (iso: string) => {
    setQuery(iso);
    onQuickSearch(iso);
  };

  return (
    <section id="top" className="relative bg-[#0A192F] text-white overflow-hidden">
      {/* Background photograph with measured dark navy contrast scrim */}
      <div className="absolute inset-0">
        {!imgError ? (
          <img
            src="/src/assets/images/aden_port_hero_1797084517369.jpg"
            alt={t(
              'منظر جوي لمحطة عدن للحاويات وخليج عدن في اليمن',
              'Aerial view of Aden Container Terminal and the Gulf of Aden in Yemen'
            )}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center opacity-50"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#06101F] via-[#0A192F] to-[#112240]" />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-l from-[#06101F]/95 via-[#0A192F]/85 to-[#0A192F]/75"
          aria-hidden="true"
        />
        <div
          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0A192F] to-transparent"
          aria-hidden="true"
        />
      </div>

      <div className="relative max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        {/* Main Hero Split: Authority Search & Gulf of Aden Weather Widget */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Primary Column (7 cols) */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              {/* Authority Kicker & Operational Status */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-sm text-slate-300 mb-4">
                <span className="font-medium text-[#DFB55B]">
                  {t(
                    'مؤسسة موانئ خليج عدن اليمنية',
                    'Yemen Gulf of Aden Ports Corporation'
                  )}
                </span>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-teal-300">
                  <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>{tx(weather.navigationStatusAr)}</span>
                </span>
                <span aria-hidden="true" className="hidden sm:inline text-slate-500">
                  ·
                </span>
                <span className="hidden sm:inline text-slate-300">
                  {t('بوابة الخدمات الملاحية العامة', 'Public Maritime Services Portal')}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-extrabold leading-[1.2] text-white text-balance mb-4 max-w-2xl">
                {t('نظام إدارة ميناء عدن الذكي', 'Aden Smart Port Management System')}
              </h1>

              <p className="text-slate-200/90 text-base sm:text-lg leading-relaxed max-w-2xl mb-7">
                {t(
                  'المنصة الموحدة لمتابعة حركة السفن الحية في خليج عدن، تتبع الحاويات وبوالص الشحن، وحساب رسوم المناولة والأرضيات في محطة عدن للحاويات، ميناء المعلا، وميناء الزيت بالبريقة.',
                  'The unified platform for live vessel traffic monitoring in the Gulf of Aden, ISO container & Bill of Lading tracking, and handling/demurrage tariff estimation across ACT, Ma\'alla Terminal, and Oil Harbor.'
                )}
              </p>
            </div>

            {/* Prominent Quick Container & B/L Search Bar */}
            <div className="bg-white dark:bg-[#112240]/95 rounded-xl p-5 sm:p-6 text-[#0F172A] dark:text-white shadow-xl border border-slate-200/80 dark:border-[#64FFDA]/20">
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="hero-container-search"
                    className="font-display text-sm font-bold text-[#0A192F] dark:text-white"
                  >
                    {t(
                      'التتبع السريع للحاويات وبوالص الشحن',
                      'Quick Container & Bill of Lading Tracking'
                    )}{' '}
                    <span className="font-mono-num text-xs font-semibold text-slate-600 dark:text-[#DFB55B]">
                      (ISO 6346 / B/L)
                    </span>
                  </label>
                  <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
                    {t(
                      'متاح للزوار والتجار دون تسجيل دخول',
                      'Available to visitors and traders without sign-in'
                    )}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="hero-container-search"
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t(
                        'أدخل رقم الحاوية (مثال: MSKU9043215) أو بوليصة الشحن',
                        'Enter Container No. (e.g. MSKU9043215) or Bill of Lading'
                      )}
                      className="w-full h-12 ps-10 pe-4 rounded-lg border border-slate-300 dark:border-[#64FFDA]/20 bg-slate-50 dark:bg-[#061121] text-sm text-[#0F172A] dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-[#0A192F] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20 transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-12 px-6 rounded-lg bg-[#D4AF37] hover:bg-[#C99A3B] text-[#061121] font-display text-sm font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14B8A6]"
                  >
                    {t('تتبع الشحنة', 'Track Shipment')}
                  </button>
                </div>

                {/* Quick sample containers */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-1 text-xs text-slate-500 dark:text-slate-400">
                  <span>{t('نماذج فورية:', 'Quick Samples:')}</span>
                  {SAMPLE_CONTAINERS.map((iso) => (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => handleSampleClick(iso)}
                      className="font-mono-num text-xs font-medium text-[#0F766E] dark:text-[#5EEAD4] hover:text-[#0A192F] dark:hover:text-[#DFB55B] underline decoration-teal-600/40 underline-offset-4 px-1.5 py-0.5 rounded hover:bg-teal-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      {iso}
                    </button>
                  ))}
                </div>
              </form>
            </div>
          </div>

          {/* Secondary Column (5 cols): Gulf of Aden Marine Weather & Tide Panel */}
          <aside
            aria-label={t(
              'نشرة الأرصاد البحرية وحالة المد والجزر في خليج عدن',
              'Gulf of Aden marine weather and tide bulletin'
            )}
            className="lg:col-span-5 bg-[#112240]/90 backdrop-blur-md border border-white/12 rounded-xl p-5 sm:p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
                <div>
                  <h2 className="font-display text-base font-bold text-white">
                    {t(
                      'الأرصاد البحرية والمد والجزر — خليج عدن',
                      'Marine Weather & Tides — Gulf of Aden'
                    )}
                  </h2>
                  <p className="text-xs text-slate-300 mt-1">
                    {tx(weather.updatedAtLabel)}
                  </p>
                </div>
                <span className="font-mono-num text-xs text-[#DFB55B] shrink-0">
                  12°47′N 044°58′E
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 py-5 border-b border-white/10">
                <div className="space-y-1 text-start">
                  <div className="flex items-center gap-1.5 text-xs text-slate-300">
                    <Wind className="w-4 h-4 text-[#DFB55B]" />
                    <span>{t('سرعة الرياح', 'Wind Speed')}</span>
                  </div>
                  <div className="text-xl font-semibold text-white">
                    <span className="font-mono-num">{weather.windSpeedKnots} kn</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    {tx(weather.windDirectionAr)}
                  </div>
                </div>

                <div className="space-y-1 text-start">
                  <div className="flex items-center gap-1.5 text-xs text-slate-300">
                    <Waves className="w-4 h-4 text-teal-400" />
                    <span>{t('ارتفاع الموج', 'Wave Height')}</span>
                  </div>
                  <div className="text-xl font-semibold text-white">
                    <span className="font-mono-num">{weather.waveHeightMeters.toFixed(1)} m</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    {t('بحر هادئ إلى معتدل', 'Calm to moderate seas')}
                  </div>
                </div>

                <div className="space-y-1 text-start">
                  <div className="flex items-center gap-1.5 text-xs text-slate-300">
                    <Eye className="w-4 h-4 text-teal-400" />
                    <span>{t('مدى الرؤية البحرية', 'Sea Visibility')}</span>
                  </div>
                  <div className="text-xl font-semibold text-white">
                    <span className="font-mono-num">{weather.visibilityNm} NM</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    {t('رؤية واضحة للقناة', 'Clear channel visibility')}
                  </div>
                </div>

                <div className="space-y-1 text-start">
                  <div className="flex items-center gap-1.5 text-xs text-slate-300">
                    <Compass className="w-4 h-4 text-[#DFB55B]" />
                    <span>{t('حالة المد والجزر', 'Tide Status')}</span>
                  </div>
                  <div className="text-base font-bold text-white tabular-nums">
                    {tx(weather.tideStateAr)}
                  </div>
                  <div className="text-xs text-slate-400">
                    {t('المد القادم:', 'Next High Tide:')} {tx(weather.nextHighTideTime)}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 flex items-center justify-between gap-4 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <Anchor className="w-4 h-4 text-teal-400 shrink-0" />
                <span>{tx(weather.navigationDetailAr)}</span>
              </div>
            </div>
          </aside>
        </div>

        {/* Full-Width 4-Column Operational Summary Strip below hero split */}
        <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <div className="text-xs text-slate-400 mb-1">
              {t('السفن الراسية على الأرصفة', 'Berthed Vessels')}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono-num text-2xl sm:text-3xl font-semibold text-white">
                {kpiCounts.berthed}
              </span>
              <span className="text-xs text-teal-300">
                {t('تحت التفريغ والشحن', 'Loading & discharging')}
              </span>
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400 mb-1">
              {t('السفن القادمة في البحر', 'Inbound Vessels at Sea')}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono-num text-2xl sm:text-3xl font-semibold text-white">
                {kpiCounts.atSea}
              </span>
              <span className="text-xs text-[#DFB55B]">
                {t('مجدولة للوصول', 'Scheduled arrival')}
              </span>
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400 mb-1">
              {t('السفن في منطقة المخطاف', 'Vessels at Anchorage')}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono-num text-2xl sm:text-3xl font-semibold text-white">
                {kpiCounts.anchorage}
              </span>
              <span className="text-xs text-slate-300">
                {t('بانتظار الإرشاد والرصيف', 'Awaiting pilot & berth')}
              </span>
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400 mb-1">
              {t('الحاويات المسجلة في النظام', 'Tracked Containers')}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono-num text-2xl sm:text-3xl font-semibold text-white">
                {kpiCounts.containersTotal}
              </span>
              <span className="text-xs text-slate-300">
                {t('تتبع لحظي ISO 6346', 'Live ISO 6346 tracking')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
