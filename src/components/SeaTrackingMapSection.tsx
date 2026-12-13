import { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  FastForward,
  Lock,
  Navigation,
  Package,
  Pause,
  Play,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Ship,
  Snowflake,
} from 'lucide-react';
import {
  RoleProjectedContainer,
  SeaRouteCorridor,
  UserAccount,
  Vessel,
} from '../types/port';
import { formatEtaCountdown } from '../utils/portLogic';
import { formatVesselMovementInfo } from '../utils/simulationLogic';
import { useLanguage } from '../i18n/LanguageContext';
import { Maritime3DVesselViewer } from './Maritime3DVesselViewer';

interface SeaTrackingMapSectionProps {
  vessels: Vessel[];
  containers: RoleProjectedContainer[];
  currentUser: UserAccount | null;
  simRunning: boolean;
  simSpeed: 1 | 2 | 5;
  onToggleSim: () => void;
  onChangeSimSpeed: (speed: 1 | 2 | 5) => void;
  onStepSimOnce: () => void;
  onOpenAuth: () => void;
  onCustomsFlagXray?: (containerNo: string) => void;
}

function projectGeo(lat: number, lon: number): { x: number; y: number } {
  const minLon = 41.5;
  const maxLon = 51.5;
  const minLat = 10.2;
  const maxLat = 15.8;
  const clampedLon = Math.max(minLon, Math.min(maxLon, lon));
  const clampedLat = Math.max(minLat, Math.min(maxLat, lat));
  const x = 40 + ((clampedLon - minLon) / (maxLon - minLon)) * 820;
  const y = 440 - ((clampedLat - minLat) / (maxLat - minLat)) * 410;
  return { x, y };
}

const ADEN_POS = projectGeo(12.785, 44.98);
const DJIBOUTI_POS = projectGeo(11.6, 43.15);
const MUKALLA_POS = projectGeo(14.54, 49.12);
const SOCOTRA_POS = projectGeo(12.48, 50.85);
const BAB_EL_MANDAB_POS = projectGeo(12.65, 43.35);

export function SeaTrackingMapSection({
  vessels,
  containers,
  currentUser,
  simRunning,
  simSpeed,
  onToggleSim,
  onChangeSimSpeed,
  onStepSimOnce,
  onOpenAuth,
  onCustomsFlagXray,
}: SeaTrackingMapSectionProps) {
  const { t, tx, isAr, formatCorridor, formatCustomsStatus } = useLanguage();
  const [corridorFilter, setCorridorFilter] = useState<SeaRouteCorridor | 'all'>('all');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [selectedVesselId, setSelectedVesselId] = useState<string>('');
  const [selectedContainerNo, setSelectedContainerNo] = useState<string>('');

  const isPortAdmin = currentUser?.role === 'port_admin';

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const seaVessels = useMemo(() => {
    return vessels.filter((v) => {
      const isActiveSea =
        v.status === 'at_sea' ||
        v.status === 'anchorage' ||
        (isPortAdmin && v.status === 'departed');
      if (!isActiveSea) return false;
      if (corridorFilter !== 'all' && v.routeCorridor !== corridorFilter) {
        return false;
      }
      return true;
    });
  }, [vessels, corridorFilter, isPortAdmin]);

  const activeVessel = useMemo(() => {
    return (
      seaVessels.find((v) => v.id === selectedVesselId) ??
      seaVessels[0] ??
      null
    );
  }, [seaVessels, selectedVesselId]);

  const vesselContainers = useMemo(() => {
    if (!activeVessel) return [];
    return containers.filter((c) => c.vesselId === activeVessel.id);
  }, [containers, activeVessel]);

  const activeContainer = useMemo(() => {
    return (
      vesselContainers.find((c) => c.containerNo === selectedContainerNo) ??
      vesselContainers[0] ??
      null
    );
  }, [vesselContainers, selectedContainerNo]);

  return (
    <section className="py-8 lg:py-10 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] mb-1">
            {t(
              'منظومة التتبع البحري AIS / VTS — البحر الأحمر · باب المندب · خليج عدن · بحر العرب',
              'AIS / VTS Maritime Tracking — Red Sea · Bab al-Mandab · Gulf of Aden · Arabian Sea'
            )}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A192F] dark:text-white">
            {t(
              'تتبع الشحنات القادمة في البحر وبطاقات المانيفست المسبق',
              'Live Sea Cargo Tracking & Pre-Arrival Manifest Cards'
            )}
          </h1>
        </div>

        <div
          role="tablist"
          aria-label={t('تصفية مسارات الملاحة البحرية', 'Filter maritime shipping corridors')}
          className="flex items-center gap-1 p-1 bg-slate-200/80 dark:bg-[#112240] border border-transparent dark:border-[#64FFDA]/14 rounded-lg overflow-x-auto"
        >
          {(
            [
              { id: 'all', labelAr: 'جميع المسارات', labelEn: 'All Corridors' },
              { id: 'china_india', labelAr: 'الصين والهند', labelEn: 'China & India' },
              { id: 'uae_gulf', labelAr: 'الإمارات والخليج', labelEn: 'UAE & Gulf' },
              { id: 'red_sea_jeddah', labelAr: 'البحر الأحمر وجدة', labelEn: 'Red Sea & Jeddah' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={corridorFilter === tab.id}
              onClick={() => setCorridorFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                corridorFilter === tab.id
                  ? 'bg-[#D4AF37] text-[#061121]'
                  : 'text-slate-700 dark:text-slate-300 hover:text-[#0A192F] dark:hover:text-white'
              }`}
            >
              {isAr ? tab.labelAr : tab.labelEn}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start mb-8">
        <div className="xl:col-span-8 bg-[#06101F] border border-slate-800 dark:border-[#64FFDA]/18 rounded-xl overflow-hidden">
          <div className="px-4 sm:px-5 py-3 bg-[#0A192F] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
            <div className="flex items-center gap-2 font-display font-bold text-white">
              <Compass className="w-4 h-4 text-[#DFB55B]" />
              <span>
                {t(
                  'الخريطة الملاحية الحية لخليج عدن والبحر الأحمر',
                  'Live Nautical Chart — Gulf of Aden & Red Sea'
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isPortAdmin && (
                <>
                  <button
                    type="button"
                    onClick={onToggleSim}
                    data-testid="map-sim-toggle-btn"
                    className={`px-2.5 py-1.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      simRunning
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-[#D4AF37] hover:bg-[#C99A3B] text-[#061121]'
                    }`}
                  >
                    {simRunning ? (
                      <>
                        <Pause className="w-3 h-3" />
                        <span>{t('إيقاف المحاكاة', 'Pause Sim')}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3" />
                        <span>{t('محاكاة الحركة الحية', 'Start Live Sim')}</span>
                      </>
                    )}
                  </button>

                  <div className="inline-flex items-center p-0.5 rounded-md bg-[#061121] border border-white/10">
                    {([1, 2, 5] as const).map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => onChangeSimSpeed(spd)}
                        className={`px-1.5 py-0.5 rounded font-mono-num text-[10px] font-bold cursor-pointer ${
                          simSpeed === spd
                            ? 'bg-[#14B8A6] text-[#061121]'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={onStepSimOnce}
                    data-testid="map-sim-step-btn"
                    className="px-2 py-1.5 rounded-md bg-white/10 hover:bg-white/15 text-[11px] font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <FastForward className="w-3 h-3 text-[#DFB55B]" />
                    <span>{t('تقديم خطوة', 'Step')}</span>
                  </button>
                </>
              )}

              <span className="font-mono-num text-[11px] text-slate-400">
                {isPortAdmin ? '· ' : ''}
                {seaVessels.length} VESSELS
              </span>
            </div>
          </div>

          <div className="relative w-full overflow-x-auto">
            <svg
              data-testid="maritime-svg-map"
              viewBox="0 0 900 470"
              className="w-full h-auto min-w-[640px] block select-none"
              role="img"
              aria-label={t(
                'خريطة ملاحية تفاعلية للبحر الأحمر وباب المندب وخليج عدن وبحر العرب',
                'Interactive maritime chart of the Red Sea, Bab al-Mandab, Gulf of Aden, and Arabian Sea'
              )}
            >
              <defs>
                <linearGradient id="seaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#07182E" />
                  <stop offset="100%" stopColor="#0B2545" />
                </linearGradient>
                <linearGradient id="landGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#1B2B44" />
                  <stop offset="100%" stopColor="#142136" />
                </linearGradient>
                <radialGradient id="adenRadar" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#14B8A6" stopOpacity="0" />
                </radialGradient>
              </defs>

              <rect x="0" y="0" width="900" height="470" fill="url(#seaGrad)" />

              {[100, 200, 300, 400, 500, 600, 700, 800].map((gx) => (
                <line
                  key={`gx-${gx}`}
                  x1={gx}
                  y1="0"
                  x2={gx}
                  y2="470"
                  stroke="#1E3A5F"
                  strokeOpacity="0.35"
                  strokeDasharray="3 6"
                />
              ))}
              {[90, 180, 270, 360].map((gy) => (
                <line
                  key={`gy-${gy}`}
                  x1="0"
                  y1={gy}
                  x2="900"
                  y2={gy}
                  stroke="#1E3A5F"
                  strokeOpacity="0.35"
                  strokeDasharray="3 6"
                />
              ))}

              <path
                d="M 155 0 L 900 0 L 900 105 L 820 112 L 735 128 L 660 155 L 555 182 L 455 210 L 385 235 L 330 248 L 285 258 L 235 248 L 200 228 L 185 170 L 160 85 Z"
                fill="url(#landGrad)"
                stroke="#334E73"
                strokeWidth="1.5"
              />

              <path
                d="M 0 110 L 115 185 L 175 268 L 195 315 L 255 348 L 370 365 L 520 375 L 650 385 L 745 410 L 790 470 L 0 470 Z"
                fill="url(#landGrad)"
                stroke="#334E73"
                strokeWidth="1.5"
              />

              <ellipse
                cx={SOCOTRA_POS.x}
                cy={SOCOTRA_POS.y}
                rx="32"
                ry="11"
                fill="#1E3250"
                stroke="#3D5A80"
                strokeWidth="1.2"
              />
              <text
                x={SOCOTRA_POS.x}
                y={SOCOTRA_POS.y + 26}
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="11"
                fontFamily="Cairo, sans-serif"
              >
                {t('جزيرة سقطرى', 'Socotra Island')}
              </text>

              <text x="95" y="90" fill="#64748B" fontSize="13" fontWeight="700" fontFamily="Cairo, sans-serif">
                {t('البحر الأحمر', 'Red Sea')}
              </text>
              {isAr && (
                <text x="115" y="108" fill="#475569" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                  RED SEA
                </text>
              )}

              <text x="480" y="305" fill="#64748B" fontSize="14" fontWeight="700" fontFamily="Cairo, sans-serif">
                {t('خليج عدن', 'Gulf of Aden')}
              </text>
              {isAr && (
                <text x="485" y="322" fill="#475569" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                  GULF OF ADEN
                </text>
              )}

              <text x="760" y="255" fill="#64748B" fontSize="14" fontWeight="700" fontFamily="Cairo, sans-serif">
                {t('بحر العرب', 'Arabian Sea')}
              </text>
              {isAr && (
                <text x="752" y="272" fill="#475569" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                  ARABIAN SEA
                </text>
              )}

              <text x="455" y="135" fill="#94A3B8" fontSize="13" fontWeight="700" fontFamily="Cairo, sans-serif">
                {t('الجمهورية اليمنية', 'Republic of Yemen')}
              </text>

              <path
                d={`M 110 25 Q 155 155 ${BAB_EL_MANDAB_POS.x} ${BAB_EL_MANDAB_POS.y} Q 260 285 ${ADEN_POS.x} ${ADEN_POS.y}`}
                fill="none"
                stroke={corridorFilter === 'all' || corridorFilter === 'red_sea_jeddah' ? '#38BDF8' : '#1E3A5F'}
                strokeWidth="2"
                strokeDasharray="6 6"
                strokeOpacity="0.7"
              />
              <path
                d={`M 885 155 Q 740 195 620 225 Q 500 245 ${ADEN_POS.x} ${ADEN_POS.y}`}
                fill="none"
                stroke={corridorFilter === 'all' || corridorFilter === 'uae_gulf' ? '#DFB55B' : '#1E3A5F'}
                strokeWidth="2"
                strokeDasharray="6 6"
                strokeOpacity="0.75"
              />
              <path
                d={`M 890 340 Q 740 315 605 280 Q 470 255 ${ADEN_POS.x} ${ADEN_POS.y}`}
                fill="none"
                stroke={corridorFilter === 'all' || corridorFilter === 'china_india' ? '#14B8A6' : '#1E3A5F'}
                strokeWidth="2"
                strokeDasharray="6 6"
                strokeOpacity="0.75"
              />

              <text x="148" y="34" fill="#7DD3FC" fontSize="11" fontFamily="Cairo, sans-serif">
                {t('← خط جدة / قناة السويس', '← Jeddah / Suez Corridor')}
              </text>
              <text x={isAr ? 795 : 730} y="146" fill="#DFB55B" fontSize="11" fontFamily="Cairo, sans-serif">
                {t('خط جبل علي / الإمارات →', 'Jebel Ali / UAE Lane →')}
              </text>
              <text x={isAr ? 780 : 715} y="360" fill="#5EEAD4" fontSize="11" fontFamily="Cairo, sans-serif">
                {t('خط شنغهاي ومومباي →', 'Shanghai & Mumbai Lane →')}
              </text>

              <circle cx={BAB_EL_MANDAB_POS.x} cy={BAB_EL_MANDAB_POS.y} r="3.5" fill="#94A3B8" />
              <text x={BAB_EL_MANDAB_POS.x + 8} y={BAB_EL_MANDAB_POS.y - 8} fill="#CBD5E1" fontSize="10" fontFamily="Cairo, sans-serif">
                {t('مضيق باب المندب', 'Bab al-Mandab Strait')}
              </text>

              <circle cx={DJIBOUTI_POS.x} cy={DJIBOUTI_POS.y} r="3.5" fill="#64748B" />
              <text x={DJIBOUTI_POS.x - 10} y={DJIBOUTI_POS.y + 15} fill="#94A3B8" fontSize="10" fontFamily="Cairo, sans-serif">
                {t('جيبوتي', 'Djibouti')}
              </text>

              <circle cx={MUKALLA_POS.x} cy={MUKALLA_POS.y} r="3.5" fill="#64748B" />
              <text x={MUKALLA_POS.x} y={MUKALLA_POS.y - 10} textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="Cairo, sans-serif">
                {t('المكلا', 'Al-Mukalla')}
              </text>

              <circle cx={ADEN_POS.x} cy={ADEN_POS.y} r="44" fill="url(#adenRadar)" />
              <circle cx={ADEN_POS.x} cy={ADEN_POS.y} r="24" fill="none" stroke="#14B8A6" strokeOpacity="0.4" strokeDasharray="3 3" />
              <circle cx={ADEN_POS.x} cy={ADEN_POS.y} r="6.5" fill="#14B8A6" stroke="#FFFFFF" strokeWidth="2" />
              <text
                x={ADEN_POS.x}
                y={ADEN_POS.y - 15}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="12"
                fontWeight="700"
                fontFamily="Cairo, sans-serif"
              >
                {t('ميناء عدن (YEADE)', 'Port of Aden (YEADE)')}
              </text>

              {seaVessels.map((v) => {
                const pos = projectGeo(v.lat, v.lon);
                const isSelected = activeVessel?.id === v.id;
                const fill =
                  v.status === 'departed'
                    ? '#38BDF8'
                    : v.status === 'anchorage'
                      ? '#14B8A6'
                      : '#DFB55B';

                return (
                  <g
                    key={v.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => {
                      setSelectedVesselId(v.id);
                      setSelectedContainerNo('');
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={t(
                      `تحديد السفينة ${v.name} — ${v.distanceRemainingNm} ميل بحري`,
                      `Select vessel ${v.name} — ${v.distanceRemainingNm} NM`
                    )}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedVesselId(v.id);
                        setSelectedContainerNo('');
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    <circle
                      r={isSelected ? 18 : 12}
                      fill={fill}
                      fillOpacity={isSelected ? 0.25 : 0.14}
                    >
                      <animate
                        attributeName="r"
                        values={isSelected ? '14;22;14' : '10;15;10'}
                        dur="2.8s"
                        repeatCount="indefinite"
                      />
                    </circle>

                    <polygon
                      points="0,-8 6,6 0,3 -6,6"
                      transform={`rotate(${v.headingDeg})`}
                      fill={fill}
                      stroke={isSelected ? '#FFFFFF' : '#06101F'}
                      strokeWidth={isSelected ? 2 : 1.2}
                    />

                    <g
                      transform={`translate(0, ${
                        v.status === 'anchorage' ? 24 : -16
                      })`}
                    >
                      <rect
                        x="-62"
                        y="-12"
                        width="124"
                        height="16"
                        rx="3"
                        fill={isSelected ? '#FFFFFF' : '#0A192F'}
                        fillOpacity={isSelected ? 0.96 : 0.88}
                        stroke={isSelected ? '#DFB55B' : '#334155'}
                        strokeWidth="1"
                      />
                      <text
                        x="0"
                        y="-1"
                        textAnchor="middle"
                        fill={isSelected ? '#0A192F' : '#F8FAFC'}
                        fontSize="8.5"
                        fontWeight="700"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {v.name.length > 18 ? `${v.name.slice(0, 17)}…` : v.name}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <aside className="xl:col-span-4 maritime-card rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-[#64FFDA]/14 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#0A192F] dark:text-white flex items-center gap-2">
              <Radio className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
              <span>
                {t('السفن النشطة على الخريطة', 'Active Vessels on Chart')} ({seaVessels.length})
              </span>
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {t('اختر للمعاينة', 'Select to inspect')}
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/10 max-h-[430px] overflow-y-auto">
            {seaVessels.map((v) => {
              const isSelected = activeVessel?.id === v.id;
              const eta = formatEtaCountdown(v.etaIso, nowMs);

              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setSelectedVesselId(v.id);
                    setSelectedContainerNo('');
                  }}
                  className={`w-full text-start p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#0A192F] dark:bg-[#061121] text-white'
                      : 'bg-white dark:bg-[#112240] hover:bg-slate-50 dark:hover:bg-white/[0.04] text-[#0F172A] dark:text-slate-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="font-display text-sm font-bold">{v.name}</span>
                    <span
                      className={`font-mono-num text-xs font-bold ${
                        isSelected ? 'text-[#DFB55B]' : 'text-[#0F766E] dark:text-[#14B8A6]'
                      }`}
                    >
                      {tx(eta.label)}
                    </span>
                  </div>
                  <div
                    className={`text-xs flex flex-wrap items-center gap-x-2 gap-y-0.5 ${
                      isSelected ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <span className="font-mono-num">{v.imo}</span>
                    <span>·</span>
                    <span>{tx(v.originPortAr)}</span>
                  </div>
                  <div
                    className={`mt-2 flex items-center justify-between text-xs ${
                      isSelected ? 'text-teal-300' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span>
                      {t('المسافة:', 'Distance:')}{' '}
                      <strong className="font-mono-num">{v.distanceRemainingNm} NM</strong>
                    </span>
                    <span>
                      {t('السرعة:', 'Speed:')}{' '}
                      <strong className="font-mono-num">{v.speedKnots.toFixed(1)} kn</strong>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {activeVessel && (
        <div className="space-y-6">
          <Maritime3DVesselViewer vessel={activeVessel} />

          <div
            data-testid="pre-arrival-cargo-card"
            className="maritime-card rounded-xl overflow-hidden"
          >
            <div className="p-5 sm:p-6 bg-[#0A192F] dark:bg-[#061121] text-white border-b border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div>
                <div className="text-xs text-[#DFB55B] font-semibold mb-1 flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5" />
                  <span>
                    {t('بطاقة الشحنة قبل الوصول (Pre-Arrival Cargo Card)', 'Pre-Arrival Cargo Card')} ·{' '}
                    {formatCorridor(activeVessel.routeCorridor)}
                  </span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold">
                  {activeVessel.name}{' '}
                  <span className="font-mono-num text-sm font-normal text-slate-300 ms-2">
                    ({activeVessel.imo})
                  </span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  {tx(activeVessel.currentLocationAr)} ·{' '}
                  {activeVessel.status === 'departed'
                    ? `${t('الوجهة القادمة:', 'Next Destination:')} ${tx(activeVessel.nextPortAr)}`
                    : `${t('الوجهة:', 'Destination:')} ${tx(activeVessel.berthLabelAr)}`}
                </p>
                {isPortAdmin && (
                  <p className="text-xs text-teal-300 mt-1">
                    {tx(formatVesselMovementInfo(activeVessel, nowMs).movementElapsedAr)} ·{' '}
                    {tx(formatVesselMovementInfo(activeVessel, nowMs).voyageStatusAr)}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs border-t lg:border-t-0 pt-4 lg:pt-0 border-white/10">
                <div>
                  <div className="text-slate-400">{t('إحداثيات GPS', 'GPS Coordinates')}</div>
                  <div className="font-mono-num text-sm font-bold text-white mt-0.5">
                    {activeVessel.lat.toFixed(2)}°N, {activeVessel.lon.toFixed(2)}°E
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">
                    {activeVessel.status === 'departed'
                      ? t('البعد عن عدن', 'Distance from Aden')
                      : t('المسافة المتبقية', 'Distance Remaining')}
                  </div>
                  <div
                    data-testid="active-vessel-distance-nm"
                    className="font-mono-num text-sm font-bold text-[#DFB55B] mt-0.5"
                  >
                    {activeVessel.distanceRemainingNm} NM
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">{t('السرعة الحالية', 'Current Speed')}</div>
                  <div className="font-mono-num text-sm font-bold text-white mt-0.5">
                    {activeVessel.speedKnots.toFixed(1)} kn
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">
                    {activeVessel.status === 'departed'
                      ? t('الوصول للميناء التالي', 'Next Port ETA')
                      : t('العد التنازلي للوصول', 'Arrival Countdown')}
                  </div>
                  <div className="font-mono-num text-sm font-bold text-teal-300 mt-0.5">
                    {tx(
                      formatEtaCountdown(
                        activeVessel.status === 'departed'
                          ? formatVesselMovementInfo(activeVessel, nowMs).targetCountdownIso
                          : activeVessel.etaIso,
                        nowMs
                      ).label
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              {vesselContainers.length === 0 ? (
                <div className="py-6 text-center text-sm text-slate-600 dark:text-slate-300 flex flex-col items-center gap-2">
                  <Ship className="w-7 h-7 text-slate-400" />
                  <p className="font-semibold text-[#0A192F] dark:text-white">
                    {tx(activeVessel.cargoSummaryAr)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t(
                      'هذه السفينة تحمل بضائع سائبة أو مشتقات نفطية غير معبأة في حاويات قياسية.',
                      'This vessel carries bulk cargo or petroleum products not packed in ISO containers.'
                    )}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-5 space-y-2.5">
                    <div className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2">
                      <Package className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
                      <span>
                        {t('الحاويات المسجلة على متن السفينة', 'Registered Containers Aboard')} (
                        {vesselContainers.length})
                      </span>
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-white/10 border border-slate-200 dark:border-[#64FFDA]/14 rounded-lg overflow-hidden">
                      {vesselContainers.map((c) => {
                        const isPicked = activeContainer?.containerNo === c.containerNo;
                        return (
                          <button
                            key={c.containerNo}
                            type="button"
                            onClick={() => setSelectedContainerNo(c.containerNo)}
                            className={`w-full text-start p-3.5 transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                              isPicked
                                ? 'bg-[#0A192F] dark:bg-[#061121] text-white'
                                : 'bg-slate-50/50 dark:bg-[#0A192F]/60 hover:bg-slate-100/70 dark:hover:bg-white/[0.04] text-[#0F172A] dark:text-slate-100'
                            }`}
                          >
                            <div>
                              <div className="font-mono-num text-sm font-bold">
                                {c.containerNo}
                              </div>
                              <div
                                className={`text-xs mt-0.5 ${
                                  isPicked ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {c.specType}
                                {c.temperatureC !== undefined
                                  ? ` · ${c.temperatureC > 0 ? `+${c.temperatureC}` : c.temperatureC}°C`
                                  : ''}
                              </div>
                            </div>
                            <span
                              className={`text-[11px] font-semibold ${
                                c.xrayFlagged
                                  ? 'text-amber-500 dark:text-amber-400'
                                  : isPicked
                                    ? 'text-teal-300'
                                    : 'text-[#0F766E] dark:text-[#14B8A6]'
                              }`}
                            >
                              {formatCustomsStatus(c.customsStatus)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {activeContainer && (
                    <div className="lg:col-span-7 border border-slate-200 dark:border-[#64FFDA]/14 rounded-xl p-5 bg-slate-50/60 dark:bg-[#0A192F] space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/10">
                        <div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {t('رقم الحاوية / بوليصة الشحن', 'Container No. / Bill of Lading')}
                          </div>
                          <div className="flex flex-wrap items-baseline gap-2.5 mt-0.5">
                            <span className="font-mono-num text-lg font-bold text-[#0A192F] dark:text-white">
                              {activeContainer.containerNo}
                            </span>
                            <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                              {activeContainer.billOfLading}
                            </span>
                          </div>
                        </div>

                        <div className="text-end">
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {t('حالة التخليص المسبق', 'Pre-Arrival Clearance Status')}
                          </div>
                          <div className="text-xs font-bold text-[#0F766E] dark:text-[#5EEAD4] mt-0.5">
                            {formatCustomsStatus(activeContainer.customsStatus)}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                        <div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {t('النوع والحرارة', 'Spec & Temp')}
                          </div>
                          <div className="font-semibold text-[#0A192F] dark:text-white mt-0.5 flex items-center gap-1.5">
                            <span>{activeContainer.specType}</span>
                            {activeContainer.temperatureC !== undefined && (
                              <span className="inline-flex items-center gap-0.5 text-sky-700 dark:text-sky-400 font-mono-num text-xs">
                                <Snowflake className="w-3.5 h-3.5" />
                                {activeContainer.temperatureC}°C
                              </span>
                            )}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {t('الوزن القائم', 'Gross Weight')}
                          </div>
                          <div className="font-semibold text-[#0A192F] dark:text-white mt-0.5">
                            <span className="font-mono-num">
                              {activeContainer.grossWeightKg.toLocaleString('en-US')} kg
                            </span>
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {t('ميناء الشحن', 'Port of Loading')}
                          </div>
                          <div className="font-semibold text-[#0A192F] dark:text-white mt-0.5">
                            {tx(activeContainer.originPortAr)}
                          </div>
                        </div>
                      </div>

                      {activeContainer.isRedactedForPublic ? (
                        <div
                          data-testid="sea-card-redacted-notice"
                          className="p-4 rounded-lg bg-white dark:bg-[#112240] border border-slate-200 dark:border-[#64FFDA]/14 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-2.5">
                            <Lock className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                            <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                              <strong className="text-[#0A192F] dark:text-white block mb-0.5">
                                {t(
                                  'محتويات البضاعة والبند الجمركي (HS Code) محجوبة وفق صلاحية الدور',
                                  'Cargo Contents & HS Code Redacted by Role Policy'
                                )}
                              </strong>
                              {currentUser
                                ? t(
                                    'هذه الحاوية لا تتبع حسابك التجاري أو وكالتك الملاحية المصرح بها.',
                                    'This container does not belong to your authorized commercial account or shipping agency.'
                                  )
                                : t(
                                    'يرجى تسجيل الدخول بصلاحية موظف الجمارك، الوكيل الملاحي، أو المستورد صاحب الشحنة.',
                                    'Please sign in as a Customs Officer, Shipping Agent, or the assigned Importer to view full manifest details.'
                                  )}
                            </div>
                          </div>
                          {!currentUser && (
                            <button
                              type="button"
                              onClick={onOpenAuth}
                              className="px-3.5 py-2 text-xs font-bold rounded-lg bg-[#D4AF37] text-[#061121] hover:bg-[#C99A3B] whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {t('تسجيل الدخول', 'Sign In')}
                            </button>
                          )}
                        </div>
                      ) : (
                        <div
                          data-testid="sea-card-full-manifest"
                          className="p-4 rounded-lg bg-white dark:bg-[#112240] border border-teal-200 dark:border-[#14B8A6]/30 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-white/10">
                            <span className="text-xs font-bold text-[#0F766E] dark:text-[#5EEAD4] inline-flex items-center gap-1.5">
                              <ShieldCheck className="w-4 h-4" />
                              <span>
                                {t(
                                  'بيانات المانيفست المسبق المصرح بعرضها',
                                  'Authorized Pre-Arrival Manifest Data'
                                )}
                              </span>
                            </span>
                            <span className="font-mono-num text-xs font-bold text-[#0A192F] dark:text-[#DFB55B]">
                              HS Code: {activeContainer.hsCode}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                              <span className="text-slate-500 dark:text-slate-400 block">
                                {t('اسم المستورد', 'Importer Name')}
                              </span>
                              <strong className="text-[#0A192F] dark:text-white text-sm">
                                {tx(activeContainer.importerNameAr)}
                              </strong>
                            </div>
                            <div>
                              <span className="text-slate-500 dark:text-slate-400 block">
                                {t('القيمة المصرح بها / البيان', 'Declared Value / Declaration')}
                              </span>
                              <strong className="font-mono-num text-[#0A192F] dark:text-white text-sm">
                                ${activeContainer.customsValueUsd.toLocaleString('en-US')} ·{' '}
                                {activeContainer.customsDeclarationNo}
                              </strong>
                            </div>
                          </div>

                          <div className="text-xs">
                            <span className="text-slate-500 dark:text-slate-400 block mb-0.5">
                              {t('وصف محتويات الحاوية (Cargo Description)', 'Cargo Description')}
                            </span>
                            <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                              {tx(activeContainer.cargoManifestAr)}
                            </p>
                          </div>

                          {currentUser?.role === 'customs_officer' &&
                            onCustomsFlagXray &&
                            !activeContainer.xrayFlagged && (
                              <div className="pt-2 border-t border-slate-100 dark:border-white/10 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onCustomsFlagXray(activeContainer.containerNo)
                                  }
                                  className="px-3.5 py-2 text-xs font-bold rounded-lg bg-amber-600 hover:bg-amber-700 text-white inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <ShieldAlert className="w-3.5 h-3.5" />
                                  <span>
                                    {t(
                                      'تحويل مسبق للفحص بالأشعة (X-Ray)',
                                      'Pre-Flag for X-Ray Inspection'
                                    )}
                                  </span>
                                </button>
                              </div>
                            )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default SeaTrackingMapSection;