import { useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  Lock,
  Printer,
  QrCode,
  Snowflake,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { ContainerRecord, UserAccount } from '../../types/port';
import { evaluateGateOutEligibility } from '../../utils/customsGateLogic';
import { calculatePortTariff } from '../../utils/portLogic';

export type PaymentChannel = 'kuraimi_mfloos' | 'aden_pay' | 'bank_transfer';

interface ImporterDashboardProps {
  currentUser: UserAccount;
  containers: ContainerRecord[];
  onPayFees: (
    containerNo: string,
    paymentChannel: PaymentChannel
  ) => Promise<void>;
  onOpenPrintPass: (container: ContainerRecord) => void;
  onOpenGateScanner?: (code?: string) => void;
  onExportManifestsCsv?: () => void;
}

const PAYMENT_CHANNELS: { id: PaymentChannel; labelAr: string; labelEn: string }[] = [
  {
    id: 'kuraimi_mfloos',
    labelAr: 'بنك الكريمي (إم فلوس)',
    labelEn: 'Al-Kuraimi Bank (M-Floos)',
  },
  {
    id: 'aden_pay',
    labelAr: 'عدن باي (AdenPay)',
    labelEn: 'AdenPay Digital Wallet',
  },
  {
    id: 'bank_transfer',
    labelAr: 'تحويل بنكي (البنك الأهلي اليمني)',
    labelEn: 'Bank Transfer (National Bank of Yemen)',
  },
];

export function ImporterDashboard({
  currentUser,
  containers,
  onPayFees,
  onOpenPrintPass,
  onOpenGateScanner,
  onExportManifestsCsv,
}: ImporterDashboardProps) {
  const { t, tx, isAr, formatCustomsStatus } = useLanguage();
  const [selectedChannels, setSelectedChannels] = useState<
    Record<string, PaymentChannel>
  >({});
  const [payingNo, setPayingNo] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const handleSettle = async (containerNo: string) => {
    const channel = selectedChannels[containerNo] ?? 'kuraimi_mfloos';
    setPayingNo(containerNo);
    setFeedbackMsg(null);
    try {
      await onPayFees(containerNo, channel);
      setFeedbackMsg({
        type: 'ok',
        text: t(
          `تم تسديد الرسوم المينائية للحاوية ${containerNo} إلكترونياً وإصدار إيصال السداد وتصريح الخروج.`,
          `Port fees for container ${containerNo} settled electronically. Payment receipt and Gate-Out Pass issued.`
        ),
      });
    } catch (err) {
      setFeedbackMsg({
        type: 'err',
        text:
          err instanceof Error
            ? tx(err.message)
            : t(
                'تعذر إتمام عملية السداد الإلكتروني حالياً.',
                'Unable to complete electronic payment at this time.'
              ),
      });
    } finally {
      setPayingNo(null);
    }
  };

  return (
    <div className="bg-[#F8FAFC] dark:bg-[#061121] min-h-[75vh]">
      <div className="bg-[#0A192F] text-white border-b border-teal-300/15">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#DFB55B] mb-1.5">
                <Lock className="w-4 h-4" />
                <span>
                  {t(
                    'بوابة التاجر والمستورد المعزولة · معرف الحساب:',
                    'Isolated Importer / Trader Portal · Account ID:'
                  )}{' '}
                  <span className="font-mono-num">{currentUser.importerId}</span>
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2.5">
                <Building2 className="w-7 h-7 text-[#DFB55B] shrink-0" />
                <span>{tx(currentUser.organizationAr)}</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {t(
                  'عزل بيانات تام: تظهر هنا حصرياً الحاويات المسجلة على حسابك التجاري مع التفاصيل الكاملة، السداد الإلكتروني، وتصاريح الخروج القابلة للطباعة.',
                  'Strict data isolation: only containers registered to your commercial account appear here with full manifest details, e-payment, and printable Gate-Out passes.'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs">
              <div>
                <div className="text-slate-400">
                  {t('شحنات حسابك التجاري', 'Your Account Shipments')}
                </div>
                <div
                  data-testid="importer-container-count"
                  className="font-mono-num text-2xl font-bold text-[#DFB55B]"
                >
                  {containers.length}
                </div>
              </div>
              <div>
                <div className="text-slate-400">
                  {t('تصاريح خروج جاهزة', 'Ready Gate-Out Passes')}
                </div>
                <div className="font-mono-num text-2xl font-bold text-teal-300">
                  {
                    containers.filter(
                      (c) => evaluateGateOutEligibility(c).eligible
                    ).length
                  }
                </div>
              </div>
              {onOpenGateScanner && (
                <button
                  type="button"
                  onClick={() => onOpenGateScanner()}
                  className="px-3.5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#DFB55B] text-[#061121] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>{t('محاكي البوابة', 'Gate Scanner')}</span>
                </button>
              )}
              {onExportManifestsCsv && (
                <button
                  type="button"
                  onClick={onExportManifestsCsv}
                  data-testid="export-manifests-csv-btn"
                  className="px-3.5 py-2 rounded-lg border border-teal-300/25 bg-[#112240] hover:border-[#DFB55B] text-white font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#DFB55B]" />
                  <span>{t('تصدير شحناتي CSV', 'Export My Shipments CSV')}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {feedbackMsg && (
          <div
            role="status"
            data-testid="importer-payment-feedback"
            className={`p-4 rounded-xl border text-xs sm:text-sm font-semibold ${
              feedbackMsg.type === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-500/30 text-red-800 dark:text-red-200'
            }`}
          >
            {tx(feedbackMsg.text)}
          </div>
        )}

        {containers.length === 0 ? (
          <div className="maritime-card rounded-xl p-10 text-center text-sm text-slate-600 dark:text-slate-300">
            {t(
              `لا توجد حالياً حاويات مسجلة على معرف المستورد (${currentUser.importerId}).`,
              `No containers are currently registered under Importer ID (${currentUser.importerId}).`
            )}
          </div>
        ) : (
          <div
            data-testid="importer-containers-list"
            className="grid grid-cols-1 gap-5"
          >
            {containers.map((c) => {
              const tariff = calculatePortTariff({
                size: c.size,
                cargoType: c.cargoType,
                storageDays: Math.max(1, c.storageDays),
                includeXrayInspection: true,
                exchangeRateYer: 1650,
              });
              const eligibility = evaluateGateOutEligibility(c);
              const isPaid = Boolean(c.feesPaid);
              const canPrintPass = eligibility.eligible;
              const selectedChannel =
                selectedChannels[c.containerNo] ?? 'kuraimi_mfloos';

              return (
                <article
                  key={c.containerNo}
                  className="maritime-card rounded-xl overflow-hidden"
                >
                  <div className="p-5 border-b border-slate-200 dark:border-teal-300/15 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mb-1">
                        <span className="font-mono-num font-bold text-[#0F766E] dark:text-[#14B8A6]">
                          HS {c.hsCode}
                        </span>
                        <span>·</span>
                        <span className="font-mono-num">{c.billOfLading}</span>
                        <span>·</span>
                        <span>{c.specType}</span>
                        {c.temperatureC !== undefined && (
                          <span className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-300 font-mono-num font-bold">
                            <Snowflake className="w-3.5 h-3.5" />
                            {c.temperatureC}°C
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-baseline gap-3">
                        <h2 className="font-mono-num text-xl font-bold text-[#0A192F] dark:text-white">
                          {c.containerNo}
                        </h2>
                        <span className="text-xs sm:text-sm font-bold text-[#0F766E] dark:text-[#14B8A6]">
                          {formatCustomsStatus(c.customsStatus)}
                        </span>
                        {isPaid && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>
                              {t('مسددة', 'Paid')}{' '}
                              {c.paymentReceiptNo ? `(${c.paymentReceiptNo})` : ''}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {canPrintPass ? (
                        <>
                          <button
                            type="button"
                            data-testid={`print-gate-pass-btn-${c.containerNo}`}
                            onClick={() => onOpenPrintPass(c)}
                            className="px-4 py-2.5 text-xs font-bold rounded-lg bg-[#0A192F] dark:bg-[#D4AF37] hover:bg-[#112240] dark:hover:bg-[#DFB55B] text-white dark:text-[#061121] inline-flex items-center gap-2 cursor-pointer transition-colors"
                          >
                            <Printer className="w-4 h-4 text-[#DFB55B] dark:text-[#061121]" />
                            <span>
                              {t(
                                'طباعة تصريح الخروج (Gate-Out Pass)',
                                'Print Gate-Out Pass'
                              )}
                            </span>
                          </button>
                          {onOpenGateScanner && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenGateScanner(
                                  c.gateOutPermitNo ?? c.containerNo
                                )
                              }
                              className="px-3 py-2.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-teal-300/25 text-[#0A192F] dark:text-slate-100 hover:border-[#0D9488] inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <QrCode className="w-4 h-4 text-[#0D9488] dark:text-[#14B8A6]" />
                              <span>{t('تحقق عند البوابة', 'Verify at Gate')}</span>
                            </button>
                          )}
                        </>
                      ) : (
                        <div
                          data-testid={`importer-blocked-reason-${c.containerNo}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/30 text-xs font-bold text-amber-800 dark:text-amber-300"
                        >
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>
                            {t('تصريح الخروج محجوب:', 'Gate-Out Blocked:')}{' '}
                            {isAr
                              ? eligibility.blockingReasonAr
                              : eligibility.blockingReasonEn}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Cargo Details (7 cols) */}
                    <div className="lg:col-span-7 space-y-4">
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">
                          {t(
                            'وصف البضاعة المسجل في المانيفست',
                            'Registered Cargo Manifest Description'
                          )}
                        </div>
                        <p className="text-sm font-semibold text-[#0A192F] dark:text-slate-100">
                          {tx(c.cargoManifestAr)}
                        </p>
                        {(c.inspectorNoteAr || c.xrayNoteAr) && (
                          <div className="mt-2 p-2.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/25 text-xs text-amber-900 dark:text-amber-200">
                            <span className="font-bold">
                              {t('ملاحظة مفتش الجمارك:', 'Customs Inspector Note:')}{' '}
                            </span>
                            <span>{tx(c.inspectorNoteAr ?? c.xrayNoteAr)}</span>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100 dark:border-teal-300/10 text-xs">
                        <div>
                          <span className="text-slate-500 dark:text-slate-400 block">
                            {t('السفينة والمحطة', 'Vessel & Terminal')}
                          </span>
                          <strong className="text-[#0A192F] dark:text-slate-100">
                            {c.vesselName}
                          </strong>
                          <div className="text-slate-500 dark:text-slate-400">
                            {tx(c.terminalNameAr)}
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-500 dark:text-slate-400 block">
                            {t(
                              'البيان الجمركي والقيمة',
                              'Customs Decl. & Value'
                            )}
                          </span>
                          <div className="font-bold text-[#0A192F] dark:text-slate-100">
                            <span className="font-mono-num">
                              {c.customsDeclarationNo}
                            </span>
                          </div>
                          <div className="text-slate-500 dark:text-slate-400">
                            <span className="font-mono-num">
                              ${c.customsValueUsd.toLocaleString('en-US')}
                            </span>
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-500 dark:text-slate-400 block">
                            {t('موقع الساحة والوزن', 'Yard Location & Weight')}
                          </span>
                          <div className="font-bold text-[#0F766E] dark:text-[#14B8A6]">
                            <span className="font-mono-num">{tx(c.yardBay)}</span>
                          </div>
                          <div className="text-slate-500 dark:text-slate-400">
                            <span className="font-mono-num">
                              {c.grossWeightKg.toLocaleString('en-US')} kg
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Itemized Port Fee Summary & E-Payment (5 cols) */}
                    <div className="lg:col-span-5 bg-slate-50 dark:bg-[#061121]/80 border border-slate-200 dark:border-teal-300/15 rounded-lg p-4 space-y-2.5 text-xs">
                      <div className="font-display font-bold text-[#0A192F] dark:text-slate-100 flex items-center justify-between pb-2 border-b border-slate-200 dark:border-teal-300/15">
                        <span>
                          {t(
                            'تفصيل الرسوم المينائية المقدّرة',
                            'Estimated Port Charges Breakdown'
                          )}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {t('أيام الساحة:', 'Yard Days:')}{' '}
                          <strong className="font-mono-num text-[#0A192F] dark:text-slate-200">
                            {c.storageDays}
                          </strong>
                        </span>
                      </div>
                      {tariff.items.map((item) => (
                        <div key={item.id} className="flex justify-between gap-2">
                          <span className="text-slate-600 dark:text-slate-300">
                            {tx(item.labelAr)}
                          </span>
                          <span className="font-mono-num font-semibold text-[#0A192F] dark:text-slate-100">
                            ${item.amountUsd.toFixed(2)}
                          </span>
                        </div>
                      ))}
                      <div className="pt-2 border-t border-slate-200 dark:border-teal-300/15 flex items-baseline justify-between font-bold">
                        <span className="text-[#0A192F] dark:text-slate-100">
                          {t('الإجمالي (USD / YER)', 'Total (USD / YER)')}
                        </span>
                        <div className="flex flex-col items-end">
                          <div className="text-sm text-[#0F766E] dark:text-[#DFB55B]">
                            <span className="font-mono-num">
                              ${tariff.totalUsd.toFixed(2)}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="font-mono-num">
                              {tariff.totalYer.toLocaleString('en-US')}
                            </span>{' '}
                            {t('ر.ي', 'YER')}
                          </div>
                        </div>
                      </div>

                      {/* E-Payment Settlement Control */}
                      {!isPaid ? (
                        <div className="pt-3 mt-2 border-t border-slate-200 dark:border-teal-300/15 space-y-2">
                          <label
                            htmlFor={`pay-channel-${c.containerNo}`}
                            className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                          >
                            {t(
                              'قناة السداد الإلكتروني (بوابة عدن المالية):',
                              'Electronic Payment Channel (Aden Financial Gateway):'
                            )}
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <select
                              id={`pay-channel-${c.containerNo}`}
                              value={selectedChannel}
                              onChange={(e) =>
                                setSelectedChannels((prev) => ({
                                  ...prev,
                                  [c.containerNo]: e.target
                                    .value as PaymentChannel,
                                }))
                              }
                              className="flex-1 h-9 px-2.5 rounded-lg border border-slate-300 dark:border-teal-300/20 bg-white dark:bg-[#112240] text-xs text-[#0A192F] dark:text-slate-100 focus:outline-none focus:border-[#14B8A6]"
                            >
                              {PAYMENT_CHANNELS.map((ch) => (
                                <option key={ch.id} value={ch.id}>
                                  {t(ch.labelAr, ch.labelEn)}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              data-testid={`pay-fees-btn-${c.containerNo}`}
                              disabled={payingNo === c.containerNo}
                              onClick={() => handleSettle(c.containerNo)}
                              className="h-9 px-3.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>
                                {payingNo === c.containerNo
                                  ? t('جارٍ السداد...', 'Processing...')
                                  : t('سداد الرسوم الآن', 'Pay Fees Now')}
                              </span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="pt-2.5 mt-2 border-t border-slate-200 dark:border-teal-300/15 flex items-center justify-between text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {t(
                                'تم سداد الرسوم المينائية بالكامل',
                                'Port fees settled in full'
                              )}
                            </span>
                          </span>
                          {c.paymentReceiptNo && (
                            <span className="font-mono-num">
                              {c.paymentReceiptNo}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
