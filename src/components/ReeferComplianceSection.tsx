import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Search,
  ShieldBan,
  Snowflake,
  ThermometerSnowflake,
  Zap,
} from 'lucide-react';
import { RoleProjectedContainer } from '../types/port';
import {
  buildReeferTelemetry,
  filterRestrictedGoods,
  GoodsRestrictionLevel,
  YEMEN_RESTRICTED_GOODS,
} from '../utils/portAssistantLogic';
import { useLanguage } from '../i18n/LanguageContext';

interface ReeferComplianceSectionProps {
  containers: RoleProjectedContainer[];
  onTrackContainer: (containerNo: string) => void;
}

export function ReeferComplianceSection({
  containers,
  onTrackContainer,
}: ReeferComplianceSectionProps) {
  const { t, tx, isAr } = useLanguage();
  const [goodsQuery, setGoodsQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<GoodsRestrictionLevel | 'all'>('all');

  const reefers = useMemo(() => buildReeferTelemetry(containers), [containers]);
  const filteredGoods = useMemo(() => {
    const base = filterRestrictedGoods(YEMEN_RESTRICTED_GOODS, '', levelFilter);
    const q = goodsQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((item) => {
      const hay = [
        item.hsPrefix,
        item.nameAr,
        tx(item.nameAr),
        item.authorityAr,
        tx(item.authorityAr),
        item.requirementAr,
        tx(item.requirementAr),
        item.notesAr,
        tx(item.notesAr),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [goodsQuery, levelFilter, tx]);

  return (
    <section
      id="reefer-compliance"
      className="scroll-mt-20 py-14 lg:py-16 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12"
    >
      {/* Part 1: Reefer Cold-Chain Monitoring */}
      <div>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] mb-1.5">
              {t(
                'محطة عدن للحاويات (ACT) · ساحة التبريد الكهربائية 440V',
                'Aden Container Terminal (ACT) · 440V Reefer Yard Grid'
              )}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A192F] dark:text-white text-balance">
              {t(
                'مراقبة سلسلة التبريد والحاويات المبردة (Reefer Cold-Chain)',
                'Reefer Cold-Chain Monitoring'
              )}
            </h2>
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-3 tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700 dark:text-sky-400">
              <ThermometerSnowflake className="w-4 h-4" />
              <span>
                {t(
                  `${reefers.length} حاويات مبردة قيد الرصد اللحظي`,
                  `${reefers.length} reefer containers under live telemetry`
                )}
              </span>
            </span>
          </div>
        </div>

        <div
          data-testid="reefer-monitor-grid"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5"
        >
          {reefers.map((r) => {
            const isCritical = r.health === 'critical';
            const isAttention = r.health === 'attention';
            return (
              <article
                key={r.containerNo}
                className="maritime-card rounded-xl p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:border-[#14B8A6]/50"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <div className="font-mono-num text-base font-bold text-[#0A192F] dark:text-white">
                        {r.containerNo}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {r.vesselName}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                        isCritical
                          ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                          : isAttention
                            ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {isCritical ? (
                        <AlertTriangle className="w-3 h-3" />
                      ) : (
                        <CheckCircle2 className="w-3 h-3" />
                      )}
                      <span>
                        {isCritical
                          ? t('أولوية فحص', 'Priority Check')
                          : isAttention
                            ? t('تحت المتابعة', 'Monitoring')
                            : t('تبريد مستقر', 'Stable Cooling')}
                      </span>
                    </span>
                  </div>

                  {/* Temperature Readout */}
                  <div className="grid grid-cols-2 gap-3 p-3.5 rounded-lg bg-slate-50 dark:bg-[#061121] border border-slate-200/80 dark:border-[#64FFDA]/10 mb-3">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t('الحرارة الفعلية', 'Actual Temp')}
                      </div>
                      <div className="flex items-center gap-1 text-lg font-bold text-sky-700 dark:text-sky-400 mt-0.5">
                        <Snowflake className="w-4 h-4 shrink-0" />
                        <span className="font-mono-num">
                          {r.actualC > 0 ? `+${r.actualC}` : r.actualC}°C
                        </span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t('الضبط المطلوب', 'Set Point')}
                      </div>
                      <div className="text-lg font-bold text-[#0A192F] dark:text-slate-200 mt-0.5">
                        <span className="font-mono-num">
                          {r.setPointC > 0 ? `+${r.setPointC}` : r.setPointC}°C
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                      <span className="truncate">{tx(r.powerStatusAr)}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{t('الساحة:', 'Yard Bay:')}</span>
                      <span className="font-mono-num font-semibold text-[#0A192F] dark:text-slate-200">
                        {tx(r.yardBay)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#0F766E] dark:text-[#5EEAD4] truncate">
                    {tx(r.statusLabelAr)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onTrackContainer(r.containerNo)}
                    className="text-xs font-bold text-[#0A192F] dark:text-[#DFB55B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t('تتبع الحاوية', 'Track Container')}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Part 2: Prohibited & Restricted Goods Search */}
      <div className="maritime-card rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 dark:border-[#64FFDA]/14 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#B48320] dark:text-[#DFB55B] mb-1">
              <ShieldBan className="w-4 h-4" />
              <span>
                {t(
                  'مصلحة جمارك ميناء عدن · دليل الامتثال والقيود',
                  'Aden Port Customs Authority · Compliance & Restrictions Directory'
                )}
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0A192F] dark:text-white">
              {t(
                'البحث في دليل البضائع المحظورة والمقيدة والسلع الخاضعة للتصاريح',
                'Prohibited, Restricted & Permit-Controlled Goods Lookup'
              )}
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <label htmlFor="restricted-goods-search" className="sr-only">
                {t('ابحث برمز HS أو اسم السلعة', 'Search by HS Code or commodity name')}
              </label>
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="restricted-goods-search"
                type="text"
                value={goodsQuery}
                onChange={(e) => setGoodsQuery(e.target.value)}
                placeholder={t(
                  'ابحث بـ HS Code أو السلعة (أدوية، شمسية، درونز...)',
                  'Search HS Code or item (medicine, solar, drones...)'
                )}
                className="w-full sm:w-72 h-10 ps-9 pe-3 rounded-lg border border-slate-300 dark:border-[#64FFDA]/20 bg-slate-50 dark:bg-[#061121] text-xs sm:text-sm text-[#0F172A] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#14B8A6]"
              />
            </div>

            <div
              role="tablist"
              aria-label={t('تصنيف مستوى التقييد', 'Restriction level filter')}
              className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#061121] border border-slate-200 dark:border-[#64FFDA]/14 overflow-x-auto"
            >
              {(
                [
                  { id: 'all', labelAr: 'الكل', labelEn: 'All' },
                  { id: 'prohibited', labelAr: 'محظورة', labelEn: 'Prohibited' },
                  { id: 'restricted', labelAr: 'مقيدة', labelEn: 'Restricted' },
                  { id: 'permit_required', labelAr: 'بتصريح فني', labelEn: 'Permit Required' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={levelFilter === tab.id}
                  onClick={() => setLevelFilter(tab.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    levelFilter === tab.id
                      ? 'bg-[#D4AF37] text-[#061121]'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0A192F] dark:hover:text-white'
                  }`}
                >
                  {isAr ? tab.labelAr : tab.labelEn}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-white/10">
          {filteredGoods.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {t(
                'لا توجد سلع مطابقة لعبارة البحث في دليل الجمارك — يمكنك التحقق من الرمز الجمركي أو التواصل مع قسم التعرفة الجمركية في ميناء عدن.',
                'No matching goods found in the Customs compliance directory — verify the HS code or contact the Aden Port Customs Tariff Office.'
              )}
            </div>
          ) : (
            filteredGoods.map((item) => (
              <div
                key={item.id}
                className="p-5 hover:bg-slate-50/70 dark:hover:bg-white/[0.03] transition-colors flex flex-col lg:flex-row lg:items-start justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-xs font-bold text-[#0F766E] dark:text-[#14B8A6]">
                      HS {item.hsPrefix}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        item.level === 'prohibited'
                          ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                          : item.level === 'restricted'
                            ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {item.level === 'prohibited'
                        ? t('محظور استيراده', 'Import Prohibited')
                        : item.level === 'restricted'
                          ? t('مقيد بموافقة مسبقة', 'Restricted (Prior Approval)')
                          : t('خاضع لتصريح وفحص فني', 'Permit & Technical Inspection')}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {tx(item.authorityAr)}
                    </span>
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#0A192F] dark:text-white">
                    {tx(item.nameAr)}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong>{t('المتطلب الجمركي:', 'Customs Requirement:')}</strong>{' '}
                    {tx(item.requirementAr)} — {tx(item.notesAr)}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
