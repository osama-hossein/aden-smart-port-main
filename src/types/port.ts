export type TerminalId = 'act' | 'maalla' | 'oil_harbor' | 'anchorage';

export type VesselStatus = 'at_sea' | 'berthed' | 'anchorage' | 'departed';

export type ContainerStage =
  | 'shipped'
  | 'transit'
  | 'discharged'
  | 'customs_inspection'
  | 'fees_cleared'
  | 'gate_out';

export type ContainerSize = '20ft' | '40ft';
export type CargoType = 'dry' | 'reefer';
export type ContainerSpecType = "20' Dry" | "40' High Cube" | "40' Reefer";

export type UserRole =
  | 'port_admin'
  | 'customs_officer'
  | 'shipping_agent'
  | 'importer'
  | 'visitor';

export type AccountStatus = 'approved' | 'pending' | 'rejected';

export type SeaRouteCorridor = 'china_india' | 'uae_gulf' | 'red_sea_jeddah';

export type CustomsClearanceStatus =
  | 'pre_arrival'
  | 'under_review'
  | 'xray_flagged'
  | 'physical_inspection'
  | 'cleared'
  | 'gate_out_issued';

export interface UserAccount {
  id: string;
  email: string;
  fullNameAr: string;
  organizationAr: string;
  commercialRegNo?: string;
  role: UserRole;
  status: AccountStatus;
  agencyId?: string;
  importerId?: string;
  createdAtIso: string;
  reviewedByAr?: string;
  reviewedAtIso?: string;
  rejectionReasonAr?: string;
}

export interface AuditLogEntry {
  id: string;
  sequenceNo: number;
  timestampIso: string;
  actorId: string;
  actorNameAr: string;
  actorRole: UserRole | 'public_registration' | 'vts_simulation';
  actionType:
    | 'ACCOUNT_REQUESTED'
    | 'ACCOUNT_APPROVED'
    | 'ACCOUNT_REJECTED'
    | 'BERTH_ALLOCATED'
    | 'TUG_DISPATCHED'
    | 'XRAY_FLAGGED'
    | 'PHYSICAL_INSPECTION_FLAGGED'
    | 'INSPECTOR_NOTE_ADDED'
    | 'CUSTOMS_CLEARED'
    | 'GATE_OUT_ISSUED'
    | 'GATE_SCAN_ACCEPTED'
    | 'GATE_SCAN_REJECTED'
    | 'DEMO_DATA_RESET'
    | 'VESSEL_SUBMITTED'
    | 'MANIFEST_UPLOADED'
    | 'FEES_PAID'
    | 'SIMULATION_UPDATE'
    | 'SIMULATION_STARTED'
    | 'SIMULATION_PAUSED'
    | 'VESSEL_ARRIVED'
    | 'VESSEL_DEPARTED';
  actionLabelAr: string;
  targetId: string;
  detailsAr: string;
}

export interface BerthSlot {
  id: string;
  terminalId: Exclude<TerminalId, 'anchorage'>;
  berthNumber: number;
  berthNameAr: string;
  maxDraftMeters: number;
  lengthMeters: number;
  vesselId: string | null;
  assignedCranes: string[];
  specializationAr: string;
  status: 'occupied' | 'available' | 'maintenance';
}

export interface TugPilotLog {
  id: string;
  timestampIso: string;
  vesselName: string;
  vesselImo: string;
  tugboatNameAr: string;
  pilotNameAr: string;
  operationTypeAr:
    | 'إرشاد دخول ورسو'
    | 'مغادرة وفك رباط'
    | 'تحويل من المخطاف'
    | 'تأمين رصيف بترولي';
  terminalNameAr: string;
  status: 'active' | 'completed' | 'scheduled';
}

export interface TerminalInfo {
  id: TerminalId;
  code: string;
  nameAr: string;
  nameEn: string;
  locationAr: string;
  descriptionAr: string;
  specializationAr: string;
  maxDraftMeters: number;
  quayLengthMeters: number;
  berthsTotal: number;
  berthsOccupied: number;
  equipmentSummaryAr: string;
  coordinates: string;
  imageUrl: string;
}

export interface Vessel {
  id: string;
  name: string;
  imo: string;
  mmsi: string;
  flagAr: string;
  vesselTypeAr: string;
  shippingLine: string;
  originPortAr: string;
  nextPortAr: string;
  terminalId: TerminalId;
  berthLabelAr: string;
  status: VesselStatus;
  currentLocationAr: string;
  speedKnots: number;
  draftMeters: number;
  loaMeters: number;
  teuOrCapacityLabel: string;
  etaIso: string;
  etdIso: string;
  agencyId: string;
  shippingAgentAr: string;
  cargoSummaryAr: string;
  operationProgressPct?: number;
  // Live Sea Tracking GPS coordinates & corridor
  lat: number;
  lon: number;
  distanceRemainingNm: number;
  routeCorridor: SeaRouteCorridor;
  headingDeg: number;
  // Optional live inbound/outbound movement telemetry
  departedAtIso?: string;
  lastMovedAtIso?: string;
  outboundEtaIso?: string;
  distanceFromAdenNm?: number;
  maritimeSectorAr?: string;
}

export interface ContainerTimelineEvent {
  stage: ContainerStage;
  labelAr: string;
  locationAr: string;
  timestampIso: string | null;
  completed: boolean;
  isCurrent: boolean;
  noteAr: string;
}

export interface ContainerRecord {
  containerNo: string;
  billOfLading: string;
  vesselId: string;
  vesselName: string;
  vesselImo: string;
  agencyId: string;
  shippingLine: string;
  terminalId: TerminalId;
  terminalNameAr: string;
  yardBay: string;
  originPortAr: string;
  specType: ContainerSpecType;
  size: ContainerSize;
  cargoType: CargoType;
  temperatureC?: number;
  grossWeightKg: number;
  etaIso: string;
  currentStage: ContainerStage;
  statusLabelAr: string;
  storageDays: number;
  // Customs & Gate-Out fields
  customsStatus: CustomsClearanceStatus;
  xrayFlagged: boolean;
  xrayNoteAr?: string;
  physicalInspectionRequired?: boolean;
  inspectorNoteAr?: string;
  inspectedByAr?: string;
  inspectedAtIso?: string;
  gateOutPermitNo?: string;
  gateOutIssuedAtIso?: string;
  feesPaid?: boolean;
  paymentReceiptNo?: string;
  paidAtIso?: string;
  // Confidential fields — strictly role-isolated
  importerId: string;
  importerNameAr: string;
  shippingAgentAr: string;
  hsCode: string;
  cargoManifestAr: string;
  customsValueUsd: number;
  customsDeclarationNo: string;
  timeline: ContainerTimelineEvent[];
}

export interface PublicContainerView {
  containerNo: string;
  billOfLading: string;
  vesselId: string;
  vesselName: string;
  vesselImo: string;
  shippingLine: string;
  terminalId: TerminalId;
  terminalNameAr: string;
  originPortAr: string;
  specType: ContainerSpecType;
  size: ContainerSize;
  cargoType: CargoType;
  temperatureC?: number;
  grossWeightKg: number;
  etaIso: string;
  currentStage: ContainerStage;
  statusLabelAr: string;
  storageDays: number;
  customsStatus: CustomsClearanceStatus;
  xrayFlagged: boolean;
  physicalInspectionRequired?: boolean;
  timeline: ContainerTimelineEvent[];
  isRedactedForPublic: true;
}

export type CustomsActionType =
  | 'flag_xray'
  | 'flag_physical_inspection'
  | 'save_inspector_note'
  | 'approve_clearance'
  | 'issue_gate_out';

export type GateVerificationVerdict =
  | 'accepted'
  | 'rejected_unpaid'
  | 'rejected_inspection'
  | 'rejected_invalid';

export interface GateVerificationResult {
  scannedCode: string;
  timestampIso: string;
  verdict: GateVerificationVerdict;
  badgeAr: string;
  badgeEn: string;
  reasonAr: string;
  reasonEn: string;
  containerNo?: string;
  permitNo?: string;
  vesselName?: string;
  vesselImo?: string;
  terminalNameAr?: string;
  customsStatus?: CustomsClearanceStatus;
  xrayFlagged?: boolean;
  physicalInspectionRequired?: boolean;
  inspectorNoteAr?: string;
  feesPaid?: boolean;
  paymentReceiptNo?: string;
  importerNameAr?: string;
  customsDeclarationNo?: string;
}

export type RoleProjectedContainer =
  | (ContainerRecord & { isRedactedForPublic: false })
  | PublicContainerView;

export interface TariffInput {
  size: ContainerSize;
  cargoType: CargoType;
  storageDays: number;
  includeXrayInspection: boolean;
  exchangeRateYer: number;
}

export interface TariffLineItem {
  id: string;
  labelAr: string;
  detailAr: string;
  amountUsd: number;
  amountYer: number;
}

export interface TariffBreakdown {
  freeDaysAllowed: number;
  billableStorageDays: number;
  tier1Days: number;
  tier2Days: number;
  tier3Days: number;
  thcUsd: number;
  portSecurityUsd: number;
  reeferPowerUsd: number;
  demurrageUsd: number;
  xrayUsd: number;
  totalUsd: number;
  totalYer: number;
  exchangeRateYer: number;
  items: TariffLineItem[];
}

export interface MarineWeather {
  navigationStatusAr: string;
  navigationDetailAr: string;
  windSpeedKnots: number;
  windDirectionAr: string;
  waveHeightMeters: number;
  visibilityNm: number;
  tideStateAr: string;
  nextHighTideTime: string;
  seaTempC: number;
  barometricHpa: number;
  updatedAtLabel: string;
}

export interface PortAnnouncement {
  id: string;
  circularNo: string;
  categoryAr: string;
  dateAr: string;
  titleAr: string;
  summaryAr: string;
  bodyAr: string;
  issuingDeptAr: string;
  priority: 'high' | 'normal';
}

export interface CustomsDocument {
  id: string;
  code: string;
  titleAr: string;
  titleEn: string;
  mandatory: boolean;
  issuedByAr: string;
  descriptionAr: string;
}

export interface VtsContact {
  id: string;
  unitAr: string;
  channelOrPhone: string;
  secondaryInfo: string;
  availabilityAr: string;
  type: 'vhf' | 'phone' | 'emergency';
}

export interface PortNotification {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  category: 'account' | 'reefer' | 'vessel' | 'customs';
  titleAr: string;
  messageAr: string;
  timestampIso: string;
  targetView?: 'portal' | 'sea_map' | 'berths' | 'dashboard';
  targetContainerNo?: string;
}