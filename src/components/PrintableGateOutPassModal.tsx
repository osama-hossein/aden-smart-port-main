import {
  AlertTriangle,
  Anchor,
  CheckCircle2,
  Printer,
  QrCode,
  ShieldCheck,
  Snowflake,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { ContainerRecord } from '../types/port';
import { evaluateGateOutEligibility } from '../utils/customsGateLogic';

interface PrintableGateOutPassModalProps {
  container: ContainerRecord | null;
  onClose: () => void;
  onOpenGateScanner?: (code: string) => void;
}

/**
 * Generates a deterministic 21x21 QR-like scannable verification matrix SVG
 * from the pass reference string, including standard 7x7 finder patterns.
 */
function buildQrMatrix(seed: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inFinder =
        (r < 8 && c < 8) ||
        (r < 8 && c >= size - 8) ||
        (r >= size - 8 && c < 8);
      if (inFinder) continue;
      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
        continue;
      }
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash >>> 24) % 2 === 0;
    }
  }
  return grid;
}

export function PrintableGateOutPassModal({
  container,
  onClose,
  onOpenGateScanner,
}: PrintableGateOutPassModalProps) {
  const { t, tx, isAr, formatDateTime } = useLanguage();

  if (!container) return null;

  const eligibility = evaluateGateOutEligibility(container);
  const permitNo =
    container.gateOutPermitNo ?? `GO-ADN-2026-${container.containerNo.slice(-4)}`;
  const issuedDate = formatDateTime(
    container.gateOutIssuedAtIso ?? new Date().toISOString(),
    {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }
  );

  const verificationPayload = `YEADE|${permitNo}|${container.containerNo}|${container.customsDeclarationNo}`;
  const qrMatrix = buildQrMatrix(verificationPayload);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="official-gate-pass-title"
      className="fixed inset-0 z-50 bg-[#06101F]/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print-pass-shell"
      onClick={onClose}
    >
      <div
        data-testid="printable-gate-out-pass"
        className="bg-white rounded-xl max-w-2xl w-full border border-slate-300 shadow-2xl overflow-hidden my-auto print:shadow-none print:border-slate-400"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Official Yemen Gulf of Aden Ports Corporation Header */}
        <div className="bg-[#0A192F] text-white p-5 sm:p-6 flex items-start justify-between gap-4 border-b-4 border-[#DFB55B]">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#DFB55B] font-bold">
              <Anchor className="w-4 h-4 shrink-0" />
              <span>
                {t(
                  'الجمهورية اليمنية · مؤسسة موانئ خليج عدن اليمنية',
                  'Republic of Yemen · Yemen Gulf of Aden Ports Corporation'
                )}
              </span>
            </div>
            <div className="text-[11px] font-mono text-slate-300 tracking-wide">
              YEMEN GULF OF ADEN PORTS CORPORATION — PORT OF ADEN (UN/LOCODE: YEADE)
            </div>
            <h2
              id="official-gate-pass-title"
              className="font-display text-xl sm:text-2xl font-bold pt-1"
            >
              {t(
                'تصريح خروج حاوية من البوابة (Gate-Out Pass)',
                'Official Container Gate-Out Pass'
              )}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('إغلاق نافذة تصريح الخروج', 'Close Gate-Out Pass modal')}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer print-hide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Official Document Body */}
        <div className="p-6 space-y-5 text-sm">
          {/* Reference & Status Strip */}
          <div
            className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              eligibility.eligible
                ? 'bg-teal-50/70 border-teal-200'
                : 'bg-amber-50/80 border-amber-300'
            }`}
          >
            <div>
              <div className="text-xs text-slate-600">
                {t('رقم تصريح الخروج الإلكتروني', 'Electronic Gate-Out Permit No.')}
              </div>
              <div className="font-bold text-lg text-[#0A192F] mt-0.5">
                <span className="font-mono-num">{permitNo}</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {t('تاريخ الإصدار:', 'Issued At:')} {issuedDate}
              </div>
            </div>
            {eligibility.eligible ? (
              <div className="flex items-center gap-2 text-[#0F766E] font-bold text-xs sm:text-sm">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>
                  {t(
                    'معتمد ومفسوح جمركياً ومُسدد الرسوم — مصرح بالخروج',
                    'Customs Cleared & Fees Settled — Authorized for Exit'
                  )}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-amber-800 font-bold text-xs sm:text-sm">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span>
                  {t('غير مؤهل للخروج حالياً:', 'Exit Blocked:')}{' '}
                  {isAr
                    ? eligibility.blockingReasonAr
                    : eligibility.blockingReasonEn}
                </span>
              </div>
            )}
          </div>

          {/* Main Particulars + Scannable QR Verification Badge */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
            <div className="sm:col-span-8 grid grid-cols-2 gap-x-5 gap-y-3.5 text-xs">
              <div>
                <div className="text-slate-500 mb-0.5">
                  {t('رقم الحاوية (ISO 6346)', 'Container Number (ISO 6346)')}
                </div>
                <div className="text-sm font-bold text-[#0A192F]">
                  <span className="font-mono-num">{container.containerNo}</span>
                </div>
              </div>
              <div>
                <div className="text-slate-500 mb-0.5">
                  {t('نوع الحاوية والوزن', 'Container Spec & Gross Weight')}
                </div>
                <div className="font-bold text-[#0A192F] flex flex-wrap items-center gap-1.5">
                  <span className="font-mono-num">{container.specType}</span>
                  {container.temperatureC !== undefined && (
                    <span className="inline-flex items-center gap-0.5 text-sky-700">
                      <Snowflake className="w-3 h-3" />
                      <span className="font-mono-num">
                        {container.temperatureC > 0
                          ? `+${container.temperatureC}`
                          : container.temperatureC}
                        °C
                      </span>
                    </span>
                  )}
                </div>
                <div className="text-slate-500">
                  <span className="font-mono-num">
                    {container.grossWeightKg.toLocaleString('en-US')} kg
                  </span>
                </div>
              </div>

              <div>
                <div className="text-slate-500 mb-0.5">
                  {t(
                    'السفينة والرحلة والخط الملاحي',
                    'Vessel, Voyage & Shipping Line'
                  )}
                </div>
                <div className="font-bold text-[#0A192F]">{container.vesselName}</div>
                <div className="text-slate-500">
                  <span className="font-mono-num">{container.vesselImo}</span> ·{' '}
                  <span className="font-mono-num">
                    VOY-2026-{container.vesselImo.replace(/\D/g, '').slice(-3) || '408'}
                  </span>
                </div>
                <div className="text-slate-500">
                  {container.shippingLine} · {t('من', 'From')}{' '}
                  {tx(container.originPortAr)}
                </div>
              </div>
              <div>
                <div className="text-slate-500 mb-0.5">
                  {t('بوليصة الشحن (B/L)', 'Bill of Lading (B/L)')}
                </div>
                <div className="font-bold text-[#0A192F]">
                  <span className="font-mono-num">{container.billOfLading}</span>
                </div>
                <div className="text-slate-500">{tx(container.terminalNameAr)}</div>
              </div>

              <div>
                <div className="text-slate-500 mb-0.5">
                  {t('رقم البيان الجمركي', 'Customs Declaration No.')}
                </div>
                <div className="font-bold text-[#0F766E]">
                  <span className="font-mono-num">
                    {container.customsDeclarationNo}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-slate-500 mb-0.5">
                  {t('سند سداد الرسوم المينائية', 'Port Fees Receipt Ref.')}
                </div>
                <div className="font-bold text-[#0A192F]">
                  <span className="font-mono-num">
                    {container.paymentReceiptNo ??
                      t(
                        'مُسوى عبر المخلص المعتمد',
                        'Settled via Licensed Customs Broker'
                      )}
                  </span>
                </div>
              </div>

              <div className="col-span-2 pt-2 border-t border-slate-100">
                <div className="text-slate-500 mb-0.5">
                  {t('المستورد المعتمد', 'Authorized Importer / Consignee')}
                </div>
                <div className="font-bold text-[#0A192F] text-sm">
                  {tx(container.importerNameAr)}
                </div>
              </div>

              <div className="col-span-2">
                <div className="text-slate-500 mb-0.5">
                  {t(
                    'البند الجمركي (HS Code) ووصف البضاعة',
                    'HS Code & Cargo Manifest Description'
                  )}
                </div>
                <div className="font-semibold text-slate-800">
                  <span className="font-mono-num font-bold text-[#0F766E]">
                    HS {container.hsCode}
                  </span>{' '}
                  — {tx(container.cargoManifestAr)}
                </div>
              </div>

              {(container.inspectorNoteAr || container.xrayNoteAr) && (
                <div className="col-span-2 pt-2 border-t border-slate-100">
                  <div className="text-slate-500 mb-0.5">
                    {t('ملاحظة المفتش الجمركي', 'Customs Inspector Note')}
                  </div>
                  <div className="font-semibold text-slate-700">
                    {tx(container.inspectorNoteAr ?? container.xrayNoteAr)}
                  </div>
                </div>
              )}
            </div>

            {/* Scannable QR Verification Badge (4 cols) */}
            <div className="sm:col-span-4 border border-slate-200 rounded-xl p-4 bg-slate-50/70 flex flex-col items-center text-center gap-2">
              <div className="text-[11px] font-bold text-[#0A192F]">
                {t('رمز التحقق الرقمي للبوابة', 'Digital Gate Verification QR')}
              </div>
              <svg
                data-testid="gate-pass-qr"
                viewBox="0 0 21 21"
                className="w-32 h-32 bg-white p-2 border border-slate-300 rounded-lg"
                role="img"
                aria-label={t(
                  `رمز التحقق QR لتصريح الخروج ${permitNo}`,
                  `QR verification code for Gate-Out Pass ${permitNo}`
                )}
              >
                {qrMatrix.map((row, r) =>
                  row.map((cell, c) =>
                    cell ? (
                      <rect
                        key={`${r}-${c}`}
                        x={c}
                        y={r}
                        width={1}
                        height={1}
                        fill="#0A192F"
                      />
                    ) : null
                  )
                )}
              </svg>
              <div className="text-[10px] text-slate-500 leading-snug">
                {t(
                  'يُمسح ضوئياً عند بوابة الخروج الرئيسية لميناء عدن',
                  'Scan electronically at the Port of Aden Main Exit Gate'
                )}
              </div>
              <div className="text-[10px] font-bold text-[#0F766E] px-2 py-0.5 bg-white border border-slate-200 rounded">
                <span className="font-mono-num">YEADE-{permitNo.slice(-4)}</span>
              </div>
            </div>
          </div>

          {/* Official Footer Stamp */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0" />
              <span>
                {t(
                  'وثيقة رسمية صادرة إلكترونياً من منظومة ميناء عدن الذكي ومصلحة الجمارك — صالحة لخروج الشاحنة خلال 48 ساعة.',
                  'Official electronic document issued by the Aden Smart Port System & Customs Authority — valid for truck gate exit within 48 hours.'
                )}
              </span>
            </div>
          </div>

          {/* Action Buttons (Hidden when printing) */}
          <div className="flex flex-wrap items-center gap-3 pt-2 print-hide">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-5 py-2.5 rounded-lg bg-[#0A192F] hover:bg-[#112240] text-white font-display text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#DFB55B]" />
              <span>{t('طباعة تصريح الخروج', 'Print Gate-Out Pass')}</span>
            </button>
            {onOpenGateScanner && (
              <button
                type="button"
                data-testid="verify-pass-at-gate-btn"
                onClick={() => {
                  onClose();
                  onOpenGateScanner(verificationPayload);
                }}
                className="px-4 py-2.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white font-display text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
                <span>
                  {t('اختبار الرمز في محاكي البوابة', 'Verify at Gate Scanner')}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {t('إغلاق', 'Close')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
