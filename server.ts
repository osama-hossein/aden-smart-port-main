import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  ADEN_MARINE_WEATHER,
  ADEN_TERMINALS,
  buildTimeline,
  CUSTOMS_DOCUMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BERTHS,
  INITIAL_CONTAINERS,
  INITIAL_TUG_LOGS,
  INITIAL_USERS,
  INITIAL_VESSELS,
  PORT_ANNOUNCEMENTS,
  VTS_CONTACTS,
} from './src/data/adenPortData';
import {
  AuditLogEntry,
  BerthSlot,
  ContainerRecord,
  ContainerSpecType,
  CustomsActionType,
  SeaRouteCorridor,
  TerminalId,
  TugPilotLog,
  UserAccount,
  UserRole,
  Vessel,
} from './src/types/port';
import {
  allocateBerthPure,
  appendImmutableAuditLog,
  canViewConfidentialManifest,
  getScopedContainersForUser,
  getScopedVesselsForUser,
  projectContainerForUser,
  validateCommercialRegistrationInput,
} from './src/utils/rbacLogic';
import {
  applyCustomsWorkflowAction,
  evaluateGateOutEligibility,
  verifyGateOutPassPure,
} from './src/utils/customsGateLogic';
import {
  buildSafeCsv,
  dispatchOutboundVesselPure,
  generatePortNotifications,
  stepVesselSimulation,
} from './src/utils/simulationLogic';

// Session signing secret: read from env or generate ephemeral cryptographically strong key
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface StoredCredential {
  salt: string;
  hashHex: string;
}

function hashPassword(password: string, salt?: string): StoredCredential {
  const usedSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64);
  return { salt: usedSalt, hashHex: derived.toString('hex') };
}

function verifyPassword(password: string, cred: StoredCredential): boolean {
  const candidate = crypto.scryptSync(password, cred.salt, 64);
  const expected = Buffer.from(cred.hashHex, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

interface SessionPayload {
  userId: string;
  role: UserRole;
  exp: number;
}

function signSessionToken(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(data, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

// Pure factory for clean initial seed state & Demo Data Reset
function createInitialContainersState(): ContainerRecord[] {
  return INITIAL_CONTAINERS.map((c, idx) =>
    c.customsStatus === 'gate_out_issued'
      ? {
          ...c,
          physicalInspectionRequired: false,
          inspectorNoteAr:
            c.inspectorNoteAr ??
            'تمت المطابقة الجمركية وسداد الرسوم وإصدار تصريح الخروج الإلكتروني',
          feesPaid: true,
          paymentReceiptNo: `PAY-ADN-2026-${7100 + idx}`,
          paidAtIso: c.gateOutIssuedAtIso ?? new Date().toISOString(),
          timeline: c.timeline.map((step) => ({ ...step })),
        }
      : {
          ...c,
          physicalInspectionRequired: false,
          inspectorNoteAr: c.xrayNoteAr ?? c.inspectorNoteAr,
          feesPaid: false,
          timeline: c.timeline.map((step) => ({ ...step })),
        }
  );
}

// In-memory authoritative server state (seeded with realistic Aden Port dataset)
let vesselsState: Vessel[] = INITIAL_VESSELS.map((v) => ({ ...v }));
let containersState: ContainerRecord[] = createInitialContainersState();
let berthsState: BerthSlot[] = INITIAL_BERTHS.map((b) => ({
  ...b,
  assignedCranes: [...b.assignedCranes],
}));
let tugLogsState: TugPilotLog[] = INITIAL_TUG_LOGS.map((l) => ({ ...l }));
let usersState: UserAccount[] = INITIAL_USERS.map((u) => ({ ...u }));
let auditLogsState: AuditLogEntry[] = INITIAL_AUDIT_LOGS.map((a) => ({ ...a }));

// Server-side SMS OTP challenge store (5-minute TTL, max 5 attempts, one-time burn)
interface OtpChallenge {
  phoneNormalized: string;
  code: string;
  role: UserRole;
  expiresAtMs: number;
  attempts: number;
}
const otpStore = new Map<string, OtpChallenge>();

// Per-user scrypt password store (only populated from env if configured or user registration)
const passwordStore = new Map<string, StoredCredential>();
if (process.env.DEMO_PORT_PASSWORD && process.env.DEMO_PORT_PASSWORD.length >= 6) {
  for (const demoUser of INITIAL_USERS) {
    if (demoUser.status === 'approved') {
      passwordStore.set(demoUser.id, hashPassword(process.env.DEMO_PORT_PASSWORD));
    }
  }
}

interface AuthenticatedRequest extends Request {
  currentUser?: UserAccount | null;
}

function extractUserMiddleware(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.currentUser = null;
    return next();
  }
  const token = authHeader.slice(7).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    req.currentUser = null;
    return next();
  }
  const found = usersState.find(
    (u) => u.id === payload.userId && u.status === 'approved'
  );
  req.currentUser = found ?? null;
  return next();
}

function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.currentUser) {
      return res.status(401).json({
        errorAr: 'يجب تسجيل الدخول للوصول إلى هذه الخدمة.',
      });
    }
    if (!allowedRoles.includes(req.currentUser.role)) {
      return res.status(403).json({
        errorAr: 'ليس لديك الصلاحية الكافية لتنفيذ هذا الإجراء أو عرض هذه البيانات.',
      });
    }
    return next();
  };
}

function recordAudit(entry: Omit<AuditLogEntry, 'id' | 'sequenceNo'>) {
  auditLogsState = appendImmutableAuditLog(auditLogsState, entry);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', extractUserMiddleware);

  // 1. Public & Role-Aware Portal Snapshot (Strict server-side redaction)
  app.get('/api/portal', (req: AuthenticatedRequest, res: Response) => {
    const user = req.currentUser ?? null;
    const projectedContainers = containersState.map((c) =>
      projectContainerForUser(user, c)
    );

    const terminalsWithLiveCounts = ADEN_TERMINALS.map((term) => {
      if (term.id === 'anchorage') {
        return {
          ...term,
          berthsOccupied: vesselsState.filter((v) => v.status === 'anchorage').length,
        };
      }
      const termBerths = berthsState.filter((b) => b.terminalId === term.id);
      return {
        ...term,
        berthsTotal: termBerths.length,
        berthsOccupied: termBerths.filter((b) => b.status === 'occupied').length,
      };
    });

    const notifications = generatePortNotifications(
      vesselsState,
      containersState,
      usersState,
      user
    );

    res.json({
      user,
      weather: ADEN_MARINE_WEATHER,
      terminals: terminalsWithLiveCounts,
      vessels: vesselsState,
      containers: projectedContainers,
      berths: berthsState,
      tugLogs: tugLogsState,
      announcements: PORT_ANNOUNCEMENTS,
      documents: CUSTOMS_DOCUMENTS,
      vtsContacts: VTS_CONTACTS,
      notifications,
    });
  });

  // 2. Quick Demo Login (for testing & presentation — zero client passwords)
  app.post('/api/auth/demo-login', (req: Request, res: Response) => {
    const role = String(req.body?.role ?? '') as UserRole;
    const validRoles: UserRole[] = [
      'port_admin',
      'customs_officer',
      'shipping_agent',
      'importer',
    ];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ errorAr: 'نوع الدور التجريبي غير صالح.' });
    }

    const demoUser = usersState.find(
      (u) => u.role === role && u.status === 'approved'
    );
    if (!demoUser) {
      return res.status(404).json({ errorAr: 'الحساب التجريبي غير متوفر.' });
    }

    const token = signSessionToken({
      userId: demoUser.id,
      role: demoUser.role,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    });

    return res.json({ token, user: demoUser });
  });

  // 3. Standard Email/Password Login (verifies scrypt hash & account approval status)
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      return res.status(400).json({
        errorAr: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.',
      });
    }

    const user = usersState.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      return res.status(401).json({
        errorAr: 'بيانات الدخول غير صحيحة. يرجى التحقق من البريد الإلكتروني وكلمة المرور.',
      });
    }

    const cred = passwordStore.get(user.id);
    if (!cred) {
      return res.status(401).json({
        errorAr:
          'للدخول إلى حسابات العرض التجريبية، يرجى استخدام أزرار الدخول السريع أعلاه (أو تسجيل حساب تجاري جديد).',
      });
    }

    if (!verifyPassword(password, cred)) {
      return res.status(401).json({
        errorAr: 'بيانات الدخول غير صحيحة. يرجى التحقق من كلمة المرور.',
      });
    }

    if (user.status === 'pending') {
      return res.status(403).json({
        errorAr:
          'حسابك التجاري لا يزال قيد المراجعة الإدارية (Pending) من قبل مدير ميناء عدن. سيتم تفعيله فور الاعتماد.',
      });
    }

    if (user.status === 'rejected') {
      return res.status(403).json({
        errorAr: user.rejectionReasonAr
          ? `تم رفض طلب الحساب: ${user.rejectionReasonAr}`
          : 'تم رفض طلب الحساب من قبل إدارة الميناء.',
      });
    }

    const token = signSessionToken({
      userId: user.id,
      role: user.role,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    });

    return res.json({ token, user });
  });

  // 4. Anti-Fraud Commercial Account Registration (always status: 'pending', blocks privileged roles)
  app.post('/api/auth/register-request', (req: Request, res: Response) => {
    const validation = validateCommercialRegistrationInput({
      fullNameAr: String(req.body?.fullNameAr ?? ''),
      organizationAr: String(req.body?.organizationAr ?? ''),
      commercialRegNo: String(req.body?.commercialRegNo ?? ''),
      email: String(req.body?.email ?? ''),
      password: String(req.body?.password ?? ''),
      requestedRole: String(req.body?.requestedRole ?? ''),
    });

    if (!validation.ok) {
      return res.status(400).json({ errorAr: validation.errorAr });
    }

    const email = String(req.body.email).trim().toLowerCase();
    if (usersState.some((u) => u.email.toLowerCase() === email)) {
      return res.status(409).json({
        errorAr: 'هذا البريد الإلكتروني مسجل مسبقاً في النظام.',
      });
    }

    const newId = `usr-reg-${Date.now()}`;
    const regNo = String(req.body.commercialRegNo).trim().toUpperCase();
    const newAccount: UserAccount = {
      id: newId,
      email,
      fullNameAr: String(req.body.fullNameAr).trim(),
      organizationAr: String(req.body.organizationAr).trim(),
      commercialRegNo: regNo,
      role: validation.sanitizedRole,
      status: 'pending',
      importerId:
        validation.sanitizedRole === 'importer' ? `IMP-${regNo.slice(-5)}` : undefined,
      agencyId:
        validation.sanitizedRole === 'shipping_agent'
          ? `AG-${regNo.slice(-5)}`
          : undefined,
      createdAtIso: new Date().toISOString(),
    };

    passwordStore.set(newId, hashPassword(String(req.body.password)));
    usersState = [newAccount, ...usersState];

    recordAudit({
      timestampIso: new Date().toISOString(),
      actorId: newId,
      actorNameAr: newAccount.fullNameAr,
      actorRole: 'public_registration',
      actionType: 'ACCOUNT_REQUESTED',
      actionLabelAr: 'طلب فتح حساب تجاري جديد',
      targetId: newId,
      detailsAr: `تقديم طلب حساب (${
        newAccount.role === 'importer' ? 'تاجر / مستورد' : 'وكيل ملاحي'
      }) باسم ${newAccount.organizationAr} (${regNo}) — الحالة: قيد المراجعة`,
    });

    return res.status(201).json({
      messageAr:
        'تم استلام طلب فتح الحساب التجاري بنجاح ووضعه تحت المراجعة الإدارية (Pending) لمنع انتحال الصلاحيات. يمكنك الدخول فور اعتماد مدير الميناء.',
      account: newAccount,
    });
  });

  // 4b. Mobile Phone SMS OTP Request (generates server-side 6-digit code with 5-min TTL)
  app.post('/api/auth/otp/request', (req: Request, res: Response) => {
    const rawPhone = String(req.body?.phone ?? '').replace(/[\s\-()]/g, '');
    const normalized = rawPhone.startsWith('+967')
      ? rawPhone
      : rawPhone.startsWith('967')
        ? `+${rawPhone}`
        : rawPhone.startsWith('7')
          ? `+967${rawPhone}`
          : rawPhone;

    if (!/^\+9677[01378]\d{7}$/.test(normalized)) {
      return res.status(400).json({
        errorAr:
          'يرجى إدخال رقم جوال يمني صحيح يبدأ بـ 77 أو 78 أو 73 أو 71 أو 70 (مثال: +967 771234567).',
      });
    }

    const requestedRole = String(req.body?.role ?? 'importer') as UserRole;
    const allowedDemoOtpRoles: UserRole[] = [
      'importer',
      'shipping_agent',
      'customs_officer',
      'port_admin',
    ];
    const resolvedRole = allowedDemoOtpRoles.includes(requestedRole)
      ? requestedRole
      : 'importer';

    const code = String(crypto.randomInt(100000, 999999));
    otpStore.set(normalized, {
      phoneNormalized: normalized,
      code,
      role: resolvedRole,
      expiresAtMs: Date.now() + 5 * 60 * 1000,
      attempts: 0,
    });

    return res.json({
      phoneNormalized: normalized,
      expiresInSeconds: 300,
      previewOtpCode: code,
      messageAr: `تم إرسال رمز التحقق SMS (6 أرقام) إلى الرقم ${normalized}.`,
    });
  });

  // 4c. Mobile Phone SMS OTP Verify (timing-safe comparison, max 5 attempts, one-time use)
  app.post('/api/auth/otp/verify', (req: Request, res: Response) => {
    const rawPhone = String(req.body?.phone ?? '').replace(/[\s\-()]/g, '');
    const normalized = rawPhone.startsWith('+967')
      ? rawPhone
      : rawPhone.startsWith('967')
        ? `+${rawPhone}`
        : rawPhone.startsWith('7')
          ? `+967${rawPhone}`
          : rawPhone;
    const code = String(req.body?.code ?? '').trim();

    if (!/^\d{6}$/.test(code)) {
      return res.status(400).json({
        errorAr: 'يرجى إدخال رمز التحقق المكون من 6 أرقام.',
      });
    }

    const challenge = otpStore.get(normalized);
    if (!challenge || challenge.expiresAtMs < Date.now()) {
      otpStore.delete(normalized);
      return res.status(401).json({
        errorAr: 'انتهت صلاحية رمز التحقق أو لم يتم طلبه. يرجى إعادة إرسال الرمز.',
      });
    }

    if (challenge.attempts >= 5) {
      otpStore.delete(normalized);
      return res.status(429).json({
        errorAr: 'تم تجاوز الحد الأقصى لمحاولات التحقق. يرجى طلب رمز جديد.',
      });
    }

    challenge.attempts += 1;
    const a = Buffer.from(code);
    const b = Buffer.from(challenge.code);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(401).json({
        errorAr: 'رمز التحقق SMS غير صحيح. يرجى المحاولة مرة أخرى.',
      });
    }

    // One-time burn on success
    otpStore.delete(normalized);

    const matchedUser = usersState.find(
      (u) => u.role === challenge.role && u.status === 'approved'
    );
    if (!matchedUser) {
      return res.status(404).json({ errorAr: 'لا يوجد حساب معتمد مرتبط بهذا الرقم.' });
    }

    const token = signSessionToken({
      userId: matchedUser.id,
      role: matchedUser.role,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    });

    return res.json({ token, user: matchedUser });
  });

  // 4d. Forgot Password Request (neutral response prevents account enumeration)
  app.post('/api/auth/forgot-password', (req: Request, res: Response) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        errorAr: 'يرجى إدخال بريد إلكتروني صحيح لاستعادة كلمة المرور.',
      });
    }

    return res.json({
      messageAr:
        'إذا كان البريد الإلكتروني مسجلاً ومعتمداً في نظام ميناء عدن، فقد تم إرسال رابط إعادة تعيين كلمة المرور ورمز الأمان إليه خلال لحظات.',
    });
  });

  // 5. Port Admin Endpoints
  app.get(
    '/api/admin/overview',
    requireRole('port_admin'),
    (_req: AuthenticatedRequest, res: Response) => {
      res.json({
        users: usersState,
        auditLogs: auditLogsState,
        berths: berthsState,
        tugLogs: tugLogsState,
      });
    }
  );

  app.post(
    '/api/admin/users/:id/review',
    requireRole('port_admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const targetId = String(req.params.id);
      const decision = String(req.body?.decision ?? '');
      const reason = String(req.body?.reasonAr ?? '').trim();

      if (decision !== 'approved' && decision !== 'rejected') {
        return res.status(400).json({ errorAr: 'قرار المراجعة غير صالح.' });
      }

      const target = usersState.find((u) => u.id === targetId);
      if (!target) {
        return res.status(404).json({ errorAr: 'الحساب المطلوب غير موجود.' });
      }
      if (target.role === 'port_admin') {
        return res
          .status(403)
          .json({ errorAr: 'لا يمكن تعديل حالة حساب مدير الميناء الأساسي.' });
      }

      const nowIso = new Date().toISOString();
      const reviewer = req.currentUser!;
      usersState = usersState.map((u) =>
        u.id === targetId
          ? {
              ...u,
              status: decision,
              reviewedByAr: reviewer.fullNameAr,
              reviewedAtIso: nowIso,
              rejectionReasonAr: decision === 'rejected' ? reason || 'عدم استيفاء السجل التجاري' : undefined,
            }
          : u
      );

      recordAudit({
        timestampIso: nowIso,
        actorId: reviewer.id,
        actorNameAr: reviewer.fullNameAr,
        actorRole: reviewer.role,
        actionType: decision === 'approved' ? 'ACCOUNT_APPROVED' : 'ACCOUNT_REJECTED',
        actionLabelAr:
          decision === 'approved' ? 'اعتماد حساب تجاري' : 'رفض طلب حساب تجاري',
        targetId: target.id,
        detailsAr:
          decision === 'approved'
            ? `اعتماد حساب ${target.organizationAr} (${target.email}) بصلاحية ${
                target.role === 'importer' ? 'تاجر / مستورد' : 'وكيل ملاحي'
              }`
            : `رفض طلب ${target.organizationAr} (${target.email}) — السبب: ${
                reason || 'عدم استيفاء السجل التجاري'
              }`,
      });

      return res.json({ users: usersState, auditLogs: auditLogsState });
    }
  );

  app.post(
    '/api/admin/berths/allocate',
    requireRole('port_admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const berthId = String(req.body?.berthId ?? '');
      const vesselId = String(req.body?.vesselId ?? '');
      const assignedCranes = Array.isArray(req.body?.assignedCranes)
        ? req.body.assignedCranes.map(String)
        : [];

      const result = allocateBerthPure(
        berthsState,
        vesselsState,
        berthId,
        vesselId,
        assignedCranes
      );

      if (!result.ok) {
        return res.status(400).json({ errorAr: result.errorAr });
      }

      berthsState = result.berths;
      vesselsState = result.vessels;

      const actor = req.currentUser!;
      recordAudit({
        timestampIso: new Date().toISOString(),
        actorId: actor.id,
        actorNameAr: actor.fullNameAr,
        actorRole: actor.role,
        actionType: 'BERTH_ALLOCATED',
        actionLabelAr: 'تخصيص رصيف ومعدات مناولة',
        targetId: berthId.toUpperCase(),
        detailsAr: `تخصيص ${result.berthNameAr} للسفينة ${result.vesselName} مع المعدات (${
          assignedCranes.join('، ') || 'القياسية'
        })`,
      });

      return res.json({
        berths: berthsState,
        vessels: vesselsState,
        auditLogs: auditLogsState,
      });
    }
  );

  app.post(
    '/api/admin/tug-logs',
    requireRole('port_admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const vesselId = String(req.body?.vesselId ?? '');
      const tugboatNameAr = String(req.body?.tugboatNameAr ?? '').trim();
      const pilotNameAr = String(req.body?.pilotNameAr ?? '').trim();
      const operationTypeAr = String(req.body?.operationTypeAr ?? '') as TugPilotLog['operationTypeAr'];

      const vessel = vesselsState.find((v) => v.id === vesselId);
      if (!vessel || !tugboatNameAr || !pilotNameAr) {
        return res.status(400).json({
          errorAr: 'يرجى اختيار السفينة والقاطرة البحرية والمرشد المعتمد.',
        });
      }

      const newLog: TugPilotLog = {
        id: `tug-${Date.now()}`,
        timestampIso: new Date().toISOString(),
        vesselName: vessel.name,
        vesselImo: vessel.imo,
        tugboatNameAr,
        pilotNameAr,
        operationTypeAr: operationTypeAr || 'إرشاد دخول ورسو',
        terminalNameAr: vessel.berthLabelAr,
        status: 'active',
      };

      tugLogsState = [newLog, ...tugLogsState];

      const actor = req.currentUser!;
      recordAudit({
        timestampIso: newLog.timestampIso,
        actorId: actor.id,
        actorNameAr: actor.fullNameAr,
        actorRole: actor.role,
        actionType: 'TUG_DISPATCHED',
        actionLabelAr: 'إصدار أمر قطر وإرشاد بحري',
        targetId: vessel.imo,
        detailsAr: `توجيه ${tugboatNameAr} والمرشد ${pilotNameAr} لمهمة "${newLog.operationTypeAr}" للسفينة ${vessel.name}`,
      });

      return res.status(201).json({
        tugLogs: tugLogsState,
        auditLogs: auditLogsState,
      });
    }
  );

  // 6. Customs Officer Endpoints
  app.get(
    '/api/customs/manifests',
    requireRole('customs_officer', 'port_admin'),
    (_req: AuthenticatedRequest, res: Response) => {
      res.json({ containers: containersState });
    }
  );

  app.post(
    '/api/customs/containers/:containerNo/action',
    requireRole('customs_officer', 'port_admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const containerNo = String(req.params.containerNo).trim().toUpperCase();
      const action = String(req.body?.action ?? '') as CustomsActionType;
      const noteAr = String(req.body?.noteAr ?? '').trim();

      const idx = containersState.findIndex(
        (c) => c.containerNo.toUpperCase() === containerNo
      );
      if (idx === -1) {
        return res.status(404).json({ errorAr: 'الحاوية غير موجودة في السجلات.' });
      }

      const current = containersState[idx];
      const nowIso = new Date().toISOString();
      const actor = req.currentUser!;
      const generatedPermitNo = `GO-ADN-2026-${crypto.randomInt(1000, 9999)}`;

      const result = applyCustomsWorkflowAction(
        current,
        action,
        actor,
        noteAr,
        nowIso,
        generatedPermitNo
      );

      if (!result.ok) {
        return res.status(400).json({ errorAr: result.errorAr });
      }

      containersState = containersState.map((c, i) =>
        i === idx ? result.container : c
      );
      recordAudit(result.auditEntry);

      return res.json({
        container: result.container,
        containers: containersState,
        ...(actor.role === 'port_admin' ? { auditLogs: auditLogsState } : {}),
      });
    }
  );

  // 6b. Interactive Gate-Out Pass / QR Verification Simulator (logs every attempt to Audit Log)
  app.post('/api/gate/verify', (req: AuthenticatedRequest, res: Response) => {
    const code = String(req.body?.code ?? '').trim();
    const nowIso = new Date().toISOString();
    const user = req.currentUser ?? null;

    // Check confidentiality eligibility for the matched container if any
    const prelim = verifyGateOutPassPure(code, containersState, nowIso, true);
    const matchedContainer = prelim.containerNo
      ? containersState.find((c) => c.containerNo === prelim.containerNo)
      : undefined;
    const allowConfidential = matchedContainer
      ? canViewConfidentialManifest(user, matchedContainer)
      : false;

    const result = allowConfidential
      ? prelim
      : verifyGateOutPassPure(code, containersState, nowIso, false);

    recordAudit({
      timestampIso: nowIso,
      actorId: user?.id ?? 'gate-scanner-public',
      actorNameAr: user?.fullNameAr ?? 'ماسح بوابة ميناء عدن الإلكتروني',
      actorRole: user?.role ?? 'public_registration',
      actionType:
        result.verdict === 'accepted'
          ? 'GATE_SCAN_ACCEPTED'
          : 'GATE_SCAN_REJECTED',
      actionLabelAr:
        result.verdict === 'accepted'
          ? 'تحقق بوابة الخروج — مقبول (مسموح بالخروج)'
          : `تحقق بوابة الخروج — ${result.badgeAr}`,
      targetId: result.containerNo ?? (code.slice(0, 32).toUpperCase() || 'EMPTY-SCAN'),
      detailsAr: `فحص الرمز (${code || 'فارغ'}) عند بوابة الخروج: ${result.badgeAr} — ${result.reasonAr}`,
    });

    return res.json({
      result,
      ...(user?.role === 'port_admin' ? { auditLogs: auditLogsState } : {}),
    });
  });

  // 6c. Safe Demo Data Reset (restores vessels, containers, berths, tug logs, accounts, and audit logs to initial seed)
  app.post(
    '/api/demo/reset',
    requireRole('port_admin', 'customs_officer', 'shipping_agent', 'importer'),
    (req: AuthenticatedRequest, res: Response) => {
      vesselsState = INITIAL_VESSELS.map((v) => ({ ...v }));
      containersState = createInitialContainersState();
      berthsState = INITIAL_BERTHS.map((b) => ({
        ...b,
        assignedCranes: [...b.assignedCranes],
      }));
      tugLogsState = INITIAL_TUG_LOGS.map((l) => ({ ...l }));
      usersState = INITIAL_USERS.map((u) => ({ ...u }));
      auditLogsState = INITIAL_AUDIT_LOGS.map((a) => ({ ...a }));
      otpStore.clear();

      return res.json({
        ok: true,
        messageAr:
          'تمت إعادة ضبط بيانات العرض التجريبي بالكامل إلى الحالة المبدئية المعتمدة لميناء عدن.',
        actorRole: req.currentUser?.role,
      });
    }
  );

  // 7. Shipping Agent Endpoints (Strictly isolated to req.currentUser.agencyId)
  app.get(
    '/api/agent/workspace',
    requireRole('shipping_agent'),
    (req: AuthenticatedRequest, res: Response) => {
      const user = req.currentUser!;
      res.json({
        agencyId: user.agencyId,
        organizationAr: user.organizationAr,
        vessels: getScopedVesselsForUser(user, vesselsState),
        containers: getScopedContainersForUser(user, containersState),
      });
    }
  );

  app.post(
    '/api/agent/vessels',
    requireRole('shipping_agent'),
    (req: AuthenticatedRequest, res: Response) => {
      const user = req.currentUser!;
      const name = String(req.body?.name ?? '').trim().toUpperCase();
      const imoRaw = String(req.body?.imo ?? '').trim().toUpperCase();
      const shippingLine = String(req.body?.shippingLine ?? '').trim();
      const originPortAr = String(req.body?.originPortAr ?? '').trim();
      const terminalId = String(req.body?.terminalId ?? 'act') as TerminalId;
      const routeCorridor = String(
        req.body?.routeCorridor ?? 'uae_gulf'
      ) as SeaRouteCorridor;
      const etaHours = Math.max(2, Math.min(240, Number(req.body?.etaHours) || 24));
      const speedKnots = Math.max(6, Math.min(24, Number(req.body?.speedKnots) || 15));
      const draftMeters = Math.max(5, Math.min(16, Number(req.body?.draftMeters) || 12));

      if (!name || !imoRaw || !shippingLine || !originPortAr) {
        return res.status(400).json({
          errorAr: 'يرجى استكمال اسم السفينة، رقم IMO، الخط الملاحي، وميناء القدوم.',
        });
      }

      const imo = imoRaw.startsWith('IMO') ? imoRaw : `IMO ${imoRaw}`;
      const corridorCoords: Record<
        SeaRouteCorridor,
        { lat: number; lon: number; locAr: string; heading: number }
      > = {
        china_india: {
          lat: 12.45,
          lon: 48.6,
          locAr: 'بحر العرب - شرق جزيرة سقطرى باتجاه عدن',
          heading: 274,
        },
        uae_gulf: {
          lat: 13.55,
          lon: 48.8,
          locAr: 'بحر العرب - قبالة الساحل الجنوبي باتجاه خليج عدن',
          heading: 252,
        },
        red_sea_jeddah: {
          lat: 13.15,
          lon: 43.35,
          locAr: 'جنوب البحر الأحمر - مقتربة من مضيق باب المندب',
          heading: 125,
        },
      };
      const coord = corridorCoords[routeCorridor] ?? corridorCoords.uae_gulf;
      const distanceNm = Math.round(etaHours * speedKnots);
      const terminalObj =
        ADEN_TERMINALS.find((t) => t.id === terminalId) ?? ADEN_TERMINALS[0];

      const newVessel: Vessel = {
        id: `v-${Date.now()}`,
        name,
        imo,
        mmsi: String(Math.floor(200000000 + Math.random() * 500000000)),
        flagAr: String(req.body?.flagAr ?? 'بنما').trim() || 'بنما',
        vesselTypeAr: String(req.body?.vesselTypeAr ?? 'سفينة حاويات').trim(),
        shippingLine,
        originPortAr,
        nextPortAr: 'جدة - السعودية',
        terminalId: terminalObj.id,
        berthLabelAr: `${terminalObj.nameAr} — قيد الجدولة`,
        status: 'at_sea',
        currentLocationAr: `${coord.locAr} (${distanceNm} ميل بحري)`,
        speedKnots,
        draftMeters,
        loaMeters: 260,
        teuOrCapacityLabel: String(req.body?.capacityLabel ?? '3,600 TEU'),
        etaIso: new Date(Date.now() + etaHours * 3600 * 1000).toISOString(),
        etdIso: new Date(Date.now() + (etaHours + 32) * 3600 * 1000).toISOString(),
        agencyId: user.agencyId!,
        shippingAgentAr: user.organizationAr,
        cargoSummaryAr: String(req.body?.cargoSummaryAr ?? 'شحنات تجارية وحاويات استيراد'),
        lat: coord.lat,
        lon: coord.lon,
        distanceRemainingNm: distanceNm,
        routeCorridor,
        headingDeg: coord.heading,
      };

      vesselsState = [newVessel, ...vesselsState];

      recordAudit({
        timestampIso: new Date().toISOString(),
        actorId: user.id,
        actorNameAr: user.fullNameAr,
        actorRole: user.role,
        actionType: 'VESSEL_SUBMITTED',
        actionLabelAr: 'تقديم جدول سفينة قادمة جديد',
        targetId: newVessel.imo,
        detailsAr: `تقديم إشعار وصول مسبق للسفينة ${newVessel.name} (${newVessel.imo}) عبر ${user.organizationAr}`,
      });

      return res.status(201).json({
        vessel: newVessel,
        vessels: getScopedVesselsForUser(user, vesselsState),
      });
    }
  );

  app.post(
    '/api/agent/manifests',
    requireRole('shipping_agent'),
    (req: AuthenticatedRequest, res: Response) => {
      const user = req.currentUser!;
      const vesselId = String(req.body?.vesselId ?? '');
      const vessel = vesselsState.find(
        (v) => v.id === vesselId && v.agencyId === user.agencyId
      );
      if (!vessel) {
        return res.status(403).json({
          errorAr: 'لا يمكنك رفع مانيفست إلا للسفن المسجلة ضمن وكالتك الملاحية فقط.',
        });
      }

      const containerNo = String(req.body?.containerNo ?? '')
        .trim()
        .toUpperCase();
      const billOfLading = String(req.body?.billOfLading ?? '')
        .trim()
        .toUpperCase();
      const hsCode = String(req.body?.hsCode ?? '').trim();
      const cargoManifestAr = String(req.body?.cargoManifestAr ?? '').trim();
      const importerNameAr = String(req.body?.importerNameAr ?? '').trim();
      const importerId = String(req.body?.importerId ?? 'IMP-HSA-001').trim();
      const specType = (String(req.body?.specType ?? "40' High Cube") as ContainerSpecType);
      const grossWeightKg = Math.max(1000, Number(req.body?.grossWeightKg) || 22000);
      const customsValueUsd = Math.max(500, Number(req.body?.customsValueUsd) || 65000);
      const temperatureC =
        specType === "40' Reefer" ? Number(req.body?.temperatureC ?? -18) : undefined;

      if (!/^[A-Z]{4}\d{7}$/.test(containerNo)) {
        return res.status(400).json({
          errorAr: 'رقم الحاوية غير مطابق لمعيار ISO 6346 (4 أحرف إنجليزية يليها 7 أرقام مثل MSKU1234567).',
        });
      }
      if (!billOfLading || !hsCode || !cargoManifestAr || !importerNameAr) {
        return res.status(400).json({
          errorAr: 'يرجى استكمال رقم البوليصة، البند الجمركي، اسم المستورد، ووصف البضاعة.',
        });
      }
      if (containersState.some((c) => c.containerNo === containerNo)) {
        return res.status(409).json({
          errorAr: 'رقم الحاوية مسجل مسبقاً في نظام الميناء.',
        });
      }

      const terminalObj =
        ADEN_TERMINALS.find((t) => t.id === vessel.terminalId) ?? ADEN_TERMINALS[0];

      const newContainer: ContainerRecord = {
        containerNo,
        billOfLading,
        vesselId: vessel.id,
        vesselName: vessel.name,
        vesselImo: vessel.imo,
        agencyId: user.agencyId!,
        shippingLine: vessel.shippingLine,
        terminalId: terminalObj.id,
        terminalNameAr: terminalObj.nameAr,
        yardBay: 'مانيفست مسبق — على متن السفينة',
        originPortAr: vessel.originPortAr,
        specType,
        size: specType.startsWith("20'") ? '20ft' : '40ft',
        cargoType: specType === "40' Reefer" ? 'reefer' : 'dry',
        temperatureC,
        grossWeightKg,
        etaIso: vessel.etaIso,
        currentStage: 'transit',
        statusLabelAr: 'في البحر باتجاه ميناء عدن (مانيفست مسبق)',
        storageDays: 0,
        customsStatus: 'pre_arrival',
        xrayFlagged: false,
        importerId,
        importerNameAr,
        shippingAgentAr: user.organizationAr,
        hsCode,
        cargoManifestAr,
        customsValueUsd,
        customsDeclarationNo: `ADN-CUS-2026-${Math.floor(45000 + Math.random() * 4999)}`,
        timeline: buildTimeline(
          'transit',
          vessel.originPortAr,
          terminalObj.nameAr,
          vessel.etaIso
        ),
      };

      containersState = [newContainer, ...containersState];

      recordAudit({
        timestampIso: new Date().toISOString(),
        actorId: user.id,
        actorNameAr: user.fullNameAr,
        actorRole: user.role,
        actionType: 'MANIFEST_UPLOADED',
        actionLabelAr: 'رفع مانيفست حاوية مسبق قبل الوصول',
        targetId: newContainer.containerNo,
        detailsAr: `رفع مانيفست الحاوية ${newContainer.containerNo} (${newContainer.hsCode}) على متن ${vessel.name}`,
      });

      return res.status(201).json({
        container: newContainer,
        containers: getScopedContainersForUser(user, containersState),
      });
    }
  );

  // 8. Importer / Broker Endpoint (Strictly isolated to req.currentUser.importerId)
  app.get(
    '/api/importer/containers',
    requireRole('importer'),
    (req: AuthenticatedRequest, res: Response) => {
      const user = req.currentUser!;
      res.json({
        importerId: user.importerId,
        organizationAr: user.organizationAr,
        containers: getScopedContainersForUser(user, containersState),
      });
    }
  );

  // 8b. Importer E-Payment Settlement (strictly validates ownership)
  app.post(
    '/api/importer/containers/:containerNo/pay',
    requireRole('importer'),
    (req: AuthenticatedRequest, res: Response) => {
      const user = req.currentUser!;
      const containerNo = String(req.params.containerNo).trim().toUpperCase();
      const paymentChannel = String(req.body?.paymentChannel ?? 'kuraimi_mfloos');
      const allowedChannels: Record<string, string> = {
        kuraimi_mfloos: 'بنك الكريمي — إم فلوس',
        aden_pay: 'بوابة عدن باي الإلكترونية',
        bank_transfer: 'تحويل بنكي معتمد (البنك الأهلي اليمني)',
      };

      if (!allowedChannels[paymentChannel]) {
        return res.status(400).json({ errorAr: 'وسيلة السداد الإلكتروني غير صالحة.' });
      }

      const idx = containersState.findIndex(
        (c) => c.containerNo.toUpperCase() === containerNo
      );
      if (idx === -1) {
        return res.status(404).json({ errorAr: 'الحاوية غير موجودة.' });
      }

      const current = containersState[idx];
      if (current.importerId !== user.importerId) {
        return res.status(403).json({
          errorAr: 'لا يمكنك سداد رسوم حاوية لا تتبع حسابك التجاري.',
        });
      }

      if (current.feesPaid) {
        return res.json({
          container: current,
          containers: getScopedContainersForUser(user, containersState),
        });
      }

      const nowIso = new Date().toISOString();
      const receiptNo = `PAY-ADN-2026-${crypto.randomInt(1000, 9999)}`;
      const shouldIssuePermit =
        current.customsStatus === 'cleared' ||
        current.customsStatus === 'gate_out_issued';
      const permitNo =
        current.gateOutPermitNo ??
        (shouldIssuePermit ? `GO-ADN-2026-${crypto.randomInt(1000, 9999)}` : undefined);

      const updated: ContainerRecord = {
        ...current,
        feesPaid: true,
        paymentReceiptNo: receiptNo,
        paidAtIso: nowIso,
        gateOutPermitNo: permitNo,
        gateOutIssuedAtIso:
          current.gateOutIssuedAtIso ?? (permitNo ? nowIso : undefined),
        customsStatus: permitNo ? 'gate_out_issued' : current.customsStatus,
        currentStage: permitNo ? 'gate_out' : current.currentStage,
        statusLabelAr: permitNo
          ? `تم السداد وإصدار تصريح الخروج (${permitNo})`
          : `تم سداد الرسوم المينائية إلكترونياً (${receiptNo})`,
        timeline: permitNo
          ? buildTimeline('gate_out', current.originPortAr, current.terminalNameAr, current.etaIso)
          : current.timeline,
      };

      containersState = containersState.map((c, i) => (i === idx ? updated : c));

      recordAudit({
        timestampIso: nowIso,
        actorId: user.id,
        actorNameAr: user.fullNameAr,
        actorRole: user.role,
        actionType: 'FEES_PAID',
        actionLabelAr: 'سداد رسوم الميناء إلكترونياً',
        targetId: current.containerNo,
        detailsAr: `سداد رسوم الحاوية ${current.containerNo} عبر ${allowedChannels[paymentChannel]} (سند رقم ${receiptNo})${
          permitNo ? ` — تفعيل تصريح الخروج ${permitNo}` : ''
        }`,
      });

      return res.json({
        container: updated,
        containers: getScopedContainersForUser(user, containersState),
      });
    }
  );

  // 9. Port-Admin-Only Live Sea & Port Simulation Endpoints (Inbound + Outbound)
  app.post(
    '/api/simulation/tick',
    requireRole('port_admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const rawSpeed = Number(req.body?.speedMultiplier) || 1;
      const speedMultiplier = [1, 2, 5].includes(rawSpeed) ? rawSpeed : 1;
      const nowMs = Date.now();
      const simResult = stepVesselSimulation(vesselsState, speedMultiplier, nowMs);
      vesselsState = simResult.vessels;

      const actor = req.currentUser!;

      // Log dedicated VESSEL_ARRIVED audit entry for any vessel reaching Anchorage
      for (const arrived of simResult.arrivedVessels) {
        recordAudit({
          timestampIso: new Date(nowMs).toISOString(),
          actorId: actor.id,
          actorNameAr: actor.fullNameAr,
          actorRole: actor.role,
          actionType: 'VESSEL_ARRIVED',
          actionLabelAr: 'وصول سفينة إلى المخطاف (محاكاة)',
          targetId: arrived.imo,
          detailsAr: `وصول السفينة القادمة ${arrived.name} (${arrived.imo}) إلى منطقة المخطاف الخارجي في ميناء عدن — جاهزة لتخصيص الرصيف والإرشاد`,
        });
      }

      for (const eventText of simResult.eventsAr.slice(0, 2)) {
        recordAudit({
          timestampIso: new Date(nowMs).toISOString(),
          actorId: actor.id,
          actorNameAr: `${actor.fullNameAr} (محاكاة VTS)`,
          actorRole: actor.role,
          actionType: 'SIMULATION_UPDATE',
          actionLabelAr: 'تحديث الحركة البحرية الحية (VTS)',
          targetId: 'GULF-OF-ADEN',
          detailsAr: eventText,
        });
      }

      const notifications = generatePortNotifications(
        vesselsState,
        containersState,
        usersState,
        actor
      );

      return res.json({
        vessels: vesselsState,
        notifications,
        auditLogs: auditLogsState,
        eventsAr: simResult.eventsAr,
      });
    }
  );

  app.post(
    '/api/simulation/control',
    requireRole('port_admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const action = String(req.body?.action ?? '');
      const rawSpeed = Number(req.body?.speedMultiplier) || 1;
      const speedMultiplier = [1, 2, 5].includes(rawSpeed) ? rawSpeed : 1;

      if (action !== 'start' && action !== 'pause') {
        return res.status(400).json({ errorAr: 'إجراء التحكم في المحاكاة غير صالح.' });
      }

      const actor = req.currentUser!;
      const nowIso = new Date().toISOString();
      const isStart = action === 'start';
      const messageAr = isStart
        ? `تم تشغيل محاكاة مواقع السفن القادمة والمغادرة بسرعة ${speedMultiplier}x عبر برج عمليات ميناء عدن`
        : `تم إيقاف محاكاة مواقع السفن القادمة والمغادرة مؤقتاً (السرعة المضبوطة ${speedMultiplier}x)`;

      recordAudit({
        timestampIso: nowIso,
        actorId: actor.id,
        actorNameAr: actor.fullNameAr,
        actorRole: actor.role,
        actionType: isStart ? 'SIMULATION_STARTED' : 'SIMULATION_PAUSED',
        actionLabelAr: isStart
          ? 'تشغيل محاكاة حركة السفن'
          : 'إيقاف محاكاة حركة السفن',
        targetId: 'ADEN-VTS-SIM',
        detailsAr: messageAr,
      });

      return res.json({
        auditLogs: auditLogsState,
        messageAr,
      });
    }
  );

  app.post(
    '/api/simulation/depart-vessel',
    requireRole('port_admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const vesselId = String(req.body?.vesselId ?? '').trim();
      const nowMs = Date.now();
      const result = dispatchOutboundVesselPure(
        vesselsState,
        berthsState,
        vesselId,
        nowMs
      );

      if (!result.ok) {
        return res.status(400).json({ errorAr: result.errorAr });
      }

      vesselsState = result.vessels;
      berthsState = result.berths;

      const actor = req.currentUser!;
      const eventAr = `مغادرة السفينة ${result.departedVessel.name} (${result.departedVessel.imo}) من ميناء عدن باتجاه ${result.departedVessel.nextPortAr} — تم تحرير الرصيف`;

      recordAudit({
        timestampIso: new Date(nowMs).toISOString(),
        actorId: actor.id,
        actorNameAr: actor.fullNameAr,
        actorRole: actor.role,
        actionType: 'VESSEL_DEPARTED',
        actionLabelAr: 'إطلاق مغادرة سفينة من الرصيف (محاكاة)',
        targetId: result.departedVessel.imo,
        detailsAr: eventAr,
      });

      const notifications = generatePortNotifications(
        vesselsState,
        containersState,
        usersState,
        actor
      );

      return res.json({
        vessels: vesselsState,
        berths: berthsState,
        auditLogs: auditLogsState,
        notifications,
        departedVessel: result.departedVessel,
        eventAr,
      });
    }
  );

  // 10. Real-Time Role-Scoped Notifications Endpoint
  app.get('/api/notifications', (req: AuthenticatedRequest, res: Response) => {
    const notifications = generatePortNotifications(
      vesselsState,
      containersState,
      usersState,
      req.currentUser ?? null
    );
    res.json({ notifications });
  });

  // 11. Authorized CSV Data Export (Vessels, Containers/Manifests & Audit Log — Arabic-safe UTF-8 BOM \uFEFF + formula-injection protection)
  const VESSEL_STATUS_CSV_AR: Record<string, string> = {
    at_sea: 'قادمة في البحر',
    berthed: 'راسية على الرصيف',
    anchorage: 'في منطقة المخطاف',
    departed: 'غادرت الميناء',
  };

  const CUSTOMS_STATUS_CSV_AR: Record<string, string> = {
    pre_arrival: 'تخليص مسبق (قبل الوصول)',
    under_review: 'قيد المراجعة الجمركية',
    xray_flagged: 'مطلوب فحص بالأشعة (X-Ray)',
    physical_inspection: 'قيد المعاينة الفعلية',
    cleared: 'معتمد ومفسوح جمركياً',
    gate_out_issued: 'صادر تصريح خروج البوابة',
  };

  app.get(
    '/api/export/vessels.csv',
    requireRole('port_admin', 'customs_officer', 'shipping_agent'),
    (req: AuthenticatedRequest, res: Response) => {
      const user = req.currentUser!;
      const scopedVessels =
        user.role === 'shipping_agent'
          ? getScopedVesselsForUser(user, vesselsState)
          : vesselsState;

      const headers = [
        'اسم السفينة',
        'رقم IMO',
        'الخط الملاحي',
        'ميناء القدوم',
        'المحطة / الرصيف',
        'الحالة',
        'الموقع البحري',
        'السرعة (عقدة)',
        'المسافة المتبقية (ميل بحري)',
        'موعد الوصول المتوقع (ETA)',
        'الوكيل الملاحي',
      ];
      const rows = scopedVessels.map((v) => [
        v.name,
        v.imo,
        v.shippingLine,
        v.originPortAr,
        v.berthLabelAr,
        VESSEL_STATUS_CSV_AR[v.status] ?? v.status,
        v.currentLocationAr,
        v.speedKnots,
        v.distanceRemainingNm,
        v.etaIso,
        v.shippingAgentAr,
      ]);

      const csv = buildSafeCsv(headers, rows);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="aden-port-vessels.csv"'
      );
      return res.send(Buffer.from(csv, 'utf8'));
    }
  );

  app.get(
    '/api/export/manifests.csv',
    requireRole('port_admin', 'customs_officer', 'shipping_agent', 'importer'),
    (req: AuthenticatedRequest, res: Response) => {
      const user = req.currentUser!;
      const scopedContainers = getScopedContainersForUser(user, containersState);

      const headers = [
        'رقم الحاوية (ISO)',
        'بوليصة الشحن',
        'السفينة',
        'المحطة',
        'النوع والحجم',
        'درجة الحرارة',
        'الوزن القائم (كجم)',
        'البند الجمركي (HS Code)',
        'المستورد',
        'البيان الجمركي',
        'القيمة الجمركية (USD)',
        'وصف البضاعة',
        'الحالة الجمركية',
        'فحص الأشعة (X-Ray)',
        'المعاينة الفعلية',
        'ملاحظة المفتش',
        'سداد الرسوم',
        'أهلية تصريح الخروج',
        'رقم تصريح الخروج',
      ];
      const rows = scopedContainers.map((c) => {
        const elig = evaluateGateOutEligibility(c);
        return [
          c.containerNo,
          c.billOfLading,
          c.vesselName,
          c.terminalNameAr,
          c.specType,
          c.temperatureC !== undefined ? `${c.temperatureC}°C` : '-',
          c.grossWeightKg,
          c.hsCode,
          c.importerNameAr,
          c.customsDeclarationNo,
          c.customsValueUsd,
          c.cargoManifestAr,
          CUSTOMS_STATUS_CSV_AR[c.customsStatus] ?? c.customsStatus,
          c.xrayFlagged ? 'مطلوب فحص بالأشعة' : 'غير مطلوب',
          c.physicalInspectionRequired ? 'مطلوبة معاينة فعلية' : 'غير مطلوبة',
          c.inspectorNoteAr ?? c.xrayNoteAr ?? '-',
          c.feesPaid ? `مسدد (${c.paymentReceiptNo ?? ''})` : 'غير مسدد',
          elig.eligible
            ? 'مؤهل ومسموح بالخروج'
            : elig.blockingReasonAr ?? 'محجوب',
          c.gateOutPermitNo ?? '-',
        ];
      });

      const csv = buildSafeCsv(headers, rows);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="aden-port-manifests.csv"'
      );
      return res.send(Buffer.from(csv, 'utf8'));
    }
  );

  app.get(
    '/api/export/audit-log.csv',
    requireRole('port_admin'),
    (_req: AuthenticatedRequest, res: Response) => {
      const headers = [
        'رقم القيد',
        'التاريخ والوقت (ISO)',
        'اسم المنفّذ',
        'الدور',
        'رمز الإجراء',
        'نوع الإجراء',
        'الهدف / المرجع',
        'التفاصيل الرقابية',
      ];
      const rows = auditLogsState.map((entry) => [
        entry.sequenceNo,
        entry.timestampIso,
        entry.actorNameAr,
        entry.actorRole,
        entry.actionType,
        entry.actionLabelAr,
        entry.targetId,
        entry.detailsAr,
      ]);

      const csv = buildSafeCsv(headers, rows);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="aden-port-audit-log.csv"'
      );
      return res.send(Buffer.from(csv, 'utf8'));
    }
  );

  // Mount Vite middleware in dev or serve built dist/ in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not built');
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Aden Port Management System running on http://0.0.0.0:${port}`);
  });
}

startServer();
