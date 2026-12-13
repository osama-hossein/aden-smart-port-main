import { useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Compass,
  FastForward,
  Navigation,
  Pause,
  Play,
  Radio,
  ShieldCheck,
  Ship,
} from 'lucide-react';
import { Vessel } from '../types/port';
import { formatEtaCountdown } from '../utils/portLogic';
import { formatVesselMovementInfo } from '../utils/simulationLogic';
import { useLanguage } from '../i18n/LanguageContext';

interface PortAdminVesselSimulatorPanelProps {
  vessels: Vessel[];
  simRunning: boolean;
  simSpeed: 1 | 2 | 5;
  lastSimEventAr: string | null;
  onToggleSim: () => void;
  onChangeSimSpeed: (speed: 1 | 2 | 5) => void;
  onStepSimOnce: () => void;
  onDepartVessel: (vesselId: string) => Promise<void>;
}

type DirectionFilter = 'all' | 'inbound' | 'outbound';

// Same geographic projection as SeaTrackingMapSection: Lon 41.5..51.5 -> X 40..860, Lat 10.2..15.8 -> Y 440..30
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

export function PortAdminVesselSimulatorPanel({
  vessels,
  simRunning,
  simSpeed,
  lastSimEventAr,
  onToggleSim,
  onChangeSimSpeed,
  onStepSimOnce,
  onDepartVessel,
}: PortAdminVesselSimulatorPanelProps) {
  const { t, tx, isAr, formatDateTime, formatCorridor } = useLanguage();
  const [directionFilter, setDirectionFilter] = useState<DirectionFilter>('all');
  const [selectedVesselId, setSelectedVesselId] = useState<string>('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [departingId, setDepartingId] = useState<string | null>(null);
  const [departErrorAr, setDepartErrorAr] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const inboundCount = useMemo(
    () => vessels.filter((v) => v.status === 'at_sea' || v.status === 'anchorage').length,
    [vessels]
  );

  const outboundCount = useMemo(
    () => vessels.filter((v) => v.status === 'departed').length,
    [vessels]
  );

  const berthedVessels = useMemo(
    () => vessels.filter((v) => v.status === 'berthed'),
    [vessels]
  );

  const simulatedVessels = useMemo(() => {
    return vessels.filter((v) => {
      const isInbound = v.status === 'at_sea' || v.status === 'anchorage';
      const isOutbound = v.status === 'departed';
      if (!isInbound && !isOutbound) return false;
      if (directionFilter === 'inbound') return isInbound;
      if (directionFilter === 'outbound') return isOutbound;
      return true;
    });
  }, [vessels, directionFilter]);

  const activeVessel = useMemo(() => {
    return (
      simulatedVessels.find((v) => v.id === selectedVesselId) ??
      simulatedVessels[0] ??
      null
    );
  }, [simulatedVessels, selectedVesselId]);

  const activeTelemetry = useMemo(() => {
    if (!activeVessel) return null;
    return formatVesselMovementInfo(activeVessel, nowMs);
  }, [activeVessel, nowMs]);

  const handleTriggerDeparture = async (vesselId: string) => {
    setDepartErrorAr(null);
    setDepartingId(vesselId);
    try {
      await onDepartVessel(vesselId);
      setSelectedVesselId(vesselId);
      if (directionFilter === 'inbound') {
        setDirectionFilter('all');
      }
    } catch (err) {
      setDepartErrorAr(
        err instanceof Error ? err.message : 'تعذر إطلاق مغادرة السفينة.'
      );
    } finally {
      setDepartingId(null);
    }
  };

  return (
    <section
      data-testid="port-admin-vessel-simulator"
      className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6"
    >
      {/* Top Simulator Control Header */}
      <div className="maritime-card rounded-xl overflow-hidden">
        <div className="p-5 sm:p-6 bg-[#0A192F] text-white border-b border-white/10">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-[#DFB55B] mb-1">
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {t(
                    'محاكي برج عمليات الميناء VTS — حصري لمدير الميناء والعمليات',
                    'VTS Port Control Simulator — Port Admin Exclusive'
                  )}
                </span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold">
                {t(
                  'لوحة محاكاة مواقع السفن القادمة والمغادرة في البحر',
                  'Inbound & Outbound Vessel Position Simulator'
                )}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {t(
                  'تتبع وتحريك فوري للسفن القادمة عبر خليج عدن وبحر العرب وباب المندب، والسفن المغادرة من أرصفة ميناء عدن، مع توثيق تلقائي في سجل الرقابة والتدقيق.',
                  'Real-time tracking and movement simulation for inbound vessels across the Gulf of Aden, Arabian Sea, and Bab al-Mandab, plus outbound vessels departing Aden berths, with automatic audit log recording.'
                )}
              </p>
            </div>

            {/* Primary Simulation Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onToggleSim}
                data-testid="admin-sim-toggle-btn"
                className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  simRunning
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-[#D4AF37] hover:bg-[#C99A3B] text-[#061121]'
                }`}
              >
                {simRunning ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>{t('إيقاف المحاكاة', 'Pause Simulation')}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>{t('تشغيل المحاكاة', 'Start Simulation')}</span>
                  </>
                )}
              </button>

              <div
                role="group"
                aria-label={t('سرعة المحاكاة', 'Simulation speed')}
                className="inline-flex items-center p-1 rounded-lg bg-[#061121] border border-white/15"
              >
                {([1, 2, 5] as const).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    data-testid={`admin-sim-speed-${spd}`}
                    aria-pressed={simSpeed === spd}
                    onClick={() => onChangeSimSpeed(spd)}
                    className={`px-2.5 py-1.5 rounded-md font-mono-num text-xs font-bold transition-colors cursor-pointer ${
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
                data-testid="admin-sim-step-btn"
                className="px-3.5 py-2.5 rounded-lg border border-teal-300/30 bg-[#112240] hover:border-[#DFB55B] text-xs sm:text-sm font-bold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <FastForward className="w-4 h-4 text-[#DFB55B]" />
                <span>{t('تقديم خطوة / تحريك فوري', 'Step / Advance Now')}</span>
              </button>
            </div>
          </div>

          {/* Direction Filter & Counters */}
          <div className="mt-5 pt-4 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label={t('تصفية اتجاه حركة السفن', 'Filter vessel direction')}
              className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-[#061121] border border-white/10 w-fit"
            >
              <button
                type="button"
                role="tab"
                data-testid="sim-filter-all"
                aria-selected={directionFilter === 'all'}
                onClick={() => setDirectionFilter('all')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                  directionFilter === 'all'
                    ? 'bg-[#D4AF37] text-[#061121]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t('الكل', 'All')} ({inboundCount + outboundCount})
              </button>
              <button
                type="button"
                role="tab"
                data-testid="sim-filter-inbound"
                aria-selected={directionFilter === 'inbound'}
                onClick={() => setDirectionFilter('inbound')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  directionFilter === 'inbound'
                    ? 'bg-[#D4AF37] text-[#061121]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <ArrowDownLeft className="w-3.5 h-3.5" />
                <span>
                  {t('السفن القادمة', 'Inbound Vessels')} ({inboundCount})
                </span>
              </button>
              <button
                type="button"
                role="tab"
                data-testid="sim-filter-outbound"
                aria-selected={directionFilter === 'outbound'}
                onClick={() => setDirectionFilter('outbound')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  directionFilter === 'outbound'
                    ? 'bg-[#38BDF8] text-[#061121]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>
                  {t('السفن المغادرة', 'Outbound Vessels')} ({outboundCount})
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#DFB55B]" />
                <span>{t('قادمة إلى عدن', 'Inbound to Aden')}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8]" />
                <span>{t('مغادرة من عدن', 'Outbound from Aden')}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#14B8A6]" />
                <span>{t('في المخطاف', 'At Anchorage')}</span>
              </span>
            </div>
          </div>

          {lastSimEventAr && (
            <div
              role="status"
              data-testid="admin-sim-last-event"
              className="mt-3 px-3.5 py-2 rounded-lg bg-[#061121]/80 border border-teal-400/25 text-xs font-semibold text-teal-300"
            >
              {t('آخر تحديث للمحاكاة:', 'Latest Simulation Event:')} {tx(lastSimEventAr)}
            </div>
          )}
        </div>
      </div>

      {/* Interactive Dual-Direction Radar Map + Vessel Selector List */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Maritime Radar Map (8 cols) */}
        <div className="xl:col-span-8 bg-[#06101F] border border-slate-800 dark:border-[#64FFDA]/18 rounded-xl overflow-hidden">
          <div className="px-4 sm:px-5 py-3 bg-[#0A192F] border-b border-white/10 flex items-center justify-between text-xs text-slate-300">
            <div className="flex items-center gap-2 font-display font-bold text-white">
              <Compass className="w-4 h-4 text-[#DFB55B]" />
              <span>
                {t(
                  'رادار محاكاة الممرات البحرية — السفن القادمة والمغادرة',
                  'Sea Corridor Simulation Radar — Inbound & Outbound Traffic'
                )}
              </span>
            </div>
            <span className="font-mono-num text-[11px] text-teal-300">
              {simRunning ? `ACTIVE · ${simSpeed}x` : `PAUSED · ${simSpeed}x`} · {simulatedVessels.length} VESSELS
            </span>
          </div>

          <div className="relative w-full overflow-x-auto">
            <svg
              data-testid="admin-simulator-svg-map"
              viewBox="0 0 900 470"
              className="w-full h-auto min-w-[640px] block select-none"
              role="img"
              aria-label={t(
                'خريطة محاكاة مواقع السفن القادمة والمغادرة من ميناء عدن',
                'Interactive map simulating inbound and outbound vessel positions around Port of Aden'
              )}
            >
              <defs>
                <linearGradient id="adminSeaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#07182E" />
                  <stop offset="100%" stopColor="#0B2545" />
                </linearGradient>
                <linearGradient id="adminLandGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#1B2B44" />
                  <stop offset="100%" stopColor="#142136" />
                </linearGradient>
                <radialGradient id="adminAdenRadar" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.38" />
                  <stop offset="100%" stopColor="#14B8A6" stopOpacity="0" />
                </radialGradient>
              </defs>

              <rect x="0" y="0" width="900" height="470" fill="url(#adminSeaGrad)" />

              {[100, 200, 300, 400, 500, 600, 700, 800].map((gx) => (
                <line
                  key={`agx-${gx}`}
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
                  key={`agy-${gy}`}
                  x1="0"
                  y1={gy}
                  x2="900"
                  y2={gy}
                  stroke="#1E3A5F"
                  strokeOpacity="0.35"
                  strokeDasharray="3 6"
                />
              ))}

              {/* Yemen Coastline */}
              <path
                d="M 155 0 L 900 0 L 900 105 L 820 112 L 735 128 L 660 155 L 555 182 L 455 210 L 385 235 L 330 248 L 285 258 L 235 248 L 200 228 L 185 170 L 160 85 Z"
                fill="url(#adminLandGrad)"
                stroke="#334E73"
                strokeWidth="1.5"
              />

              {/* Horn of Africa */}
              <path
                d="M 0 110 L 115 185 L 175 268 L 195 315 L 255 348 L 370 365 L 520 375 L 650 385 L 745 410 L 790 470 L 0 470 Z"
                fill="url(#adminLandGrad)"
                stroke="#334E73"
                strokeWidth="1.5"
              />

              {/* Socotra */}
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

              {/* Geography labels */}
              <text x="95" y="90" fill="#64748B" fontSize="13" fontWeight="700" fontFamily="Cairo, sans-serif">
                {t('البحر الأحمر', 'Red Sea')}
              </text>
              <text x="480" y="305" fill="#64748B" fontSize="14" fontWeight="700" fontFamily="Cairo, sans-serif">
                {t('خليج عدن', 'Gulf of Aden')}
              </text>
              <text x="760" y="255" fill="#64748B" fontSize="14" fontWeight="700" fontFamily="Cairo, sans-serif">
                {t('بحر العرب', 'Arabian Sea')}
              </text>
              <text x="455" y="135" fill="#94A3B8" fontSize="13" fontWeight="700" fontFamily="Cairo, sans-serif">
                {t('الجمهورية اليمنية', 'Republic of Yemen')}
              </text>

              {/* Shipping Lanes */}
              <path
                d={`M 110 25 Q 155 155 ${BAB_EL_MANDAB_POS.x} ${BAB_EL_MANDAB_POS.y} Q 260 285 ${ADEN_POS.x} ${ADEN_POS.y}`}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2"
                strokeDasharray="6 6"
                strokeOpacity="0.65"
              />
              <path
                d={`M 885 155 Q 740 195 620 225 Q 500 245 ${ADEN_POS.x} ${ADEN_POS.y}`}
                fill="none"
                stroke="#DFB55B"
                strokeWidth="2"
                strokeDasharray="6 6"
                strokeOpacity="0.7"
              />
              <path
                d={`M 890 340 Q 740 315 605 280 Q 470 255 ${ADEN_POS.x} ${ADEN_POS.y}`}
                fill="none"
                stroke="#14B8A6"
                strokeWidth="2"
                strokeDasharray="6 6"
                strokeOpacity="0.7"
              />
              <path
                d={`M ${ADEN_POS.x} ${ADEN_POS.y} Q 260 305 ${DJIBOUTI_POS.x} ${DJIBOUTI_POS.y}`}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="1.5"
                strokeDasharray="4 5"
                strokeOpacity="0.6"
              />

              {/* Landmarks */}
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

              {/* Port of Aden Radar Center */}
              <circle cx={ADEN_POS.x} cy={ADEN_POS.y} r="44" fill="url(#adminAdenRadar)" />
              <circle cx={ADEN_POS.x} cy={ADEN_POS.y} r="24" fill="none" stroke="#14B8A6" strokeOpacity="0.45" strokeDasharray="3 3" />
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

              {/* Outbound Track Vectors */}
              {simulatedVessels
                .filter((v) => v.status === 'departed')
                .map((v) => {
                  const pos = projectGeo(v.lat, v.lon);
                  return (
                    <line
                      key={`trail-${v.id}`}
                      x1={ADEN_POS.x}
                      y1={ADEN_POS.y}
                      x2={pos.x}
                      y2={pos.y}
                      stroke="#38BDF8"
                      strokeOpacity="0.4"
                      strokeWidth="1.5"
                      strokeDasharray="3 4"
                    />
                  );
                })}

              {/* Simulated Vessel Markers */}
              {simulatedVessels.map((v) => {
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
                    onClick={() => setSelectedVesselId(v.id)}
                    role="button"
                    tabIndex={0}
                    aria-label={t(`معاينة السفينة ${v.name}`, `Inspect vessel ${v.name}`)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedVesselId(v.id);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    <circle
                      r={isSelected ? 19 : 12}
                      fill={fill}
                      fillOpacity={isSelected ? 0.28 : 0.14}
                    >
                      <animate
                        attributeName="r"
                        values={isSelected ? '15;23;15' : '10;15;10'}
                        dur={simRunning ? '1.8s' : '3.2s'}
                        repeatCount="indefinite"
                      />
                    </circle>

                    <polygon
                      points="0,-9 6.5,6.5 0,3.2 -6.5,6.5"
                      transform={`rotate(${v.headingDeg})`}
                      fill={fill}
                      stroke={isSelected ? '#FFFFFF' : '#06101F'}
                      strokeWidth={isSelected ? 2 : 1.2}
                    />

                    <g
                      transform={`translate(0, ${
                        v.status === 'anchorage'
                          ? 24
                          : v.status === 'departed'
                            ? 22
                            : -16
                      })`}
                    >
                      <rect
                        x="-64"
                        y="-12"
                        width="128"
                        height="16"
                        rx="3"
                        fill={isSelected ? '#FFFFFF' : '#0A192F'}
                        fillOpacity={isSelected ? 0.96 : 0.9}
                        stroke={isSelected ? fill : '#334155'}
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
                        {v.status === 'departed' ? '↗ ' : v.status === 'at_sea' ? '↙ ' : '⚓ '}
                        {v.name.length > 15 ? `${v.name.slice(0, 14)}…` : v.name}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Quick Vessel Selector List (4 cols) */}
        <aside className="xl:col-span-4 maritime-card rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-[#64FFDA]/14 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#0A192F] dark:text-white flex items-center gap-2">
              <Radio className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
              <span>
                {t('السفن ضمن المحاكاة', 'Simulated Vessels')} ({simulatedVessels.length})
              </span>
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {t('اختر للعرض التفصيلي', 'Select for details')}
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/10 max-h-[430px] overflow-y-auto">
            {simulatedVessels.map((v) => {
              const isSelected = activeVessel?.id === v.id;
              const info = formatVesselMovementInfo(v, nowMs);
              const countdown = formatEtaCountdown(info.targetCountdownIso, nowMs);

              return (
                <button
                  key={v.id}
                  type="button"
                  data-testid={`sim-vessel-item-${v.id}`}
                  onClick={() => setSelectedVesselId(v.id)}
                  className={`w-full text-start p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#0A192F] dark:bg-[#061121] text-white'
                      : 'bg-white dark:bg-[#112240] hover:bg-slate-50 dark:hover:bg-white/[0.04] text-[#0F172A] dark:text-slate-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="font-display text-sm font-bold flex items-center gap-1.5">
                      {v.status === 'departed' ? (
                        <ArrowUpRight className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      ) : v.status === 'anchorage' ? (
                        <Anchor className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                      ) : (
                        <ArrowDownLeft className="w-3.5 h-3.5 text-[#DFB55B] shrink-0" />
                      )}
                      <span>{v.name}</span>
                    </span>
                    <span
                      className={`text-[11px] font-bold whitespace-nowrap ${
                        v.status === 'departed'
                          ? 'text-sky-400'
                          : v.status === 'anchorage'
                            ? 'text-teal-400'
                            : isSelected
                              ? 'text-[#DFB55B]'
                              : 'text-[#0F766E] dark:text-[#DFB55B]'
                      }`}
                    >
                      {tx(info.voyageStatusAr)}
                    </span>
                  </div>

                  <div
                    className={`text-xs flex flex-wrap items-center justify-between gap-2 ${
                      isSelected ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <span className="truncate">{tx(info.sectorAr)}</span>
                    <span dir="ltr" className="font-mono-num font-bold text-[11px] shrink-0">
                      {countdown.isPast
                        ? t('وصلت', 'Arrived')
                        : `${countdown.days > 0 ? `${countdown.days}d ` : ''}${String(
                            countdown.hours
                          ).padStart(2, '0')}:${String(countdown.minutes).padStart(
                            2,
                            '0'
                          )}:${String(countdown.seconds).padStart(2, '0')}`}
                    </span>
                  </div>

                  <div
                    className={`mt-1.5 text-[11px] flex items-center justify-between gap-2 ${
                      isSelected ? 'text-teal-300' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span className="truncate">{tx(info.distanceLabelAr)}</span>
                    <span className="font-mono-num shrink-0">
                      {v.speedKnots.toFixed(1)} kn · {v.headingDeg}°
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Live Sea Telemetry Card for Selected Inbound or Outbound Vessel */}
      {activeVessel && activeTelemetry && (
        <div
          data-testid="sim-vessel-telemetry-card"
          className="maritime-card rounded-xl overflow-hidden"
        >
          <div className="p-5 sm:p-6 bg-[#0A192F] dark:bg-[#061121] text-white border-b border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold mb-1">
                <Navigation className="w-3.5 h-3.5 text-[#DFB55B]" />
                <span
                  className={
                    activeTelemetry.direction === 'outbound'
                      ? 'text-sky-300'
                      : activeTelemetry.direction === 'anchorage'
                        ? 'text-teal-300'
                        : 'text-[#DFB55B]'
                  }
                >
                  {tx(activeTelemetry.voyageStatusAr)}
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-300">
                  {formatCorridor(activeVessel.routeCorridor)}
                </span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold">
                {activeVessel.name}{' '}
                <span className="font-mono-num text-sm font-normal text-slate-300 ms-2">
                  ({activeVessel.imo})
                </span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {activeTelemetry.direction === 'outbound'
                  ? t(
                      `غادرت ميناء عدن متجهة إلى: ${activeVessel.nextPortAr} · ${activeVessel.shippingLine}`,
                      `Departed Aden Port bound for: ${tx(activeVessel.nextPortAr)} · ${activeVessel.shippingLine}`
                    )
                  : t(
                      `قادمة من: ${activeVessel.originPortAr} · الوجهة: ${activeVessel.berthLabelAr}`,
                      `Inbound from: ${tx(activeVessel.originPortAr)} · Destination: ${tx(activeVessel.berthLabelAr)}`
                    )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="px-3.5 py-2 rounded-lg bg-[#112240] border border-white/10">
                <div className="text-slate-400">
                  {t('السرعة والاتجاه', 'Speed & Heading')}
                </div>
                <div className="font-mono-num text-sm font-bold text-white mt-0.5">
                  {activeVessel.speedKnots.toFixed(1)} kn · {activeVessel.headingDeg}°
                </div>
              </div>
              <div className="px-3.5 py-2 rounded-lg bg-[#112240] border border-white/10">
                <div className="text-slate-400">{t('الوكيل الملاحي', 'Shipping Agent')}</div>
                <div className="text-sm font-bold text-teal-300 mt-0.5">
                  {tx(activeVessel.shippingAgentAr)}
                </div>
              </div>
            </div>
          </div>

          {/* 3 Mandatory Live Sea Telemetry Pillars */}
          <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* 1. Current Sea Position */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-[#64FFDA]/14 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0F766E] dark:text-[#14B8A6]">
                <Compass className="w-4 h-4" />
                <span>
                  {t('الموقع الحالي على البحر (Current Sea Position)', 'Current Sea Position')}
                </span>
              </div>
              <div
                data-testid="sim-selected-gps"
                className="font-mono-num text-base font-bold text-[#0A192F] dark:text-white"
              >
                {activeVessel.lat.toFixed(4)}°N, {activeVessel.lon.toFixed(4)}°E
              </div>
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t('القطاع البحري:', 'Sea Sector:')} {tx(activeTelemetry.sectorAr)}
              </div>
              <div
                data-testid="sim-selected-distance"
                className="text-xs font-bold text-[#A97B22] dark:text-[#DFB55B] tabular-nums"
              >
                {tx(activeTelemetry.distanceLabelAr)}
              </div>
            </div>

            {/* 2. Estimated Arrival / Departure Countdown */}
            {(() => {
              const cd = formatEtaCountdown(
                activeTelemetry.targetCountdownIso,
                nowMs
              );
              const pad2 = (n: number) => String(n).padStart(2, '0');
              const localizedRemaining = cd.isPast
                ? t('وصلت إلى الوجهة', 'Arrived at destination')
                : isAr
                  ? cd.days > 0
                    ? `${cd.days} يوم و ${cd.hours} ساعة و ${cd.minutes} دقيقة`
                    : `${cd.hours} ساعة و ${cd.minutes} دقيقة`
                  : cd.days > 0
                    ? `${cd.days}d ${cd.hours}h ${cd.minutes}m`
                    : `${cd.hours}h ${cd.minutes}m`;
              return (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-[#64FFDA]/14 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0F766E] dark:text-[#14B8A6]">
                    <Clock className="w-4 h-4" />
                    <span>{tx(activeTelemetry.countdownLabelAr)}</span>
                  </div>
                  <div
                    data-testid="sim-selected-countdown"
                    className="text-base font-bold text-[#0A192F] dark:text-[#DFB55B] flex flex-wrap items-baseline gap-2"
                  >
                    <span>{localizedRemaining}</span>
                    {!cd.isPast && (
                      <span
                        dir="ltr"
                        className="font-mono-num text-xs font-semibold text-slate-500 dark:text-teal-300"
                      >
                        ({cd.days > 0 ? `${cd.days}d ` : ''}
                        {pad2(cd.hours)}:{pad2(cd.minutes)}:{pad2(cd.seconds)})
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    {t('التوقيت المتوقع:', 'Estimated Time:')}{' '}
                    <strong className="text-[#0A192F] dark:text-white">
                      {formatDateTime(activeTelemetry.targetCountdownIso, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </strong>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t(
                      `يُعاد احتساب الموعد تلقائياً وفق السرعة (${activeVessel.speedKnots.toFixed(1)} عقدة) ومعامل المحاكاة (${simSpeed}x).`,
                      `Automatically recalculated from vessel speed (${activeVessel.speedKnots.toFixed(1)} kn) and simulation rate (${simSpeed}x).`
                    )}
                  </div>
                </div>
              );
            })()}

            {/* 3. When the Vessel Moved / Departed */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-[#64FFDA]/14 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0F766E] dark:text-[#14B8A6]">
                <Ship className="w-4 h-4" />
                <span>
                  {t('متى تحركت السفينة (سجل الحركة)', 'Movement & Departure Log')}
                </span>
              </div>
              <div
                data-testid="sim-selected-movement-time"
                className="text-sm font-bold text-[#0A192F] dark:text-white leading-relaxed"
              >
                {tx(activeTelemetry.movementElapsedAr)}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                {t('حالة الرحلة:', 'Voyage Status:')}{' '}
                <strong className="text-[#0F766E] dark:text-[#5EEAD4]">
                  {tx(activeTelemetry.voyageStatusAr)}
                </strong>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('الحمولة:', 'Cargo:')} {tx(activeVessel.cargoSummaryAr)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Outbound Departure Trigger for Currently Berthed Vessels */}
      <div className="maritime-card rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-display text-base font-bold text-[#0A192F] dark:text-white flex items-center gap-2">
              <ArrowUpRight className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>
                {t(
                  'محاكاة مغادرة السفن الراسية على الأرصفة (إطلاق رحلة مغادرة)',
                  'Simulate Berthed Vessel Departure (Launch Outbound Voyage)'
                )}
              </span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              {t(
                'يمكن لمدير الميناء إطلاق مغادرة أي سفينة راسية حالياً لبدء حركتها على الخريطة في مسار المغادرة الدولي وتحرير الرصيف وتوثيق الحدث في سجل التدقيق.',
                'Port Admin can dispatch any currently berthed vessel onto its international outbound sea corridor, freeing the berth and logging the event in the audit trail.'
              )}
            </p>
          </div>
          <span className="font-mono-num text-xs font-bold text-[#0F766E] dark:text-[#14B8A6]">
            {berthedVessels.length} {t('سفن راسية', 'berthed vessels')}
          </span>
        </div>

        {departErrorAr && (
          <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 text-xs font-semibold text-red-700 dark:text-red-300">
            {tx(departErrorAr)}
          </div>
        )}

        {berthedVessels.length === 0 ? (
          <div className="text-xs text-slate-500 dark:text-slate-400 py-3">
            {t(
              'لا توجد سفن راسية حالياً على الأرصفة لإطلاق مغادرتها.',
              'No vessels are currently berthed for outbound departure dispatch.'
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {berthedVessels.map((v) => (
              <div
                key={v.id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-[#64FFDA]/14 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-[#0A192F] dark:text-white truncate">
                    {v.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {tx(v.berthLabelAr)}
                  </div>
                  <div className="text-[11px] text-sky-700 dark:text-sky-400 mt-1 truncate">
                    {t('الوجهة القادمة:', 'Next Port:')} {tx(v.nextPortAr)}
                  </div>
                </div>

                <button
                  type="button"
                  data-testid={`sim-depart-vessel-btn-${v.id}`}
                  disabled={departingId !== null}
                  onClick={() => void handleTriggerDeparture(v.id)}
                  className="px-3 py-2 rounded-lg bg-[#0A192F] dark:bg-sky-500 hover:bg-[#112240] dark:hover:bg-sky-400 text-white dark:text-[#061121] text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>
                    {departingId === v.id
                      ? t('جاري الإطلاق...', 'Launching...')
                      : t('إطلاق المغادرة', 'Dispatch Outbound')}
                  </span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
