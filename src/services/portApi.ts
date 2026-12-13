import {
  AuditLogEntry,
  BerthSlot,
  ContainerRecord,
  ContainerSpecType,
  CustomsActionType,
  CustomsDocument,
  GateVerificationResult,
  MarineWeather,
  PortAnnouncement,
  PortNotification,
  RoleProjectedContainer,
  SeaRouteCorridor,
  TerminalId,
  TerminalInfo,
  TugPilotLog,
  UserAccount,
  UserRole,
  Vessel,
  VtsContact,
} from '../types/port';

export interface PortalSnapshotResponse {
  user: UserAccount | null;
  weather: MarineWeather;
  terminals: TerminalInfo[];
  vessels: Vessel[];
  containers: RoleProjectedContainer[];
  berths: BerthSlot[];
  tugLogs: TugPilotLog[];
  announcements: PortAnnouncement[];
  documents: CustomsDocument[];
  vtsContacts: VtsContact[];
  notifications: PortNotification[];
}

async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.errorAr || 'حدث خطأ أثناء الاتصال بخادم الميناء.');
  }
  return data as T;
}

export function fetchPortalSnapshot(token?: string | null) {
  return apiRequest<PortalSnapshotResponse>('/api/portal', { method: 'GET' }, token);
}

export function demoLogin(role: UserRole) {
  return apiRequest<{ token: string; user: UserAccount }>('/api/auth/demo-login', {
    method: 'POST',
    body: JSON.stringify({ role }),
  });
}

export function loginWithCredentials(email: string, password: string) {
  return apiRequest<{ token: string; user: UserAccount }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function registerCommercialAccount(payload: {
  fullNameAr: string;
  organizationAr: string;
  commercialRegNo: string;
  email: string;
  password: string;
  requestedRole: 'importer' | 'shipping_agent';
}) {
  return apiRequest<{ messageAr: string; account: UserAccount }>(
    '/api/auth/register-request',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export function fetchAdminOverview(token: string) {
  return apiRequest<{
    users: UserAccount[];
    auditLogs: AuditLogEntry[];
    berths: BerthSlot[];
    tugLogs: TugPilotLog[];
  }>('/api/admin/overview', { method: 'GET' }, token);
}

export function reviewUserAccount(
  token: string,
  userId: string,
  decision: 'approved' | 'rejected',
  reasonAr?: string
) {
  return apiRequest<{ users: UserAccount[]; auditLogs: AuditLogEntry[] }>(
    `/api/admin/users/${encodeURIComponent(userId)}/review`,
    {
      method: 'POST',
      body: JSON.stringify({ decision, reasonAr }),
    },
    token
  );
}

export function allocateBerthApi(
  token: string,
  berthId: string,
  vesselId: string,
  assignedCranes: string[]
) {
  return apiRequest<{
    berths: BerthSlot[];
    vessels: Vessel[];
    auditLogs: AuditLogEntry[];
  }>(
    '/api/admin/berths/allocate',
    {
      method: 'POST',
      body: JSON.stringify({ berthId, vesselId, assignedCranes }),
    },
    token
  );
}

export function dispatchTugApi(
  token: string,
  payload: {
    vesselId: string;
    tugboatNameAr: string;
    pilotNameAr: string;
    operationTypeAr: TugPilotLog['operationTypeAr'];
  }
) {
  return apiRequest<{ tugLogs: TugPilotLog[]; auditLogs: AuditLogEntry[] }>(
    '/api/admin/tug-logs',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}

export function fetchCustomsManifests(token: string) {
  return apiRequest<{ containers: ContainerRecord[] }>(
    '/api/customs/manifests',
    { method: 'GET' },
    token
  );
}

export function performCustomsAction(
  token: string,
  containerNo: string,
  action: CustomsActionType,
  noteAr?: string
) {
  return apiRequest<{
    container: ContainerRecord;
    containers: ContainerRecord[];
    auditLogs?: AuditLogEntry[];
  }>(
    `/api/customs/containers/${encodeURIComponent(containerNo)}/action`,
    {
      method: 'POST',
      body: JSON.stringify({ action, noteAr }),
    },
    token
  );
}

export function verifyGateOutPassApi(token: string | null, code: string) {
  return apiRequest<{
    result: GateVerificationResult;
    auditLogs?: AuditLogEntry[];
  }>(
    '/api/gate/verify',
    {
      method: 'POST',
      body: JSON.stringify({ code }),
    },
    token
  );
}

export function resetDemoDataApi(token: string) {
  return apiRequest<{ ok: boolean; messageAr: string }>(
    '/api/demo/reset',
    {
      method: 'POST',
      body: JSON.stringify({ confirm: true }),
    },
    token
  );
}

export function fetchAgentWorkspace(token: string) {
  return apiRequest<{
    agencyId: string;
    organizationAr: string;
    vessels: Vessel[];
    containers: ContainerRecord[];
  }>('/api/agent/workspace', { method: 'GET' }, token);
}

export function submitAgentVessel(
  token: string,
  payload: {
    name: string;
    imo: string;
    shippingLine: string;
    originPortAr: string;
    terminalId: TerminalId;
    routeCorridor: SeaRouteCorridor;
    etaHours: number;
    speedKnots: number;
    draftMeters: number;
    cargoSummaryAr: string;
  }
) {
  return apiRequest<{ vessel: Vessel; vessels: Vessel[] }>(
    '/api/agent/vessels',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}

export function uploadAgentManifest(
  token: string,
  payload: {
    vesselId: string;
    containerNo: string;
    billOfLading: string;
    specType: ContainerSpecType;
    temperatureC?: number;
    grossWeightKg: number;
    hsCode: string;
    importerId: string;
    importerNameAr: string;
    cargoManifestAr: string;
    customsValueUsd: number;
  }
) {
  return apiRequest<{ container: ContainerRecord; containers: ContainerRecord[] }>(
    '/api/agent/manifests',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}

export function fetchImporterContainers(token: string) {
  return apiRequest<{
    importerId: string;
    organizationAr: string;
    containers: ContainerRecord[];
  }>('/api/importer/containers', { method: 'GET' }, token);
}

export function requestMobileOtp(phone: string, role: UserRole) {
  return apiRequest<{
    phoneNormalized: string;
    expiresInSeconds: number;
    previewOtpCode: string;
    messageAr: string;
  }>('/api/auth/otp/request', {
    method: 'POST',
    body: JSON.stringify({ phone, role }),
  });
}

export function verifyMobileOtp(phone: string, code: string) {
  return apiRequest<{ token: string; user: UserAccount }>('/api/auth/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ phone, code }),
  });
}

export function requestPasswordReset(email: string) {
  return apiRequest<{ messageAr: string }>('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export function settleImporterFees(
  token: string,
  containerNo: string,
  paymentChannel: 'kuraimi_mfloos' | 'aden_pay' | 'bank_transfer'
) {
  return apiRequest<{ container: ContainerRecord; containers: ContainerRecord[] }>(
    `/api/importer/containers/${encodeURIComponent(containerNo)}/pay`,
    {
      method: 'POST',
      body: JSON.stringify({ paymentChannel }),
    },
    token
  );
}

export function triggerSimulationTick(
  token: string,
  speedMultiplier: 1 | 2 | 5
) {
  return apiRequest<{
    vessels: Vessel[];
    notifications: PortNotification[];
    auditLogs?: AuditLogEntry[];
    eventsAr: string[];
  }>(
    '/api/simulation/tick',
    {
      method: 'POST',
      body: JSON.stringify({ speedMultiplier }),
    },
    token
  );
}

export function logSimulationControl(
  token: string,
  action: 'start' | 'pause',
  speedMultiplier: 1 | 2 | 5
) {
  return apiRequest<{
    auditLogs: AuditLogEntry[];
    messageAr: string;
  }>(
    '/api/simulation/control',
    {
      method: 'POST',
      body: JSON.stringify({ action, speedMultiplier }),
    },
    token
  );
}

export function dispatchOutboundVesselApi(token: string, vesselId: string) {
  return apiRequest<{
    vessels: Vessel[];
    berths: BerthSlot[];
    auditLogs: AuditLogEntry[];
    notifications: PortNotification[];
    departedVessel: Vessel;
    eventAr: string;
  }>(
    '/api/simulation/depart-vessel',
    {
      method: 'POST',
      body: JSON.stringify({ vesselId }),
    },
    token
  );
}

export async function downloadAuthorizedCsv(
  token: string,
  endpoint:
    | '/api/export/vessels.csv'
    | '/api/export/manifests.csv'
    | '/api/export/audit-log.csv',
  filename: string
): Promise<void> {
  const res = await fetch(endpoint, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.errorAr || 'غير مصرح بتصدير هذا التقرير.');
  }
  const text = await res.text();
  const csvWithBom = text.startsWith('\uFEFF') ? text : `\uFEFF${text}`;
  const blob = new Blob([csvWithBom], { type: 'text/csv;charset=utf-8;' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

