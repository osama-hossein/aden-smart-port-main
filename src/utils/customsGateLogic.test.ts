import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_CONTAINERS } from '../data/adenPortData';
import { ContainerRecord } from '../types/port';
import {
  applyCustomsWorkflowAction,
  evaluateGateOutEligibility,
  verifyGateOutPassPure,
} from './customsGateLogic';
import { buildSafeCsv } from './simulationLogic';
import { translateDomainText } from '../i18n/domainTranslator';

const CUSTOMS_ACTOR = {
  id: 'u-customs-1',
  fullNameAr: 'أ. نادية باوزير',
  role: 'customs_officer' as const,
};

function cloneContainer(containerNo: string): ContainerRecord {
  const found = INITIAL_CONTAINERS.find((c) => c.containerNo === containerNo);
  assert.ok(found, `Expected seeded container ${containerNo} to exist`);
  return {
    ...found,
    timeline: found.timeline.map((s) => ({ ...s })),
  };
}

test('evaluateGateOutEligibility enforces both customs clearance AND e-payment', () => {
  const xrayBlocked = evaluateGateOutEligibility({
    customsStatus: 'xray_flagged',
    xrayFlagged: true,
    physicalInspectionRequired: false,
    feesPaid: true,
  });
  assert.equal(xrayBlocked.eligible, false);
  assert.equal(xrayBlocked.blockingCode, 'xray_required');
  assert.match(xrayBlocked.blockingReasonAr ?? '', /X-Ray/);

  const physicalBlocked = evaluateGateOutEligibility({
    customsStatus: 'physical_inspection',
    xrayFlagged: false,
    physicalInspectionRequired: true,
    feesPaid: true,
  });
  assert.equal(physicalBlocked.eligible, false);
  assert.equal(physicalBlocked.blockingCode, 'physical_inspection');
  assert.match(physicalBlocked.blockingReasonAr ?? '', /المعاينة الفعلية/);

  const unpaidBlocked = evaluateGateOutEligibility({
    customsStatus: 'cleared',
    xrayFlagged: false,
    physicalInspectionRequired: false,
    feesPaid: false,
  });
  assert.equal(unpaidBlocked.eligible, false);
  assert.equal(unpaidBlocked.customsCleared, true);
  assert.equal(unpaidBlocked.feesPaid, false);
  assert.equal(unpaidBlocked.blockingCode, 'unpaid_fees');
  assert.match(unpaidBlocked.blockingReasonAr ?? '', /سداد الرسوم/);

  const eligible = evaluateGateOutEligibility({
    customsStatus: 'cleared',
    xrayFlagged: false,
    physicalInspectionRequired: false,
    feesPaid: true,
  });
  assert.equal(eligible.eligible, true);
  assert.equal(eligible.blockingCode, null);
});

test('applyCustomsWorkflowAction handles multi-stage inspection and blocks Gate-Out until cleared + paid', () => {
  const nowIso = '2026-12-13T10:00:00.000Z';
  let container = cloneContainer('TCNU8824156');
  container.feesPaid = false;

  // 1. Save inspector note
  const noteRes = applyCustomsWorkflowAction(
    container,
    'save_inspector_note',
    CUSTOMS_ACTOR,
    'مراجعة عدد الطرود ومطابقة شهادة المنشأ',
    nowIso
  );
  assert.equal(noteRes.ok, true);
  if (!noteRes.ok) return;
  container = noteRes.container;
  assert.equal(
    container.inspectorNoteAr,
    'مراجعة عدد الطرود ومطابقة شهادة المنشأ'
  );
  assert.equal(noteRes.auditEntry.actionType, 'INSPECTOR_NOTE_ADDED');

  // 2. Flag Physical Inspection
  const physRes = applyCustomsWorkflowAction(
    container,
    'flag_physical_inspection',
    CUSTOMS_ACTOR,
    'فتح الحاوية للمعاينة الميدانية في ساحة ACT',
    nowIso
  );
  assert.equal(physRes.ok, true);
  if (!physRes.ok) return;
  container = physRes.container;
  assert.equal(container.customsStatus, 'physical_inspection');
  assert.equal(container.physicalInspectionRequired, true);
  assert.equal(physRes.auditEntry.actionType, 'PHYSICAL_INSPECTION_FLAGGED');

  // 3. Attempting Gate-Out during physical inspection MUST fail
  const blockedDuringInspection = applyCustomsWorkflowAction(
    container,
    'issue_gate_out',
    CUSTOMS_ACTOR,
    undefined,
    nowIso
  );
  assert.equal(blockedDuringInspection.ok, false);
  if (!blockedDuringInspection.ok) {
    assert.match(blockedDuringInspection.errorAr, /المعاينة الفعلية/);
  }

  // 4. Approve customs clearance (clears X-Ray and physical inspection flags)
  const clearRes = applyCustomsWorkflowAction(
    container,
    'approve_clearance',
    CUSTOMS_ACTOR,
    'المعاينة مطابقة تماماً — مسموح بالتخليص',
    nowIso
  );
  assert.equal(clearRes.ok, true);
  if (!clearRes.ok) return;
  container = clearRes.container;
  assert.equal(container.customsStatus, 'cleared');
  assert.equal(container.xrayFlagged, false);
  assert.equal(container.physicalInspectionRequired, false);
  assert.equal(clearRes.auditEntry.actionType, 'CUSTOMS_CLEARED');

  // 5. Attempting Gate-Out while cleared but UNPAID MUST fail
  const blockedUnpaid = applyCustomsWorkflowAction(
    container,
    'issue_gate_out',
    CUSTOMS_ACTOR,
    undefined,
    nowIso
  );
  assert.equal(blockedUnpaid.ok, false);
  if (!blockedUnpaid.ok) {
    assert.match(blockedUnpaid.errorAr, /سداد الرسوم/);
  }

  // 6. Once importer pays fees, Gate-Out succeeds and assigns a permit
  container = {
    ...container,
    feesPaid: true,
    paymentReceiptNo: 'RCPT-ADN-2026-9991',
  };
  const gateRes = applyCustomsWorkflowAction(
    container,
    'issue_gate_out',
    CUSTOMS_ACTOR,
    undefined,
    nowIso,
    'GO-ADN-2026-9991'
  );
  assert.equal(gateRes.ok, true);
  if (!gateRes.ok) return;
  assert.equal(gateRes.container.customsStatus, 'gate_out_issued');
  assert.equal(gateRes.container.gateOutPermitNo, 'GO-ADN-2026-9991');
  assert.equal(gateRes.auditEntry.actionType, 'GATE_OUT_ISSUED');
});

test('verifyGateOutPassPure returns all 4 authoritative verdicts and enforces RBAC redaction', () => {
  const nowIso = '2026-12-13T11:30:00.000Z';
  const containers = INITIAL_CONTAINERS.map((c) => ({ ...c }));

  // 1. Valid Cleared + Paid QR Payload -> Accepted
  const validContainer = containers.find((c) => c.containerNo === 'PONU2047891')!;
  const validQr = `YEADE|${validContainer.gateOutPermitNo}|${validContainer.containerNo}|${validContainer.customsDeclarationNo}`;
  const accepted = verifyGateOutPassPure(validQr, containers, nowIso, true);
  assert.equal(accepted.verdict, 'accepted');
  assert.equal(accepted.badgeAr, 'مقبول — مسموح بالخروج');
  assert.equal(accepted.importerNameAr, validContainer.importerNameAr);

  // Redacted check for non-confidential viewer
  const acceptedRedacted = verifyGateOutPassPure(validQr, containers, nowIso, false);
  assert.equal(acceptedRedacted.verdict, 'accepted');
  assert.equal(acceptedRedacted.importerNameAr, undefined);
  assert.equal(acceptedRedacted.customsDeclarationNo, undefined);

  // 2. Cleared + Unpaid -> Rejected Unpaid
  const unpaid = verifyGateOutPassPure('OOLU6194823', containers, nowIso, true);
  assert.equal(unpaid.verdict, 'rejected_unpaid');
  assert.equal(unpaid.badgeAr, 'مرفوض — غير مسدد');

  // 3. X-Ray Flagged -> Rejected Under Inspection
  const inspection = verifyGateOutPassPure('CMAU4512980', containers, nowIso, true);
  assert.equal(inspection.verdict, 'rejected_inspection');
  assert.equal(inspection.badgeAr, 'مرفوض — قيد الفحص الجمركي');

  // 4. Tampered QR / Unknown Code -> Rejected Invalid
  const tampered = verifyGateOutPassPure(
    `YEADE|GO-ADN-2026-8812|PONU2047891|DEC-FAKE-9999`,
    containers,
    nowIso,
    true
  );
  assert.equal(tampered.verdict, 'rejected_invalid');
  assert.equal(tampered.badgeAr, 'رمز غير صالح أو منتهٍ');

  const unknown = verifyGateOutPassPure('GO-ADN-2026-0000', containers, nowIso, true);
  assert.equal(unknown.verdict, 'rejected_invalid');
});

test('buildSafeCsv prepends UTF-8 BOM and safely escapes Arabic text, commas, quotes, newlines, and formulas', () => {
  const csv = buildSafeCsv(
    ['رقم الحاوية', 'الوصف والملاحظة', 'المستورد'],
    [
      [
        'MSKU9043215',
        'فحص "الأشعة", مطابقة\nسطر ثاني',
        '=HYPERLINK("http://evil.test","شركة عدن")',
      ],
    ]
  );

  // Starts with UTF-8 BOM \uFEFF (0xEF 0xBB 0xBF in UTF-8 bytes)
  assert.equal(csv.charCodeAt(0), 0xfeff);
  const bytes = Buffer.from(csv, 'utf8');
  assert.equal(bytes[0], 0xef);
  assert.equal(bytes[1], 0xbb);
  assert.equal(bytes[2], 0xbf);

  // Preserves Arabic text cleanly
  assert.match(csv, /رقم الحاوية/);
  assert.match(csv, /فحص ""الأشعة"", مطابقة/);
  // Neutralizes formula injection with leading apostrophe
  assert.match(csv, /'=HYPERLINK/);
});

test('domainTranslator translates new customs inspection, gate scanner, and reset phrases cleanly into English', () => {
  const samples = [
    'تمت إعادة ضبط بيانات العرض التجريبي بالكامل إلى الحالة المبدئية المعتمدة لميناء عدن.',
    'بانتظار إتمام المعاينة الفعلية الميدانية',
    'تحقق بوابة الخروج — مقبول (مسموح بالخروج)',
    'فحص الرمز (PONU2047891) عند بوابة الخروج: مقبول — مسموح بالخروج — تم التحقق بنجاح: الحاوية PONU2047891 مفسوحة جمركياً ومسددة الرسوم (RCPT-ADN-2026-8812) بموجب تصريح البوابة GO-ADN-2026-8812.',
  ];

  for (const ar of samples) {
    const en = translateDomainText(ar, 'en');
    assert.equal(
      /[\u0600-\u06FF]/.test(en),
      false,
      `Expected no Arabic characters left in English translation of "${ar}", got: "${en}"`
    );
  }
});
