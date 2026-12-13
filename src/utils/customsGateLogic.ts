import { buildTimeline } from '../data/adenPortData';
import {
  AuditLogEntry,
  ContainerRecord,
  CustomsActionType,
  GateVerificationResult,
  UserAccount,
} from '../types/port';

export interface GateOutEligibility {
  eligible: boolean;
  customsCleared: boolean;
  feesPaid: boolean;
  blockingCode:
    | 'xray_required'
    | 'physical_inspection'
    | 'customs_pending'
    | 'unpaid_fees'
    | null;
  blockingReasonAr: string | null;
  blockingReasonEn: string | null;
}

/**
 * Evaluates whether a container satisfies BOTH mandatory prerequisites
 * for a valid Gate-Out Pass:
 * 1. Customs Cleared (no active X-Ray flag, no pending Physical Inspection, and customsStatus is cleared/gate_out_issued)
 * 2. Port E-Payment Settled (`feesPaid === true`)
 */
export function evaluateGateOutEligibility(
  container: Pick<
    ContainerRecord,
    | 'customsStatus'
    | 'xrayFlagged'
    | 'physicalInspectionRequired'
    | 'feesPaid'
  >
): GateOutEligibility {
  const xrayPending =
    Boolean(container.xrayFlagged) || container.customsStatus === 'xray_flagged';
  const physicalPending =
    Boolean(container.physicalInspectionRequired) ||
    container.customsStatus === 'physical_inspection';
  const customsCleared =
    !xrayPending &&
    !physicalPending &&
    (container.customsStatus === 'cleared' ||
      container.customsStatus === 'gate_out_issued');
  const feesPaid = Boolean(container.feesPaid);

  if (xrayPending) {
    return {
      eligible: false,
      customsCleared: false,
      feesPaid,
      blockingCode: 'xray_required',
      blockingReasonAr: 'بانتظار إتمام الفحص بالأشعة (X-Ray)',
      blockingReasonEn: 'Awaiting X-Ray scanner inspection completion',
    };
  }

  if (physicalPending) {
    return {
      eligible: false,
      customsCleared: false,
      feesPaid,
      blockingCode: 'physical_inspection',
      blockingReasonAr: 'بانتظار إتمام المعاينة الفعلية الميدانية',
      blockingReasonEn: 'Awaiting physical customs inspection completion',
    };
  }

  if (!customsCleared) {
    return {
      eligible: false,
      customsCleared: false,
      feesPaid,
      blockingCode: 'customs_pending',
      blockingReasonAr: 'بانتظار اعتماد التخليص الجمركي',
      blockingReasonEn: 'Awaiting customs clearance approval',
    };
  }

  if (!feesPaid) {
    return {
      eligible: false,
      customsCleared: true,
      feesPaid: false,
      blockingCode: 'unpaid_fees',
      blockingReasonAr: 'بانتظار سداد الرسوم المينائية إلكترونياً',
      blockingReasonEn: 'Awaiting electronic port fee settlement',
    };
  }

  return {
    eligible: true,
    customsCleared: true,
    feesPaid: true,
    blockingCode: null,
    blockingReasonAr: null,
    blockingReasonEn: null,
  };
}

export type CustomsWorkflowResult =
  | {
      ok: true;
      container: ContainerRecord;
      auditEntry: Omit<AuditLogEntry, 'id' | 'sequenceNo'>;
    }
  | {
      ok: false;
      errorAr: string;
    };

/**
 * Pure multi-stage customs inspection & Gate-Out workflow state machine.
 * Enforces that Gate-Out issuance requires BOTH customs clearance AND e-payment settlement.
 */
export function applyCustomsWorkflowAction(
  current: ContainerRecord,
  action: CustomsActionType,
  actor: Pick<UserAccount, 'id' | 'fullNameAr' | 'role'>,
  noteAr: string | undefined,
  nowIso: string,
  generatedPermitNo?: string
): CustomsWorkflowResult {
  const cleanNote = (noteAr ?? '').trim();

  if (action === 'flag_xray') {
    const resolvedNote =
      cleanNote || 'إحالة للفحص الإشعاعي الدقيق (X-Ray) ومطابقة البند الجمركي';
    const nextStage =
      current.currentStage === 'shipped' || current.currentStage === 'transit'
        ? current.currentStage
        : 'customs_inspection';
    const updated: ContainerRecord = {
      ...current,
      xrayFlagged: true,
      xrayNoteAr: resolvedNote,
      inspectorNoteAr: resolvedNote,
      inspectedByAr: actor.fullNameAr,
      inspectedAtIso: nowIso,
      customsStatus: 'xray_flagged',
      currentStage: nextStage,
      statusLabelAr: 'مطلوب فحص بالأشعة (X-Ray) — محالة للمسار الإشعاعي',
      timeline: buildTimeline(
        nextStage,
        current.originPortAr,
        current.terminalNameAr,
        current.etaIso
      ),
    };

    return {
      ok: true,
      container: updated,
      auditEntry: {
        timestampIso: nowIso,
        actorId: actor.id,
        actorNameAr: actor.fullNameAr,
        actorRole: actor.role,
        actionType: 'XRAY_FLAGGED',
        actionLabelAr: 'تحويل حاوية للفحص بالأشعة (X-Ray)',
        targetId: current.containerNo,
        detailsAr: `إحالة الحاوية ${current.containerNo} (${current.hsCode}) للفحص بالأشعة — ${resolvedNote}`,
      },
    };
  }

  if (action === 'flag_physical_inspection') {
    const resolvedNote =
      cleanNote ||
      'إحالة للمعاينة الفعلية الميدانية ومطابقة الطرود والأختام الجمركية';
    const nextStage =
      current.currentStage === 'shipped' || current.currentStage === 'transit'
        ? current.currentStage
        : 'customs_inspection';
    const updated: ContainerRecord = {
      ...current,
      physicalInspectionRequired: true,
      inspectorNoteAr: resolvedNote,
      inspectedByAr: actor.fullNameAr,
      inspectedAtIso: nowIso,
      customsStatus: 'physical_inspection',
      currentStage: nextStage,
      statusLabelAr: 'قيد المعاينة الفعلية الميدانية — جمرك ميناء عدن',
      timeline: buildTimeline(
        nextStage,
        current.originPortAr,
        current.terminalNameAr,
        current.etaIso
      ),
    };

    return {
      ok: true,
      container: updated,
      auditEntry: {
        timestampIso: nowIso,
        actorId: actor.id,
        actorNameAr: actor.fullNameAr,
        actorRole: actor.role,
        actionType: 'PHYSICAL_INSPECTION_FLAGGED',
        actionLabelAr: 'تحويل حاوية للمعاينة الفعلية',
        targetId: current.containerNo,
        detailsAr: `إحالة الحاوية ${current.containerNo} (${current.hsCode}) للمعاينة الفعلية — ${resolvedNote}`,
      },
    };
  }

  if (action === 'save_inspector_note') {
    if (!cleanNote) {
      return {
        ok: false,
        errorAr: 'يرجى إدخال نص ملاحظة المفتش الجمركي قبل الحفظ.',
      };
    }

    const updated: ContainerRecord = {
      ...current,
      inspectorNoteAr: cleanNote,
      xrayNoteAr: current.xrayFlagged ? cleanNote : current.xrayNoteAr,
      inspectedByAr: actor.fullNameAr,
      inspectedAtIso: nowIso,
    };

    return {
      ok: true,
      container: updated,
      auditEntry: {
        timestampIso: nowIso,
        actorId: actor.id,
        actorNameAr: actor.fullNameAr,
        actorRole: actor.role,
        actionType: 'INSPECTOR_NOTE_ADDED',
        actionLabelAr: 'تسجيل ملاحظة مفتش جمركي',
        targetId: current.containerNo,
        detailsAr: `توثيق ملاحظة المفتش على الحاوية ${current.containerNo}: ${cleanNote}`,
      },
    };
  }

  if (action === 'approve_clearance') {
    const resolvedNote =
      cleanNote ||
      current.inspectorNoteAr ||
      'مطابقة المستندات والفحص سليمة — معتمد ومفسوح جمركياً';
    const updated: ContainerRecord = {
      ...current,
      xrayFlagged: false,
      physicalInspectionRequired: false,
      inspectorNoteAr: resolvedNote,
      inspectedByAr: actor.fullNameAr,
      inspectedAtIso: nowIso,
      customsStatus: 'cleared',
      currentStage: 'fees_cleared',
      statusLabelAr: current.feesPaid
        ? 'معتمد ومفسوح جمركياً ومُسدد الرسوم — جاهز لإصدار تصريح الخروج'
        : 'معتمد ومفسوح جمركياً — بانتظار سداد الرسوم المينائية',
      timeline: buildTimeline(
        'fees_cleared',
        current.originPortAr,
        current.terminalNameAr,
        current.etaIso
      ),
    };

    return {
      ok: true,
      container: updated,
      auditEntry: {
        timestampIso: nowIso,
        actorId: actor.id,
        actorNameAr: actor.fullNameAr,
        actorRole: actor.role,
        actionType: 'CUSTOMS_CLEARED',
        actionLabelAr: 'اعتماد الفسح والتخليص الجمركي',
        targetId: current.containerNo,
        detailsAr: `اعتماد البيان الجمركي ${current.customsDeclarationNo} للحاوية ${current.containerNo} (المستورد: ${current.importerNameAr})${
          cleanNote ? ` — ملاحظة المفتش: ${cleanNote}` : ''
        }`,
      },
    };
  }

  if (action === 'issue_gate_out') {
    const eligibility = evaluateGateOutEligibility(current);
    if (!eligibility.eligible) {
      return {
        ok: false,
        errorAr: `لا يمكن إصدار تصريح الخروج للحاوية ${current.containerNo}: ${eligibility.blockingReasonAr}.`,
      };
    }

    const permitNo =
      current.gateOutPermitNo ??
      generatedPermitNo ??
      `GO-ADN-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const updated: ContainerRecord = {
      ...current,
      xrayFlagged: false,
      physicalInspectionRequired: false,
      customsStatus: 'gate_out_issued',
      currentStage: 'gate_out',
      statusLabelAr: `تم إصدار تصريح الخروج (${permitNo})`,
      gateOutPermitNo: permitNo,
      gateOutIssuedAtIso: current.gateOutIssuedAtIso ?? nowIso,
      yardBay: `مصرح بالخروج عبر البوابة الرئيسية — ${permitNo}`,
      timeline: buildTimeline(
        'gate_out',
        current.originPortAr,
        current.terminalNameAr,
        current.etaIso
      ),
    };

    return {
      ok: true,
      container: updated,
      auditEntry: {
        timestampIso: nowIso,
        actorId: actor.id,
        actorNameAr: actor.fullNameAr,
        actorRole: actor.role,
        actionType: 'GATE_OUT_ISSUED',
        actionLabelAr: 'إصدار تصريح خروج من البوابة (Gate-Out)',
        targetId: current.containerNo,
        detailsAr: `إصدار تصريح الخروج الإلكتروني ${permitNo} للحاوية ${current.containerNo} (المستورد: ${current.importerNameAr}) بعد استيفاء الفسح الجمركي وسداد الرسوم`,
      },
    };
  }

  return { ok: false, errorAr: 'الإجراء الجمركي غير معروف.' };
}

/**
 * Verifies a scanned QR payload (`YEADE|GO-...|ISO|DECL`), a Gate-Out Permit No.,
 * or an ISO Container Number against the authoritative container registry.
 */
export function verifyGateOutPassPure(
  rawInput: string,
  containers: ContainerRecord[],
  nowIso: string,
  includeConfidentialFields = true
): GateVerificationResult {
  const trimmed = rawInput.trim();
  const normalized = trimmed.toUpperCase();

  if (!normalized) {
    return {
      scannedCode: trimmed,
      timestampIso: nowIso,
      verdict: 'rejected_invalid',
      badgeAr: 'رمز غير صالح أو منتهٍ',
      badgeEn: 'Invalid or Expired Code',
      reasonAr: 'يرجى إدخال رمز تصريح الخروج أو رقم الحاوية للتحقق عند البوابة.',
      reasonEn: 'Please enter a Gate-Out pass reference or container number to verify.',
    };
  }

  // Parse structured QR payload if pipe-delimited: YEADE|PERMIT|CONTAINER|DECL
  let qrPermit: string | null = null;
  let qrContainer: string | null = null;
  let qrDecl: string | null = null;
  let isStructuredQr = false;

  if (normalized.includes('|')) {
    isStructuredQr = true;
    const parts = normalized.split('|').map((p) => p.trim());
    if (parts.length !== 4 || parts[0] !== 'YEADE') {
      return {
        scannedCode: trimmed,
        timestampIso: nowIso,
        verdict: 'rejected_invalid',
        badgeAr: 'رمز غير صالح أو منتهٍ',
        badgeEn: 'Invalid or Tampered Pass',
        reasonAr:
          'تنسيق رمز QR غير مطابق لمعيار بوابة ميناء عدن الرقمي (YEADE) أو تم التلاعب به.',
        reasonEn:
          'QR payload format does not match the Port of Aden (YEADE) standard or appears tampered.',
      };
    }
    qrPermit = parts[1];
    qrContainer = parts[2];
    qrDecl = parts[3];
  }

  // Locate container by structured QR, permit number, or container ISO number
  const matched = containers.find((c) => {
    const cNo = c.containerNo.toUpperCase();
    const pNo = c.gateOutPermitNo?.toUpperCase() ?? '';
    if (isStructuredQr) {
      return cNo === qrContainer || (pNo !== '' && pNo === qrPermit);
    }
    return cNo === normalized || (pNo !== '' && pNo === normalized);
  });

  if (!matched) {
    return {
      scannedCode: trimmed,
      timestampIso: nowIso,
      verdict: 'rejected_invalid',
      badgeAr: 'رمز غير صالح أو منتهٍ',
      badgeEn: 'Invalid or Expired Code',
      reasonAr: `الرمز "${trimmed}" غير مسجل في منظومة تصاريح ميناء عدن أو منتهي الصلاحية.`,
      reasonEn: `Code "${trimmed}" is not registered in the Port of Aden pass registry or has expired.`,
    };
  }

  // Tamper check on structured QR payload
  if (isStructuredQr) {
    const expectedPermit = matched.gateOutPermitNo?.toUpperCase();
    const expectedDecl = matched.customsDeclarationNo.toUpperCase();
    if (
      matched.containerNo.toUpperCase() !== qrContainer ||
      (expectedPermit && qrPermit !== expectedPermit) ||
      qrDecl !== expectedDecl
    ) {
      return {
        scannedCode: trimmed,
        timestampIso: nowIso,
        verdict: 'rejected_invalid',
        badgeAr: 'رمز غير صالح أو منتهٍ',
        badgeEn: 'Invalid or Tampered Pass',
        reasonAr:
          'عدم تطابق بيانات رمز QR مع سجل الحاوية أو البيان الجمركي المعتمد — يشتبه بتلاعب في التصريح.',
        reasonEn:
          'QR payload mismatch with official container or customs declaration records — suspected tampering.',
        containerNo: matched.containerNo,
        vesselName: matched.vesselName,
        vesselImo: matched.vesselImo,
        terminalNameAr: matched.terminalNameAr,
      };
    }
  }

  const baseDetails = {
    scannedCode: trimmed,
    timestampIso: nowIso,
    containerNo: matched.containerNo,
    permitNo: matched.gateOutPermitNo,
    vesselName: matched.vesselName,
    vesselImo: matched.vesselImo,
    terminalNameAr: matched.terminalNameAr,
    customsStatus: matched.customsStatus,
    xrayFlagged: matched.xrayFlagged,
    physicalInspectionRequired: Boolean(matched.physicalInspectionRequired),
    inspectorNoteAr: matched.inspectorNoteAr ?? matched.xrayNoteAr,
    feesPaid: Boolean(matched.feesPaid),
    paymentReceiptNo: matched.paymentReceiptNo,
    ...(includeConfidentialFields
      ? {
          importerNameAr: matched.importerNameAr,
          customsDeclarationNo: matched.customsDeclarationNo,
        }
      : {}),
  };

  const eligibility = evaluateGateOutEligibility(matched);

  if (!eligibility.customsCleared) {
    return {
      ...baseDetails,
      verdict: 'rejected_inspection',
      badgeAr: 'مرفوض — قيد الفحص الجمركي',
      badgeEn: 'Rejected — Under Customs Inspection',
      reasonAr: `توقف خروج الحاوية ${matched.containerNo}: ${eligibility.blockingReasonAr}.`,
      reasonEn: `Exit blocked for container ${matched.containerNo}: ${eligibility.blockingReasonEn}.`,
    };
  }

  if (!eligibility.feesPaid) {
    return {
      ...baseDetails,
      verdict: 'rejected_unpaid',
      badgeAr: 'مرفوض — غير مسدد',
      badgeEn: 'Rejected — Unpaid Port Fees',
      reasonAr: `الحاوية ${matched.containerNo} مفسوحة جمركياً ولكن لم يتم سداد الرسوم المينائية بعد (${eligibility.blockingReasonAr}).`,
      reasonEn: `Container ${matched.containerNo} is customs cleared, but port fees remain unpaid (${eligibility.blockingReasonEn}).`,
    };
  }

  // Both customs cleared AND fees paid — check if an official permit exists
  if (matched.customsStatus !== 'gate_out_issued' && !matched.gateOutPermitNo) {
    return {
      ...baseDetails,
      verdict: 'rejected_invalid',
      badgeAr: 'رمز غير صالح أو منتهٍ',
      badgeEn: 'No Active Gate-Out Permit',
      reasonAr: `الحاوية ${matched.containerNo} مفسوحة ومسددة ولكن لم يُصدر لها رقم تصريح خروج إلكتروني بعد.`,
      reasonEn: `Container ${matched.containerNo} is cleared and paid, but an electronic Gate-Out permit number has not been issued yet.`,
    };
  }

  return {
    ...baseDetails,
    verdict: 'accepted',
    badgeAr: 'مقبول — مسموح بالخروج',
    badgeEn: 'Accepted — Authorized for Exit',
    reasonAr: `تم التحقق بنجاح: الحاوية ${matched.containerNo} مفسوحة جمركياً ومسددة الرسوم (${
      matched.paymentReceiptNo ?? 'مُسدد'
    }) بموجب تصريح البوابة ${matched.gateOutPermitNo}.`,
    reasonEn: `Verified: Container ${matched.containerNo} is customs cleared and fees settled (${
      matched.paymentReceiptNo ?? 'Settled'
    }) under Gate-Out Permit ${matched.gateOutPermitNo}.`,
  };
}
