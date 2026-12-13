import { useMemo } from 'react';
import { Calculator, RotateCcw, Snowflake, Box } from 'lucide-react';
import { CargoType, ContainerSize, TariffInput } from '../types/port';
import { calculatePortTariff } from '../utils/portLogic';
import { useLanguage } from '../i18n/LanguageContext';

interface TariffCalculatorSectionProps {
  tariffInput: TariffInput;
  onChangeTariffInput: (next: TariffInput) => void;
}

const EXCHANGE_PRESETS = [
  {
    labelAr: 'السعر الجمركي (750 ر.ي)',
    labelEn: 'Customs Rate (750 YER)',
    value: 750,
  },
  {
    labelAr: 'السعر المرجعي (1,650 ر.ي)',
    labelEn: 'Reference Rate (1,650 YER)',
    value: 1650,
  },
  {
    labelAr: 'سعر السوق التجاري (2,050 ر.ي)',
    labelEn: 'Commercial Rate (2,050 YER)',
    value: 2050,
  },
];

export function TariffCalculatorSection({
  tariffInput,
  onChangeTariffInput,
}: TariffCalculatorSectionProps) {
  const { t, tx, isAr } = useLanguage();
  const breakdown = useMemo(
    () => calculatePortTariff(tariffInput),
    [tariffInput]
  );

  const updateField = <K extends keyof TariffInput>(
    key: K,
    value: TariffInput[K]
  ) => {
    onChangeTariffInput({
      ...tariffInput,
      [key]: value,
    });
  };

  const handleReset = () => {
    onChangeTariffInput({
      size: '40ft',
      cargoType: 'dry',
      storageDays: 10,
      includeXrayInspection: true,
      exchangeRateYer: 1650,
    });
  };

  return (
    <section
      id="tariff"
      className="scroll-mt-20 py-12 lg:py-14 bg-white dark:bg-[#0A192F]/80 border-y border-slate-200 dark:border-teal-300/15"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] mb-1.5">
              {t(
                'التقدير المالي الفوري — رسوم مؤسسة موانئ خليج عدن',
                'Instant Financial Estimation — Yemen Gulf of Aden Ports Corporation Tariff'
              )}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A192F] dark:text-slate-100 text-balance">
              {t(
                'حاسبة التعرفة المينائية وأرضيات التخزين (USD / YER)',
                'Port Tariff & Demurrage Calculator (USD / YER)'
              )}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="self-start md:self-auto px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0A192F] dark:hover:text-white border border-slate-200 dark:border-teal-300/20 hover:border-slate-300 dark:hover:border-teal-300/40 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('إعادة ضبط القيم الافتراضية', 'Reset to Defaults')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Controls Column (7 cols) */}
          <div className="lg:col-span-7 bg-slate-50/70 dark:bg-[#112240] border border-slate-200 dark:border-teal-300/15 rounded-xl p-6 space-y-6">
            {/* 1. Container Size */}
            <div>
              <span className="block font-display text-sm font-bold text-[#0A192F] dark:text-slate-100 mb-2.5">
                {t('1. مقاس الحاوية (Container Size)', '1. Container Size')}
              </span>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    {
                      id: '20ft',
                      titleAr: 'حاوية 20 قدماً (20ft)',
                      titleEn: '20ft Container (TEU)',
                      descAr: 'مناولة قياسية TEU',
                      descEn: 'Standard TEU handling',
                    },
                    {
                      id: '40ft',
                      titleAr: 'حاوية 40 قدماً (40ft)',
                      titleEn: '40ft Container (FEU)',
                      descAr: 'قياسية أو High Cube (FEU)',
                      descEn: 'Standard or High Cube (FEU)',
                    },
                  ] as {
                    id: ContainerSize;
                    titleAr: string;
                    titleEn: string;
                    descAr: string;
                    descEn: string;
                  }[]
                ).map((opt) => {
                  const active = tariffInput.size === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateField('size', opt.id)}
                      aria-pressed={active}
                      className={`p-4 rounded-lg border text-start transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0A192F] dark:bg-[#D4AF37] text-white dark:text-[#061121] border-[#0A192F] dark:border-[#D4AF37]'
                          : 'bg-white dark:bg-[#061121] text-[#0A192F] dark:text-slate-100 border-slate-200 dark:border-teal-300/15 hover:border-slate-400 dark:hover:border-teal-300/40'
                      }`}
                    >
                      <div className="font-display text-sm font-bold">
                        {isAr ? opt.titleAr : opt.titleEn}
                      </div>
                      <div
                        className={`text-xs mt-1 ${
                          active
                            ? 'text-slate-300 dark:text-[#061121]/80'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {isAr ? opt.descAr : opt.descEn}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Cargo Type */}
            <div>
              <span className="block font-display text-sm font-bold text-[#0A192F] dark:text-slate-100 mb-2.5">
                {t('2. نوع الشحنة والتبريد (Cargo Type)', '2. Cargo & Cooling Type')}
              </span>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    {
                      id: 'dry',
                      titleAr: 'بضائع جافة (Dry)',
                      titleEn: 'Dry Cargo',
                      descAr: 'فترة سماح مجانية: 7 أيام',
                      descEn: 'Free grace period: 7 days',
                      icon: Box,
                    },
                    {
                      id: 'reefer',
                      titleAr: 'حاوية مبردة (Reefer)',
                      titleEn: 'Reefer (Refrigerated)',
                      descAr: 'فترة سماح 4 أيام + كهرباء يومية',
                      descEn: '4 free days + daily power supply',
                      icon: Snowflake,
                    },
                  ] as {
                    id: CargoType;
                    titleAr: string;
                    titleEn: string;
                    descAr: string;
                    descEn: string;
                    icon: typeof Box;
                  }[]
                ).map((opt) => {
                  const active = tariffInput.cargoType === opt.id;
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateField('cargoType', opt.id)}
                      aria-pressed={active}
                      className={`p-4 rounded-lg border text-start transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0A192F] dark:bg-[#D4AF37] text-white dark:text-[#061121] border-[#0A192F] dark:border-[#D4AF37]'
                          : 'bg-white dark:bg-[#061121] text-[#0A192F] dark:text-slate-100 border-slate-200 dark:border-teal-300/15 hover:border-slate-400 dark:hover:border-teal-300/40'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-display text-sm font-bold">
                        <Icon
                          className={`w-4 h-4 ${
                            active
                              ? 'text-[#DFB55B] dark:text-[#061121]'
                              : 'text-[#0F766E] dark:text-[#14B8A6]'
                          }`}
                        />
                        <span>{isAr ? opt.titleAr : opt.titleEn}</span>
                      </div>
                      <div
                        className={`text-xs mt-1 ${
                          active
                            ? 'text-slate-300 dark:text-[#061121]/80'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {isAr ? opt.descAr : opt.descEn}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Storage Days */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <label
                  htmlFor="storage-days-input"
                  className="font-display text-sm font-bold text-[#0A192F] dark:text-slate-100"
                >
                  {t(
                    '3. مدة بقاء الحاوية في ساحة الميناء (أيام)',
                    '3. Container Yard Storage Duration (Days)'
                  )}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="storage-days-input"
                    type="number"
                    min={0}
                    max={90}
                    value={tariffInput.storageDays}
                    onChange={(e) =>
                      updateField(
                        'storageDays',
                        Math.max(0, Math.min(90, Number(e.target.value) || 0))
                      )
                    }
                    className="w-20 h-9 px-2.5 rounded-md border border-slate-300 dark:border-teal-300/20 bg-white dark:bg-[#061121] font-mono-num text-sm font-bold text-center text-[#0A192F] dark:text-slate-100 focus:outline-none focus:border-[#0D9488]"
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {t('يوم', 'days')}
                  </span>
                </div>
              </div>

              <input
                aria-label={t('شريط اختيار عدد أيام التخزين', 'Storage duration slider')}
                type="range"
                min={0}
                max={45}
                value={Math.min(45, tariffInput.storageDays)}
                onChange={(e) => updateField('storageDays', Number(e.target.value))}
                className="w-full accent-[#14B8A6] cursor-pointer"
              />

              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                <span>
                  {t('السماح المجاني:', 'Free Grace Period:')}{' '}
                  <strong className="text-[#0A192F] dark:text-slate-100 tabular-nums">
                    {breakdown.freeDaysAllowed} {t('أيام', 'days')}
                  </strong>
                </span>
                <span>
                  {t('الأيام الخاضعة للأرضيات:', 'Billable Demurrage Days:')}{' '}
                  <strong className="text-[#0F766E] dark:text-[#14B8A6] tabular-nums">
                    {breakdown.billableStorageDays} {t('يوم', 'days')}
                  </strong>
                </span>
              </div>
            </div>

            {/* 4. Exchange Rate & X-Ray Toggle */}
            <div className="pt-4 border-t border-slate-200 dark:border-teal-300/15 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="exchange-rate-input"
                  className="block font-display text-xs font-bold text-[#0A192F] dark:text-slate-100 mb-2"
                >
                  {t(
                    'سعر الصرف المعتمد (ريال يمني لكل 1 دولار)',
                    'Exchange Rate (YER per 1 USD)'
                  )}
                </label>
                <input
                  id="exchange-rate-input"
                  type="number"
                  min={250}
                  max={5000}
                  step={10}
                  value={tariffInput.exchangeRateYer}
                  onChange={(e) =>
                    updateField(
                      'exchangeRateYer',
                      Math.max(100, Number(e.target.value) || 1650)
                    )
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-teal-300/20 bg-white dark:bg-[#061121] font-mono-num text-sm font-semibold text-[#0A192F] dark:text-slate-100 focus:outline-none focus:border-[#0D9488]"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {EXCHANGE_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => updateField('exchangeRateYer', preset.value)}
                      className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                        tariffInput.exchangeRateYer === preset.value
                          ? 'bg-[#0A192F] dark:bg-[#D4AF37] text-white dark:text-[#061121] border-[#0A192F] dark:border-[#D4AF37]'
                          : 'bg-white dark:bg-[#061121] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-teal-300/15 hover:border-slate-400'
                      }`}
                    >
                      {isAr ? preset.labelAr : preset.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col justify-center">
                <label className="flex items-start gap-3 p-3.5 rounded-lg bg-white dark:bg-[#061121] border border-slate-200 dark:border-teal-300/15 cursor-pointer hover:border-slate-300 dark:hover:border-teal-300/40 transition-colors">
                  <input
                    type="checkbox"
                    checked={tariffInput.includeXrayInspection}
                    onChange={(e) =>
                      updateField('includeXrayInspection', e.target.checked)
                    }
                    className="mt-1 w-4 h-4 accent-[#14B8A6] rounded cursor-pointer"
                  />
                  <div>
                    <span className="block text-sm font-bold text-[#0A192F] dark:text-slate-100">
                      {t(
                        'شمول رسوم الفحص بالأشعة (X-Ray)',
                        'Include Customs X-Ray Inspection Fee'
                      )}
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {t(
                        `بوابة التفتيش الإشعاعي الجمركي في محطة عدن ($${
                          tariffInput.size === '40ft' ? '85' : '55'
                        })`,
                        `Customs radiation scanner gate at Aden Terminal ($${
                          tariffInput.size === '40ft' ? '85' : '55'
                        })`
                      )}
                    </span>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Itemized Invoice Breakdown Card (5 cols) */}
          <div className="lg:col-span-5 bg-[#0A192F] dark:bg-[#061121] text-white border border-teal-300/20 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-[#DFB55B]" />
                  <h3 className="font-display text-base font-bold">
                    {t('ملخص التقدير المالي للرسوم', 'Itemized Fee Estimation Summary')}
                  </h3>
                </div>
                <span className="font-mono-num text-xs text-slate-300">
                  {tariffInput.size.toUpperCase()} ·{' '}
                  {tariffInput.cargoType === 'reefer' ? 'REEFER' : 'DRY'}
                </span>
              </div>

              {/* Line Items */}
              <div className="divide-y divide-white/10 my-4">
                {breakdown.items.map((item) => (
                  <div
                    key={item.id}
                    className="py-3.5 flex items-start justify-between gap-4"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {tx(item.labelAr)}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {tx(item.detailAr)}
                      </div>
                    </div>
                    <div className="text-end shrink-0 flex flex-col items-end">
                      <div className="text-sm font-bold text-white">
                        <span className="font-mono-num">
                          ${item.amountUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        <span className="font-mono-num">
                          {item.amountYer.toLocaleString('en-US')} YER
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Progressive Demurrage Tier Breakdown if applicable */}
              {breakdown.billableStorageDays > 0 && (
                <div className="bg-white/5 border border-white/10 rounded-lg p-3.5 text-xs text-slate-300 space-y-1 mb-4">
                  <div className="font-semibold text-[#DFB55B] mb-1">
                    {t(
                      'توزيع شرائح التأخير التصاعدية:',
                      'Progressive Demurrage Tiers:'
                    )}
                  </div>
                  <div className="flex justify-between">
                    <span>
                      {t('الشريحة الأولى (أيام 1–7 بعد السماح)', 'Tier 1 (Days 1–7 post-grace)')}
                    </span>
                    <span className="font-mono-num">
                      {breakdown.tier1Days} {t('يوم', 'days')}
                    </span>
                  </div>
                  {breakdown.tier2Days > 0 && (
                    <div className="flex justify-between">
                      <span>
                        {t(
                          'الشريحة الثانية (أيام 8–14 بعد السماح)',
                          'Tier 2 (Days 8–14 post-grace)'
                        )}
                      </span>
                      <span className="font-mono-num">
                        {breakdown.tier2Days} {t('يوم', 'days')}
                      </span>
                    </div>
                  )}
                  {breakdown.tier3Days > 0 && (
                    <div className="flex justify-between">
                      <span>
                        {t('الشريحة الثالثة (15 يوماً فأكثر)', 'Tier 3 (Day 15+)')}
                      </span>
                      <span className="font-mono-num">
                        {breakdown.tier3Days} {t('يوم', 'days')}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Grand Total */}
            <div className="pt-5 border-t border-white/15">
              <div className="flex items-baseline justify-between mb-2">
                <span className="text-sm font-semibold text-slate-300">
                  {t('الإجمالي التقديري بالدولار الأمريكي', 'Estimated Total (USD)')}
                </span>
                <span
                  data-testid="tariff-total-usd"
                  className="font-mono-num text-3xl font-bold text-[#DFB55B]"
                >
                  ${breakdown.totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex items-baseline justify-between pb-4 border-b border-white/10">
                <span className="text-xs text-slate-400">
                  {t(
                    `المعادل بالريال اليمني (بسعر ${breakdown.exchangeRateYer.toLocaleString('en-US')} ر.ي)`,
                    `Equivalent in Yemeni Rial (@ ${breakdown.exchangeRateYer.toLocaleString('en-US')} YER)`
                  )}
                </span>
                <span
                  data-testid="tariff-total-yer"
                  className="font-mono-num text-lg font-bold text-teal-300"
                >
                  {breakdown.totalYer.toLocaleString('en-US')} {t('ر.ي', 'YER')}
                </span>
              </div>

              <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">
                {t(
                  'ملاحظة: هذه الحاسبة تقديرية لرسوم الميناء والأرضيات فقط ولا تشمل الرسوم الجمركية على قيمة البضاعة أو غرامات الخط الملاحي (Detention).',
                  'Note: This estimate covers port handling and yard storage fees only, excluding ad-valorem customs duties and shipping line detention charges.'
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
