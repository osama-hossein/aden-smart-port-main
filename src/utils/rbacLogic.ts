import {
  AuditLogEntry,
  BerthSlot,
  ContainerRecord,
  RoleProjectedContainer,
  UserAccount,
  UserRole,
  Vessel,
} from '../types/port';
import { sanitizeContainerForPublic } from './portLogic';

export const ROLE_LABELS_AR: Record<UserRole, string> = {
  port_admin: 'مدير الميناء والعمليات',
  customs_officer: 'موظف الجمارك',
  shipping_agent: 'وكيل ملاحي',
  importer: 'تاجر / مستورد',
};

/**
 * Checks whether a user is authorized to inspect the confidential manifest
 * (importer name, cargo manifest, HS code, customs value) of a specific container.
 */
export function canViewConfidentialManifest(
  user: UserAccount | null,
  container: ContainerRecord
): boolean {
  if (!user || user.status !== 'approved') return false;
  if (user.role === 'port_admin' || user.role === 'customs_officer') return true;
  if (user.role === 'shipping_agent') {
    return Boolean(user.agencyId && user.agencyId === container.agencyId);
  }
  if (user.role === 'importer') {
    return Boolean(user.importerId && user.importerId === container.importerId);
  }
  return false;
}

/**
 * Projects a container strictly according to the caller's role and ownership.
 * Public visitors and unauthorized roles receive only sanitized operational fields.
 */
export function projectContainerForUser(
  user: UserAccount | null,
  container: ContainerRecord
): RoleProjectedContainer {
  if (canViewConfidentialManifest(user, container)) {
    return {
      ...container,
      isRedactedForPublic: false,
    };
  }
  return sanitizeContainerForPublic(container);
}

/**
 * Strictly scopes vessels for the Shipping Agent workspace.
 */
export function getScopedVesselsForUser(
  user: UserAccount | null,
  vessels: Vessel[]
): Vessel[] {
  if (!user || user.status !== 'approved') return [];
  if (user.role === 'port_admin' || user.role === 'customs_officer') {
    return vessels;
  }
  if (user.role === 'shipping_agent' && user.agencyId) {
    return vessels.filter((v) => v.agencyId === user.agencyId);
  }
  return [];
}

/**
 * Strictly scopes containers for role-specific dashboards (Importer / Shipping Agent / Customs / Admin).
 */
export function getScopedContainersForUser(
  user: UserAccount | null,
  containers: ContainerRecord[]
): ContainerRecord[] {
  if (!user || user.status !== 'approved') return [];
  if (user.role === 'port_admin' || user.role === 'customs_officer') {
    return containers;
  }
  if (user.role === 'shipping_agent' && user.agencyId) {
    return containers.filter((c) => c.agencyId === user.agencyId);
  }
  if (user.role === 'importer' && user.importerId) {
    return containers.filter((c) => c.importerId === user.importerId);
  }
  return [];
}

/**
 * Anti-fraud registration guard:
 * External self-registration may ONLY request commercial roles (`importer` or `shipping_agent`)
 * and is ALWAYS created with `status: 'pending'` until approved by a Port Admin.
 */
export function validateCommercialRegistrationInput(input: {
  fullNameAr: string;
  organizationAr: string;
  commercialRegNo: string;
  email: string;
  password: string;
  requestedRole: string;
}): { ok: true; sanitizedRole: 'importer' | 'shipping_agent' } | { ok: false; errorAr: string } {
  const email = input.email.trim().toLowerCase();
  if (!input.fullNameAr.trim() || input.fullNameAr.trim().length < 3) {
    return { ok: false, errorAr: 'يرجى إدخال الاسم الكامل (3 أحرف على الأقل).' };
  }
  if (!input.organizationAr.trim() || input.organizationAr.trim().length < 3) {
    return { ok: false, errorAr: 'يرجى إدخال اسم الشركة أو المؤسسة التجارية.' };
  }
  if (!input.commercialRegNo.trim() || input.commercialRegNo.trim().length < 4) {
    return { ok: false, errorAr: 'يرجى إدخال رقم السجل التجاري المعتمد.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, errorAr: 'يرجى إدخال بريد إلكتروني صحيح.' };
  }
  if (!input.password || input.password.length < 8) {
    return { ok: false, errorAr: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.' };
  }
  if (input.requestedRole !== 'importer' && input.requestedRole !== 'shipping_agent') {
    return {
      ok: false,
      errorAr:
        'لا يُسمح بالتسجيل الذاتي بصلاحيات إدارية أو جمركية؛ التسجيل متاح فقط لحسابات التجار أو الوكلاء الملاحيين.',
    };
  }
  return { ok: true, sanitizedRole: input.requestedRole };
}

/**
 * Allocates a vessel to an available berth slot and updates the vessel's status & berth label.
 */
export function allocateBerthPure(
  berths: BerthSlot[],
  vessels: Vessel[],
  berthId: string,
  vesselId: string,
  assignedCranes: string[]
): { ok: true; berths: BerthSlot[]; vessels: Vessel[]; berthNameAr: string; vesselName: string } | { ok: false; errorAr: string } {
  const targetBerth = berths.find((b) => b.id === berthId);
  if (!targetBerth) {
    return { ok: false, errorAr: 'الرصيف المطلوب غير موجود.' };
  }
  if (targetBerth.status === 'maintenance') {
    return { ok: false, errorAr: 'لا يمكن تخصيص رصيف قيد الصيانة.' };
  }
  if (targetBerth.vesselId && targetBerth.vesselId !== vesselId) {
    return { ok: false, errorAr: 'هذا الرصيف مشغول حالياً بسفينة أخرى.' };
  }

  const targetVessel = vessels.find((v) => v.id === vesselId);
  if (!targetVessel) {
    return { ok: false, errorAr: 'السفينة المختارة غير موجودة.' };
  }
  if (targetVessel.draftMeters > targetBerth.maxDraftMeters) {
    return {
      ok: false,
      errorAr: `غاطس السفينة (${targetVessel.draftMeters} م) يتجاوز الحد المسموح للرصيف (${targetBerth.maxDraftMeters} م).`,
    };
  }

  const updatedBerths = berths.map((b) => {
    // Free any previous berth occupied by this vessel
    if (b.vesselId === vesselId && b.id !== berthId) {
      return { ...b, vesselId: null, status: 'available' as const };
    }
    if (b.id === berthId) {
      return {
        ...b,
        vesselId,
        assignedCranes: assignedCranes.length > 0 ? assignedCranes : b.assignedCranes,
        status: 'occupied' as const,
      };
    }
    return b;
  });

  const updatedVessels = vessels.map((v) =>
    v.id === vesselId
      ? {
          ...v,
          status: 'berthed' as const,
          terminalId: targetBerth.terminalId,
          berthLabelAr: targetBerth.berthNameAr,
          speedKnots: 0,
          distanceRemainingNm: 0,
          currentLocationAr: `راسية على ${targetBerth.berthNameAr} — بدء عمليات التفريغ`,
          operationProgressPct: v.operationProgressPct ?? 10,
        }
      : v
  );

  return {
    ok: true,
    berths: updatedBerths,
    vessels: updatedVessels,
    berthNameAr: targetBerth.berthNameAr,
    vesselName: targetVessel.name,
  };
}

/**
 * Appends an immutable audit entry with monotonically increasing sequence number.
 */
export function appendImmutableAuditLog(
  logs: AuditLogEntry[],
  entry: Omit<AuditLogEntry, 'id' | 'sequenceNo'>
): AuditLogEntry[] {
  const maxSeq = logs.reduce((acc, item) => Math.max(acc, item.sequenceNo), 1000);
  const nextSeq = maxSeq + 1;
  const frozenEntry: AuditLogEntry = Object.freeze({
    ...entry,
    id: `aud-${nextSeq}`,
    sequenceNo: nextSeq,
  });
  return [frozenEntry, ...logs];
}
