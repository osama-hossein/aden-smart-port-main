import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  QrCode,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  GateVerificationResult,
  RoleProjectedContainer,
} from '../types/port';

interface GateScannerModalProps {
  isOpen: boolean;
  initialCode?: string | null;
  containers: RoleProjectedContainer[];
  onVerifyCode: (code: string) => Promise<GateVerificationResult>;
  onClose: () => void;
}

export function GateScannerModal({
  isOpen,
  initialCode,
  containers,
  onVerifyCode,
  onClose,
}: GateScannerModalProps) {
  const { t, tx, isAr, formatDateTime, formatCustomsStatus } = useLanguage();
  const [codeInput, setCodeInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [activeResult, setActiveResult] =
    useState<GateVerificationResult | null>(null);
  const [history, setHistory] = useState<GateVerificationResult[]>([]);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && initialCode) {
      setCodeInput(initialCode);
      setErrorText(null);
      let cancelled = false;
      (async () => {
        setVerifying(true);
        try {
          const res = await onVerifyCode(initialCode);
          if (!cancelled) {
            setActiveResult(res);
            setHistory((prev) => [res, ...prev].slice(0, 6));
          }
        } catch (err) {
          if (!cancelled) {
            setErrorText(
              err instanceof Error
                ? tx(err.message)
                : t(
                    'تعذر التحقق من رمز البوابة حالياً.',
                    'Unable to verify gate pass at this time.'
                  )
            );
          }
        } finally {
          if (!cancelled) setVerifying(false);
        }
      })();
      return () => {
        cancelled = true;
      };
    }
    return undefined;
  }, [isOpen, initialCode, onVerifyCode, t, tx]);

  // Build dynamic quick-test presets from live containers
  const quickPresets = useMemo(() => {
    const validPass = containers.find(
      (c) =>
        c.customsStatus === 'gate_out_issued' ||
        (!c.isRedactedForPublic &&
          Boolean(c.gateOutPermitNo) &&
          Boolean(c.feesPaid))
    );
    const unpaidCleared = containers.find(
      (c) => c.customsStatus === 'cleared'
    );
    const inspectionHeld = containers.find(
      (c) =>
        c.xrayFlagged ||
        c.physicalInspectionRequired ||
        c.customsStatus === 'xray_flagged' ||
        c.customsStatus === 'physical_inspection'
    );

    const validCode =
      validPass && !validPass.isRedactedForPublic && validPass.gateOutPermitNo
        ? validPass.gateOutPermitNo
        : validPass?.containerNo ?? 'GO-ADN-2026-8812';

    return [
      {
        id: 'valid',
        code: validCode,
        labelAr: 'تصريح سليم ومسدد',
        labelEn: 'Valid Cleared & Paid',
        tone: 'emerald' as const,
      },
      {
        id: 'unpaid',
        code: unpaidCleared?.containerNo ?? 'OOLU6194823',
        labelAr: 'مفسوحة غير مسددة',
        labelEn: 'Cleared, Unpaid',
        tone: 'amber' as const,
      },
      {
        id: 'inspection',
        code: inspectionHeld?.containerNo ?? 'CMAU4512980',
        labelAr: 'قيد الفحص الجمركي',
        labelEn: 'Under Inspection',
        tone: 'orange' as const,
      },
      {
        id: 'tampered',
        code: 'GO-ADN-2026-FAKE9',
        labelAr: 'رمز غير صالح / مزوّر',
        labelEn: 'Invalid / Tampered',
        tone: 'red' as const,
      },
    ];
  }, [containers]);

  if (!isOpen) return null;

  const runVerification = async (rawCode: string) => {
    setCodeInput(rawCode);
    setVerifying(true);
    setErrorText(null);
    try {
      const res = await onVerifyCode(rawCode);
      setActiveResult(res);
      setHistory((prev) => [res, ...prev].slice(0, 6));
    } catch (err) {
      setErrorText(
        err instanceof Error
          ? tx(err.message)
          : t(
              'تعذر التحقق من رمز البوابة حالياً.',
              'Unable to verify gate pass at this time.'
            )
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runVerification(codeInput);
  };

  const getVerdictStyles = (verdict: GateVerificationResult['verdict']) => {
    if (verdict === 'accepted') {
      return {
        box: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-500/40 text-emerald-950 dark:text-emerald-100',
        badge: 'bg-emerald-600 text-white',
        Icon: CheckCircle2,
      };
    }
    if (verdict === 'rejected_unpaid') {
      return {
        box: 'bg-amber-50 dark:bg-amber-950/45 border-amber-300 dark:border-amber-500/40 text-amber-950 dark:text-amber-100',
        badge: 'bg-amber-600 text-white',
        Icon: CreditCard,
      };
    }
    if (verdict === 'rejected_inspection') {
      return {
        box: 'bg-orange-50 dark:bg-orange-950/45 border-orange-300 dark:border-orange-500/40 text-orange-950 dark:text-orange-100',
        badge: 'bg-orange-600 text-white',
        Icon: ShieldAlert,
      };
    }
    return {
      box: 'bg-red-50 dark:bg-red-950/45 border-red-300 dark:border-red-500/40 text-red-950 dark:text-red-100',
      badge: 'bg-red-600 text-white',
      Icon: XCircle,
    };
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gate-scanner-modal-title"
      className="fixed inset-0 z-50 bg-[#06101F]/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print-hide"
      onClick={onClose}
    >
      <div
        data-testid="gate-scanner-modal"
        className="bg-white dark:bg-[#0B1B33] text-[#0F172A] dark:text-slate-100 rounded-xl max-w-3xl w-full border border-slate-200 dark:border-teal-300/20 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0A192F] text-white px-5 sm:px-6 py-4 flex items-center justify-between gap-4 border-b border-teal-300/20">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#112240] border border-[#DFB55B]/40 flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5 text-[#DFB55B]" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#DFB55B]">
                {t(
                  'بوابة الخروج الرئيسية · ميناء عدن (YEADE)',
                  'Main Exit Gate Terminal · Port of Aden (YEADE)'
                )}
              </div>
              <h2
                id="gate-scanner-modal-title"
                className="font-display text-lg sm:text-xl font-bold truncate"
              >
                {t(
                  'محاكي بوابة الخروج والتحقق من الرمز (Gate Scanner)',
                  'Gate-Out QR & Pass Verification Simulator (Gate Scanner)'
                )}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('إغلاق محاكي البوابة', 'Close Gate Scanner')}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Scan Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <label
              htmlFor="gate-scanner-code-input"
              className="block text-xs sm:text-sm font-bold text-[#0A192F] dark:text-slate-100"
            >
              {t(
                'أدخل رقم تصريح الخروج أو رقم الحاوية (ISO 6346) أو نص رمز QR:',
                'Enter Gate-Out Permit No., Container No. (ISO 6346), or full QR payload:'
              )}
            </label>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <ScanLine className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="gate-scanner-code-input"
                  data-testid="gate-scanner-input"
                  type="text"
                  dir="ltr"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="GO-ADN-2026-8812 / PONU2047891 / YEADE|..."
                  className="w-full h-11 ps-9 pe-3 rounded-lg border border-slate-300 dark:border-teal-300/25 bg-slate-50 dark:bg-[#061121] font-mono-num text-sm text-[#0A192F] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0D9488]"
                />
              </div>

              <button
                type="submit"
                data-testid="gate-scanner-submit-btn"
                disabled={verifying}
                className="h-11 px-5 rounded-lg bg-[#0A192F] dark:bg-[#D4AF37] hover:bg-[#112240] dark:hover:bg-[#DFB55B] text-white dark:text-[#061121] font-display text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4 text-[#DFB55B] dark:text-[#061121]" />
                <span>
                  {verifying
                    ? t('جارٍ التحقق...', 'Verifying...')
                    : t('فحص والتحقق عند البوابة', 'Verify at Gate')}
                </span>
              </button>
            </div>
          </form>

          {/* Quick Scenario Presets */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {t(
                'سيناريوهات اختبار سريعة (انقر للمحاكاة الفورية وتوثيق القيد في سجل التدقيق):',
                'Quick Test Scenarios (click to simulate immediately and log to Audit Trail):'
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {quickPresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`gate-preset-${preset.id}`}
                  disabled={verifying}
                  onClick={() => void runVerification(preset.code)}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-teal-300/15 bg-slate-50 dark:bg-[#112240] hover:border-[#D4AF37] text-start text-xs font-semibold text-[#0A192F] dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-between gap-2"
                >
                  <span className="truncate">
                    {isAr ? preset.labelAr : preset.labelEn}
                  </span>
                  <span className="font-mono-num text-[11px] text-[#0F766E] dark:text-[#5EEAD4] shrink-0">
                    {preset.code}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {errorText && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 text-xs sm:text-sm font-semibold text-red-800 dark:text-red-200"
            >
              {errorText}
            </div>
          )}

          {/* Immediate Verification Verdict Card */}
          {activeResult && (() => {
            const style = getVerdictStyles(activeResult.verdict);
            const VerdictIcon = style.Icon;
            return (
              <div
                data-testid="gate-scanner-verdict"
                data-verdict={activeResult.verdict}
                role="status"
                className={`rounded-xl border p-4 sm:p-5 space-y-4 ${style.box}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold ${style.badge}`}
                    >
                      <VerdictIcon className="w-4 h-4 shrink-0" />
                      <span>
                        {isAr ? activeResult.badgeAr : activeResult.badgeEn}
                      </span>
                    </span>
                  </div>
                  <div className="text-[11px] opacity-80 font-mono-num">
                    {formatDateTime(activeResult.timestampIso, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </div>
                </div>

                <p className="text-xs sm:text-sm font-semibold leading-relaxed">
                  {isAr ? activeResult.reasonAr : activeResult.reasonEn}
                </p>

                {activeResult.containerNo && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-current/15 text-xs">
                    <div>
                      <div className="opacity-70">
                        {t('رقم الحاوية', 'Container No.')}
                      </div>
                      <div className="font-mono-num font-bold mt-0.5">
                        {activeResult.containerNo}
                      </div>
                    </div>
                    <div>
                      <div className="opacity-70">{t('السفينة', 'Vessel')}</div>
                      <div className="font-bold mt-0.5">
                        {activeResult.vesselName}
                      </div>
                      {activeResult.vesselImo && (
                        <div className="font-mono-num text-[11px] opacity-75">
                          {activeResult.vesselImo}
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="opacity-70">
                        {t('الحالة الجمركية', 'Customs Status')}
                      </div>
                      <div className="font-bold mt-0.5">
                        {activeResult.customsStatus
                          ? formatCustomsStatus(activeResult.customsStatus)
                          : '-'}
                      </div>
                    </div>
                    <div>
                      <div className="opacity-70">
                        {t('السداد والتصريح', 'Fees & Permit')}
                      </div>
                      <div className="font-bold mt-0.5">
                        {activeResult.feesPaid
                          ? t('مسدد الرسوم', 'Fees Settled')
                          : t('غير مسدد', 'Unpaid')}
                      </div>
                      {activeResult.permitNo && (
                        <div className="font-mono-num text-[11px] opacity-80">
                          {activeResult.permitNo}
                        </div>
                      )}
                    </div>

                    {activeResult.terminalNameAr && (
                      <div className="col-span-2">
                        <div className="opacity-70">
                          {t('المحطة المينائية', 'Port Terminal')}
                        </div>
                        <div className="font-semibold mt-0.5">
                          {tx(activeResult.terminalNameAr)}
                        </div>
                      </div>
                    )}

                    {activeResult.importerNameAr && (
                      <div className="col-span-2">
                        <div className="opacity-70">
                          {t('المستورد المعتمد', 'Authorized Importer')}
                        </div>
                        <div className="font-semibold mt-0.5">
                          {tx(activeResult.importerNameAr)}
                        </div>
                      </div>
                    )}

                    {activeResult.inspectorNoteAr && (
                      <div className="col-span-2 sm:col-span-4 pt-2 border-t border-current/10">
                        <div className="opacity-70">
                          {t('ملاحظة المفتش الجمركي:', 'Inspector Note:')}
                        </div>
                        <div className="font-semibold mt-0.5">
                          {tx(activeResult.inspectorNoteAr)}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-2 border-t border-current/15 flex items-center gap-1.5 text-[11px] font-semibold opacity-85">
                  <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {t(
                      'تم توثيق محاولة التحقق هذه تلقائياً في سجل الرقابة والتدقيق (Audit Log) بالتاريخ والوقت والحالة.',
                      'This verification attempt has been logged automatically in the Immutable Audit Log with timestamp and status.'
                    )}
                  </span>
                </div>
              </div>
            );
          })()}

          {/* Recent Session Scan History */}
          {history.length > 0 && (
            <div className="pt-3 border-t border-slate-200 dark:border-teal-300/15 space-y-2">
              <div className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>
                  {t(
                    `سجل فحوصات البوابة في هذه الجلسة (${history.length})`,
                    `Gate Verification Attempts This Session (${history.length})`
                  )}
                </span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-teal-300/10 border border-slate-200 dark:border-teal-300/15 rounded-lg overflow-hidden text-xs">
                {history.map((item, idx) => (
                  <div
                    key={`${item.timestampIso}-${idx}`}
                    className="px-3 py-2 bg-slate-50/70 dark:bg-[#061121]/60 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-num font-bold text-[#0A192F] dark:text-slate-100 truncate">
                        {item.scannedCode}
                      </span>
                      {item.containerNo &&
                        item.containerNo !== item.scannedCode.toUpperCase() && (
                          <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                            ({item.containerNo})
                          </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-bold ${
                          item.verdict === 'accepted'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : item.verdict === 'rejected_unpaid'
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {isAr ? item.badgeAr : item.badgeEn}
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-400">
                        {formatDateTime(item.timestampIso, {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
