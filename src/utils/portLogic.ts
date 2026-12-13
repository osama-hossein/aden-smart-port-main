import {
  ContainerRecord,
  ContainerStage,
  PublicContainerView,
  TariffBreakdown,
  TariffInput,
  TariffLineItem,
  TerminalId,
  Vessel,
  VesselStatus,
} from '../types/port';

const STAGE_ORDER: ContainerStage[] = [
  'shipped',
  'transit',
  'discharged',
  'customs_inspection',
  'fees_cleared',
  'gate_out',
];

const STAGE_STATUS_LABELS: Record<ContainerStage, string> = {
  shipped: 'مشحونة في ميناء المنشأ',
  transit: 'في البحر باتجاه ميناء عدن',
  discharged: 'مفرغة في ساحة المحطة',
  customs_inspection: 'قيد المعاينة الجمركية والفحص بالأشعة',
  fees_cleared: 'تم تسديد الرسوم — جاهزة للاستلام',
  gate_out: 'خرجت من بوابة الميناء',
};

/**
 * Enforces the Public Portal security policy:
 * Strips importer name, detailed cargo manifest, HS code, customs declaration,
 * customs value, and shipping agent details for unauthenticated visitors.
 */
export function sanitizeContainerForPublic(
  container: ContainerRecord
): PublicContainerView {
  return {
    containerNo: container.containerNo,
    billOfLading: container.billOfLading,
    vesselId: container.vesselId,
    vesselName: container.vesselName,
    vesselImo: container.vesselImo,
    shippingLine: container.shippingLine,
    terminalId: container.terminalId,
    terminalNameAr: container.terminalNameAr,
    originPortAr: container.originPortAr,
    specType: container.specType,
    size: container.size,
    cargoType: container.cargoType,
    temperatureC: container.temperatureC,
    grossWeightKg: container.grossWeightKg,
    etaIso: container.etaIso,
    currentStage: container.currentStage,
    statusLabelAr: container.statusLabelAr,
    storageDays: container.storageDays,
    customsStatus: container.customsStatus,
    xrayFlagged: container.xrayFlagged,
    physicalInspectionRequired: Boolean(container.physicalInspectionRequired),
    timeline: container.timeline,
    isRedactedForPublic: true,
  };
}

/**
 * Search containers by ISO 6346 container number or Bill of Lading number.
 */
export function searchContainers<
  T extends { containerNo: string; billOfLading: string },
>(containers: T[], rawQuery: string): T[] {
  const normalized = rawQuery.trim().toUpperCase().replace(/\s+/g, '');
  if (!normalized) return [];

  return containers.filter((item) => {
    const iso = item.containerNo.toUpperCase().replace(/\s+/g, '');
    const bl = item.billOfLading.toUpperCase().replace(/\s+/g, '');
    return iso.includes(normalized) || bl.includes(normalized);
  });
}

/**
 * Filter live vessel schedule by operational status tab, terminal, and text query.
 */
export function filterVessels(
  vessels: Vessel[],
  status: VesselStatus | 'all',
  terminalId: TerminalId | 'all',
  searchQuery: string
): Vessel[] {
  const q = searchQuery.trim().toLowerCase();

  return vessels.filter((v) => {
    if (status !== 'all' && v.status !== status) return false;
    if (terminalId !== 'all' && v.terminalId !== terminalId) return false;
    if (!q) return true;

    return (
      v.name.toLowerCase().includes(q) ||
      v.imo.toLowerCase().includes(q) ||
      v.shippingLine.toLowerCase().includes(q) ||
      v.originPortAr.toLowerCase().includes(q) ||
      v.berthLabelAr.toLowerCase().includes(q)
    );
  });
}

/**
 * Formats live countdown to ETA for incoming/anchorage vessels.
 */
export function formatEtaCountdown(
  etaIso: string,
  nowMs: number
): {
  label: string;
  isPast: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
} {
  const diffMs = new Date(etaIso).getTime() - nowMs;
  if (Number.isNaN(diffMs) || diffMs <= 0) {
    return {
      label: 'وصلت الميناء',
      isPast: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  const label =
    days > 0
      ? `${days}ي ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
      : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

  return { label, isPast: false, days, hours, minutes, seconds };
}

/**
 * Port of Aden official-style Tariff & Demurrage Calculator.
 * - Free Storage: 7 days for Dry containers, 4 days for Reefer containers.
 * - THC (Terminal Handling Charge): 20ft Dry $165 | 40ft Dry $245 | 20ft Reefer $215 | 40ft Reefer $310
 * - Port Security & Wharfage: 20ft $45 | 40ft $70
 * - Reefer Electricity & Monitoring: $42/day (20ft) | $58/day (40ft) for all storage days (min 1 day if reefer)
 * - Progressive Demurrage Tiers (after free days):
 *   - Tier 1 (billable days 1–7): 20ft $18/day | 40ft $34/day (Reefer 1.5x)
 *   - Tier 2 (billable days 8–14): 20ft $32/day | 40ft $58/day (Reefer 1.5x)
 *   - Tier 3 (billable days 15+): 20ft $48/day | 40ft $88/day (Reefer 1.5x)
 * - Optional Customs X-Ray Scanner Fee: 20ft $55 | 40ft $85
 */
export function calculatePortTariff(input: TariffInput): TariffBreakdown {
  const days = Math.max(0, Math.min(365, Math.floor(input.storageDays || 0)));
  const rate = Math.max(1, input.exchangeRateYer || 1650);
  const is40 = input.size === '40ft';
  const isReefer = input.cargoType === 'reefer';

  const freeDaysAllowed = isReefer ? 4 : 7;
  const billableStorageDays = Math.max(0, days - freeDaysAllowed);

  const tier1Days = Math.min(billableStorageDays, 7);
  const tier2Days = Math.min(Math.max(0, billableStorageDays - 7), 7);
  const tier3Days = Math.max(0, billableStorageDays - 14);

  const reeferMultiplier = isReefer ? 1.5 : 1;
  const t1Rate = (is40 ? 34 : 18) * reeferMultiplier;
  const t2Rate = (is40 ? 58 : 32) * reeferMultiplier;
  const t3Rate = (is40 ? 88 : 48) * reeferMultiplier;

  const demurrageUsd = Number(
    (tier1Days * t1Rate + tier2Days * t2Rate + tier3Days * t3Rate).toFixed(2)
  );

  const thcUsd = is40 ? (isReefer ? 310 : 245) : isReefer ? 215 : 165;
  const portSecurityUsd = is40 ? 70 : 45;
  const reeferDaysBilled = isReefer ? Math.max(1, days) : 0;
  const reeferDailyRate = is40 ? 58 : 42;
  const reeferPowerUsd = isReefer ? reeferDaysBilled * reeferDailyRate : 0;
  const xrayUsd = input.includeXrayInspection ? (is40 ? 85 : 55) : 0;

  const totalUsd = Number(
    (thcUsd + portSecurityUsd + reeferPowerUsd + demurrageUsd + xrayUsd).toFixed(2)
  );
  const totalYer = Math.round(totalUsd * rate);

  const items: TariffLineItem[] = [
    {
      id: 'thc',
      labelAr: 'رسوم المناولة على الرصيف (THC)',
      detailAr: `حاوية ${is40 ? '40 قدماً' : '20 قدماً'} — ${isReefer ? 'مبردة' : 'جافة'}`,
      amountUsd: thcUsd,
      amountYer: Math.round(thcUsd * rate),
    },
    {
      id: 'security',
      labelAr: 'رسوم الرصيف والأمن البحري (ISPS)',
      detailAr: 'خدمات الساحة والأمن والتوثيق المينائي',
      amountUsd: portSecurityUsd,
      amountYer: Math.round(portSecurityUsd * rate),
    },
  ];

  if (isReefer) {
    items.push({
      id: 'reefer_power',
      labelAr: 'تغذية الكهرباء ومراقبة التبريد',
      detailAr: `${reeferDaysBilled} يوم × $${reeferDailyRate}/يوم`,
      amountUsd: reeferPowerUsd,
      amountYer: Math.round(reeferPowerUsd * rate),
    });
  }

  items.push({
    id: 'demurrage',
    labelAr: 'أرضيات التخزين والتأخير (Demurrage)',
    detailAr:
      billableStorageDays === 0
        ? `ضمن فترة السماح المجانية (${freeDaysAllowed} أيام)`
        : `${billableStorageDays} يوم خاضع للرسوم بعد ${freeDaysAllowed} أيام سماح`,
    amountUsd: demurrageUsd,
    amountYer: Math.round(demurrageUsd * rate),
  });

  if (input.includeXrayInspection) {
    items.push({
      id: 'xray',
      labelAr: 'رسوم الفحص الجمركي بالأشعة (X-Ray)',
      detailAr: 'بوابة الفحص الإشعاعي لميناء عدن',
      amountUsd: xrayUsd,
      amountYer: Math.round(xrayUsd * rate),
    });
  }

  return {
    freeDaysAllowed,
    billableStorageDays,
    tier1Days,
    tier2Days,
    tier3Days,
    thcUsd,
    portSecurityUsd,
    reeferPowerUsd,
    demurrageUsd,
    xrayUsd,
    totalUsd,
    totalYer,
    exchangeRateYer: rate,
    items,
  };
}

/**
 * Advances a container to the next clearance stage (Authorized Port Operations mode).
 */
export function advanceContainerStage(
  container: ContainerRecord,
  timestampIso: string
): ContainerRecord {
  const currentIdx = STAGE_ORDER.indexOf(container.currentStage);
  if (currentIdx === -1 || currentIdx >= STAGE_ORDER.length - 1) {
    return container;
  }

  const nextStage = STAGE_ORDER[currentIdx + 1];
  const nextIdx = currentIdx + 1;

  const updatedTimeline = container.timeline.map((step, idx) => {
    if (idx < nextIdx) {
      return {
        ...step,
        completed: true,
        isCurrent: false,
        timestampIso: step.timestampIso ?? timestampIso,
      };
    }
    if (idx === nextIdx) {
      return {
        ...step,
        completed: nextStage === 'gate_out',
        isCurrent: true,
        timestampIso,
      };
    }
    return {
      ...step,
      completed: false,
      isCurrent: false,
    };
  });

  return {
    ...container,
    currentStage: nextStage,
    statusLabelAr: STAGE_STATUS_LABELS[nextStage],
    timeline: updatedTimeline,
  };
}
