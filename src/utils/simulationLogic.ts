import {
  BerthSlot,
  ContainerRecord,
  PortNotification,
  UserAccount,
  Vessel,
} from '../types/port';

export const ADEN_PORT_COORDS = { lat: 12.785, lon: 44.98 };

export interface SimulationStepResult {
  vessels: Vessel[];
  eventsAr: string[];
  approachingVessels: Vessel[];
  arrivedVessels: Vessel[];
  outboundVessels: Vessel[];
}

export interface VesselMovementTelemetry {
  direction: 'inbound' | 'outbound' | 'anchorage' | 'berthed';
  voyageStatusAr: string;
  sectorAr: string;
  movementTimestampIso: string;
  movementElapsedAr: string;
  targetCountdownIso: string;
  countdownLabelAr: string;
  distanceLabelAr: string;
}

function computeBearingDeg(
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number
): number {
  const dLon = ((toLon - fromLon) * Math.PI) / 180;
  const lat1 = (fromLat * Math.PI) / 180;
  const lat2 = (toLat * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return Math.round((brng + 360) % 360);
}

function getOutboundDestinationCoords(vessel: Vessel): {
  lat: number;
  lon: number;
  laneNameAr: string;
  defaultRemainingNm: number;
} {
  if (vessel.nextPortAr.includes('جيبوتي')) {
    return {
      lat: 11.58,
      lon: 43.15,
      laneNameAr: 'خليج عدن - الممر الجنوبي الغربي نحو جيبوتي',
      defaultRemainingNm: 135,
    };
  }
  if (vessel.routeCorridor === 'red_sea_jeddah') {
    return {
      lat: 15.65,
      lon: 41.85,
      laneNameAr: 'مضيق باب المندب - الممر الشمالي نحو البحر الأحمر',
      defaultRemainingNm: 680,
    };
  }
  if (vessel.routeCorridor === 'uae_gulf') {
    return {
      lat: 15.2,
      lon: 51.2,
      laneNameAr: 'خليج عدن - الممر الشرقي نحو بحر العرب والخليج',
      defaultRemainingNm: 1240,
    };
  }
  return {
    lat: 12.25,
    lon: 51.35,
    laneNameAr: 'بحر العرب - ممر المغادرة الدولي شرق سقطرى',
    defaultRemainingNm: 1560,
  };
}

export function deriveMaritimeSectorAr(vessel: Vessel): string {
  if (vessel.maritimeSectorAr) return vessel.maritimeSectorAr;
  if (vessel.status === 'berthed') {
    return `رصيف العمليات — ${vessel.berthLabelAr}`;
  }
  if (vessel.status === 'anchorage') {
    return 'منطقة المخطاف الخارجي — خليج عدن';
  }
  if (vessel.status === 'departed') {
    if (vessel.nextPortAr.includes('جيبوتي')) {
      return 'خليج عدن - الممر الجنوبي الغربي';
    }
    if (vessel.lon < 43.75) {
      return 'مضيق باب المندب - المسار الشمالي';
    }
    if (vessel.lon < 45.2) {
      return 'خليج عدن - قناة المغادرة الغربية';
    }
    if (vessel.lon < 48.2) {
      return 'خليج عدن - الممر الشرقي';
    }
    return 'بحر العرب - ممر المغادرة الدولي';
  }
  // Inbound at_sea
  if (vessel.routeCorridor === 'red_sea_jeddah') {
    return vessel.distanceRemainingNm < 55
      ? 'مضيق باب المندب - الممر الجنوبي'
      : 'جنوب البحر الأحمر - خط جدة';
  }
  if (vessel.distanceRemainingNm < 120) {
    return 'خليج عدن - الممر الشرقي';
  }
  return 'بحر العرب - الممر الملاحي الدولي';
}

export function formatElapsedDurationAr(
  fromIso: string,
  nowMs: number
): string {
  const fromMs = new Date(fromIso).getTime();
  const diffMinutes = Math.max(1, Math.floor((nowMs - fromMs) / 60000));
  const timeStr = new Intl.DateTimeFormat('ar-YE', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(fromMs));

  const isSameDay =
    new Date(fromMs).toDateString() === new Date(nowMs).toDateString();
  const dayPrefix = isSameDay
    ? 'اليوم'
    : diffMinutes < 48 * 60
      ? 'أمس'
      : new Intl.DateTimeFormat('ar-YE', {
          month: 'short',
          day: 'numeric',
        }).format(new Date(fromMs));

  if (diffMinutes < 60) {
    return `${dayPrefix} الساعة ${timeStr} — منذ ${diffMinutes} دقيقة`;
  }
  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  if (hours < 24) {
    return mins > 0
      ? `${dayPrefix} الساعة ${timeStr} — منذ ${hours} ساعة و ${mins} دقيقة`
      : `${dayPrefix} الساعة ${timeStr} — منذ ${hours} ساعة`;
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0
    ? `${dayPrefix} الساعة ${timeStr} — منذ ${days} يوم و ${remHours} ساعة`
    : `${dayPrefix} الساعة ${timeStr} — منذ ${days} يوم`;
}

/**
 * Computes consistent Arabic telemetry labels for Inbound, Outbound, Anchorage, and Berthed vessels.
 */
export function formatVesselMovementInfo(
  vessel: Vessel,
  nowMs: number
): VesselMovementTelemetry {
  const sectorAr = deriveMaritimeSectorAr(vessel);

  if (vessel.status === 'departed') {
    const depIso = vessel.departedAtIso ?? vessel.etdIso;
    const distanceFromAden =
      vessel.distanceFromAdenNm ?? Math.max(12, Math.round(vessel.distanceRemainingNm));
    const speed = Math.max(8, vessel.speedKnots || 14);
    const dest = getOutboundDestinationCoords(vessel);
    const remainingToNext = Math.max(
      18,
      Math.round(dest.defaultRemainingNm - distanceFromAden)
    );
    const outboundEtaIso =
      vessel.outboundEtaIso ??
      new Date(nowMs + (remainingToNext / speed) * 3600 * 1000).toISOString();

    return {
      direction: 'outbound',
      voyageStatusAr: 'غادرت الميناء',
      sectorAr,
      movementTimestampIso: depIso,
      movementElapsedAr: `غادرت الرصيف ${formatElapsedDurationAr(depIso, nowMs)}`,
      targetCountdownIso: outboundEtaIso,
      countdownLabelAr: `الوصول المقدر إلى ${vessel.nextPortAr}`,
      distanceLabelAr: `ابتعدت ${Math.round(distanceFromAden)} ميل بحري عن عدن`,
    };
  }

  if (vessel.status === 'anchorage') {
    const moveIso = vessel.lastMovedAtIso ?? vessel.etaIso;
    return {
      direction: 'anchorage',
      voyageStatusAr: 'في المخطاف',
      sectorAr,
      movementTimestampIso: moveIso,
      movementElapsedAr: `دخلت المخطاف ${formatElapsedDurationAr(moveIso, nowMs)}`,
      targetCountdownIso: vessel.etaIso,
      countdownLabelAr: 'الوقت المقدر للرسو على الرصيف',
      distanceLabelAr: `على بُعد ${vessel.distanceRemainingNm.toFixed(1)} ميل بحري من القناة`,
    };
  }

  if (vessel.status === 'berthed') {
    const moveIso = vessel.lastMovedAtIso ?? vessel.etaIso;
    return {
      direction: 'berthed',
      voyageStatusAr: 'راسية على الرصيف',
      sectorAr,
      movementTimestampIso: moveIso,
      movementElapsedAr: `رست على الرصيف ${formatElapsedDurationAr(moveIso, nowMs)}`,
      targetCountdownIso: vessel.etdIso,
      countdownLabelAr: 'الفترة المقدرة للمغادرة (ETD)',
      distanceLabelAr: 'في وضع العمليات والتفريغ على الرصيف',
    };
  }

  // Inbound at_sea
  const originDepartIso =
    vessel.departedAtIso ??
    new Date(
      nowMs - Math.max(2, Math.round(vessel.distanceRemainingNm / 11)) * 3600 * 1000
    ).toISOString();

  return {
    direction: 'inbound',
    voyageStatusAr: 'في البحر متجهة إلى عدن',
    sectorAr,
    movementTimestampIso: originDepartIso,
    movementElapsedAr: `تحركت من ${vessel.originPortAr} ${formatElapsedDurationAr(originDepartIso, nowMs)}`,
    targetCountdownIso: vessel.etaIso,
    countdownLabelAr: 'الفترة المقدرة للوصول (ETA)',
    distanceLabelAr: `متبقي ${Math.round(vessel.distanceRemainingNm)} ميل بحري حتى عدن`,
  };
}

/**
 * Advances ALL `at_sea` (Inbound) AND `departed` (Outbound) vessels smoothly along their sea lanes.
 * Pure deterministic function for unit testing and Port-Admin-only live simulation.
 */
export function stepVesselSimulation(
  vessels: Vessel[],
  speedMultiplier: number,
  nowMs: number
): SimulationStepResult {
  const clampedMult = Math.max(1, Math.min(10, Number(speedMultiplier) || 1));
  const eventsAr: string[] = [];
  const approachingVessels: Vessel[] = [];
  const arrivedVessels: Vessel[] = [];
  const outboundVessels: Vessel[] = [];
  const nowIso = new Date(nowMs).toISOString();

  const updated = vessels.map((v) => {
    // 1. INBOUND VESSELS: Move smoothly along sea routes toward Aden Port
    if (v.status === 'at_sea') {
      const simulatedHours = 0.25 * clampedMult;
      const stepNm = Math.max(1.5, v.speedKnots * simulatedHours);
      const prevDist = Math.max(0, v.distanceRemainingNm);
      const nextDist = Math.max(0, Number((prevDist - stepNm).toFixed(1)));

      const progressFraction =
        prevDist > 0 ? Math.min(1, stepNm / prevDist) : 1;

      const nextLat = Number(
        (v.lat + (ADEN_PORT_COORDS.lat - v.lat) * progressFraction).toFixed(4)
      );
      const nextLon = Number(
        (v.lon + (ADEN_PORT_COORDS.lon - v.lon) * progressFraction).toFixed(4)
      );
      const headingDeg = computeBearingDeg(
        v.lat,
        v.lon,
        ADEN_PORT_COORDS.lat,
        ADEN_PORT_COORDS.lon
      );

      if (nextDist <= 4) {
        const arrivedVessel: Vessel = {
          ...v,
          status: 'anchorage',
          lat: Number((ADEN_PORT_COORDS.lat - 0.04).toFixed(4)),
          lon: Number((ADEN_PORT_COORDS.lon - 0.03).toFixed(4)),
          distanceRemainingNm: 2.5,
          speedKnots: 0.4,
          headingDeg,
          etaIso: new Date(nowMs + 25 * 60 * 1000).toISOString(),
          lastMovedAtIso: nowIso,
          maritimeSectorAr: 'منطقة المخطاف الخارجي — خليج عدن',
          currentLocationAr:
            'منطقة المخطاف الخارجي — على بُعد 2.5 ميل بحري من قناة عدن',
        };
        arrivedVessels.push(arrivedVessel);
        eventsAr.push(
          `وصول السفينة القادمة ${v.name} (${v.imo}) إلى منطقة المخطاف الخارجي في ميناء عدن — جاهزة للرسو والإرشاد`
        );
        return arrivedVessel;
      }

      const remainingHours = nextDist / Math.max(8, v.speedKnots);
      const nextEtaIso = new Date(
        nowMs + remainingHours * 3600 * 1000
      ).toISOString();

      let sectorAr = 'بحر العرب - الممر الملاحي الدولي';
      if (v.routeCorridor === 'red_sea_jeddah') {
        sectorAr =
          nextDist < 55
            ? 'مضيق باب المندب - الممر الجنوبي'
            : 'جنوب البحر الأحمر - خط جدة';
      } else if (nextDist < 120) {
        sectorAr = 'خليج عدن - الممر الشرقي';
      }

      const updatedVessel: Vessel = {
        ...v,
        lat: nextLat,
        lon: nextLon,
        headingDeg,
        distanceRemainingNm: nextDist,
        etaIso: nextEtaIso,
        lastMovedAtIso: nowIso,
        maritimeSectorAr: sectorAr,
        currentLocationAr: `${sectorAr} - على بُعد ${Math.round(nextDist)} ميل بحري من عدن`,
      };

      if (nextDist <= 140) {
        approachingVessels.push(updatedVessel);
      }
      return updatedVessel;
    }

    // 2. OUTBOUND / DEPARTING VESSELS: Move smoothly outward from Aden along international lanes
    if (v.status === 'departed') {
      const dest = getOutboundDestinationCoords(v);
      const simulatedHours = 0.25 * clampedMult;
      const stepNm = Math.max(1.5, Math.max(10, v.speedKnots) * simulatedHours);

      const prevFromAden =
        v.distanceFromAdenNm ?? Math.max(10, v.distanceRemainingNm || 25);
      const nextFromAden = Number((prevFromAden + stepNm).toFixed(1));

      // Move coordinates smoothly along vector toward international waypoint (wrapping gently if past viewport edge)
      const dLat = dest.lat - v.lat;
      const dLon = dest.lon - v.lon;
      const distDeg = Math.hypot(dLat, dLon);
      const stepDeg = Math.min(0.45, stepNm / 60);

      let nextLat = v.lat;
      let nextLon = v.lon;
      if (distDeg > 0.12) {
        const frac = Math.min(0.85, stepDeg / distDeg);
        nextLat = Number((v.lat + dLat * frac).toFixed(4));
        nextLon = Number((v.lon + dLon * frac).toFixed(4));
      }

      const headingDeg =
        distDeg > 0.05
          ? computeBearingDeg(v.lat, v.lon, dest.lat, dest.lon)
          : v.headingDeg;

      const remainingToDestNm = Math.max(
        15,
        Number((dest.defaultRemainingNm - nextFromAden).toFixed(1))
      );
      const remainingHours = remainingToDestNm / Math.max(10, v.speedKnots);
      const outboundEtaIso = new Date(
        nowMs + remainingHours * 3600 * 1000
      ).toISOString();

      let sectorAr = dest.laneNameAr;
      if (v.nextPortAr.includes('جيبوتي')) {
        sectorAr = 'خليج عدن - الممر الجنوبي الغربي نحو جيبوتي';
      } else if (nextLon < 43.75) {
        sectorAr = 'مضيق باب المندب - المسار الشمالي نحو البحر الأحمر';
      } else if (nextLon < 45.2) {
        sectorAr = 'خليج عدن - قناة المغادرة الغربية';
      } else if (nextLon < 48.2) {
        sectorAr = 'خليج عدن - الممر الشرقي';
      } else {
        sectorAr = 'بحر العرب - ممر المغادرة الدولي';
      }

      const updatedOutbound: Vessel = {
        ...v,
        lat: nextLat,
        lon: nextLon,
        headingDeg,
        distanceRemainingNm: nextFromAden,
        distanceFromAdenNm: nextFromAden,
        departedAtIso: v.departedAtIso ?? v.etdIso,
        lastMovedAtIso: nowIso,
        outboundEtaIso,
        maritimeSectorAr: sectorAr,
        currentLocationAr: `${sectorAr} — ابتعدت ${Math.round(nextFromAden)} ميل بحري عن عدن`,
      };

      outboundVessels.push(updatedOutbound);
      return updatedOutbound;
    }

    return v;
  });

  if (eventsAr.length === 0) {
    const activeInbound = updated.filter((v) => v.status === 'at_sea');
    const closest = [...activeInbound].sort(
      (a, b) => a.distanceRemainingNm - b.distanceRemainingNm
    )[0];
    if (closest || outboundVessels.length > 0) {
      eventsAr.push(
        `محاكاة حركة السفن (${clampedMult}x): تحديث ${activeInbound.length} سفن قادمة و${outboundVessels.length} سفن مغادرة${
          closest
            ? ` — الأقرب للوصول ${closest.name} (${Math.round(closest.distanceRemainingNm)} ميل بحري)`
            : ''
        }`
      );
    }
  }

  return {
    vessels: updated,
    eventsAr,
    approachingVessels,
    arrivedVessels,
    outboundVessels,
  };
}

/**
 * Transitions a currently berthed vessel into outbound sea departure from Aden Port,
 * frees its assigned berth, and sets live outbound GPS/timestamp telemetry.
 */
export function dispatchOutboundVesselPure(
  vessels: Vessel[],
  berths: BerthSlot[],
  vesselId: string,
  nowMs: number
):
  | { ok: true; vessels: Vessel[]; berths: BerthSlot[]; departedVessel: Vessel }
  | { ok: false; errorAr: string } {
  const target = vessels.find((v) => v.id === vesselId);
  if (!target) {
    return { ok: false, errorAr: 'السفينة المطلوبة غير موجودة في سجل الميناء.' };
  }
  if (target.status !== 'berthed') {
    return {
      ok: false,
      errorAr: 'يمكن إطلاق المغادرة للسفن الراسية على الأرصفة فقط.',
    };
  }

  const nowIso = new Date(nowMs).toISOString();
  const dest = getOutboundDestinationCoords(target);
  const startLat = 12.745;
  const startLon = 44.955;
  const headingDeg = computeBearingDeg(startLat, startLon, dest.lat, dest.lon);
  const speedKnots = Math.max(13.5, target.speedKnots || 14.5);
  const outboundEtaIso = new Date(
    nowMs + (dest.defaultRemainingNm / speedKnots) * 3600 * 1000
  ).toISOString();

  const departedVessel: Vessel = {
    ...target,
    status: 'departed',
    berthLabelAr: `غادرت من ${target.berthLabelAr}`,
    speedKnots,
    lat: startLat,
    lon: startLon,
    headingDeg,
    distanceRemainingNm: 3.2,
    distanceFromAdenNm: 3.2,
    etdIso: nowIso,
    departedAtIso: nowIso,
    lastMovedAtIso: nowIso,
    outboundEtaIso,
    maritimeSectorAr: 'قناة المغادرة الرئيسية — خليج عدن',
    currentLocationAr: `قناة المغادرة الرئيسية — ابتعدت 3 ميل بحري عن عدن باتجاه ${target.nextPortAr}`,
    operationProgressPct: 100,
  };

  const nextVessels = vessels.map((v) =>
    v.id === vesselId ? departedVessel : v
  );

  const nextBerths = berths.map((b) =>
    b.vesselId === vesselId
      ? {
          ...b,
          vesselId: null,
          status: 'available' as const,
          assignedCranes: [],
        }
      : b
  );

  return {
    ok: true,
    vessels: nextVessels,
    berths: nextBerths,
    departedVessel,
  };
}

/**
 * Generates real-time, strictly role-scoped operational notifications.
 * Pending account registration alerts are strictly restricted to `port_admin`.
 */
export function generatePortNotifications(
  vessels: Vessel[],
  containers: ContainerRecord[],
  users: UserAccount[],
  currentUser: UserAccount | null
): PortNotification[] {
  const alerts: PortNotification[] = [];
  const nowIso = new Date().toISOString();

  // 1. Admin-only: Pending commercial account requests
  if (currentUser?.role === 'port_admin') {
    const pendingUsers = users.filter((u) => u.status === 'pending');
    for (const u of pendingUsers) {
      alerts.push({
        id: `notif-pending-${u.id}`,
        severity: 'warning',
        category: 'account',
        titleAr: 'طلب فتح حساب تجاري بانتظار الاعتماد',
        messageAr: `${u.organizationAr} (${u.fullNameAr}) — سجل تجاري ${u.commercialRegNo ?? 'قيد المطابقة'}`,
        timestampIso: u.createdAtIso,
        targetView: 'dashboard',
      });
    }
  }

  // 2. Reefer temperature & cold-chain alerts (scoped to role visibility)
  const visibleContainers = containers.filter((c) => {
    if (!currentUser) return false;
    if (
      currentUser.role === 'port_admin' ||
      currentUser.role === 'customs_officer'
    ) {
      return true;
    }
    if (currentUser.role === 'shipping_agent') {
      return Boolean(currentUser.agencyId && c.agencyId === currentUser.agencyId);
    }
    if (currentUser.role === 'importer') {
      return Boolean(
        currentUser.importerId && c.importerId === currentUser.importerId
      );
    }
    return false;
  });

  const reeferAlerts = visibleContainers.filter(
    (c) => c.cargoType === 'reefer' && c.currentStage !== 'gate_out'
  );
  for (const rc of reeferAlerts.slice(0, 3)) {
    const isMedicalOrCritical =
      (rc.temperatureC !== undefined && rc.temperatureC > 0) || rc.xrayFlagged;
    alerts.push({
      id: `notif-reefer-${rc.containerNo}`,
      severity: isMedicalOrCritical ? 'critical' : 'warning',
      category: 'reefer',
      titleAr: isMedicalOrCritical
        ? `تنبيه تبريد حرج للحاوية ${rc.containerNo}`
        : `متابعة تغذية التبريد للحاوية ${rc.containerNo}`,
      messageAr: `درجة الحرارة المسجلة ${
        rc.temperatureC !== undefined
          ? `${rc.temperatureC > 0 ? `+${rc.temperatureC}` : rc.temperatureC}°C`
          : '-18°C'
      } على ${rc.vesselName} — أولوية الفحص والتوصيل الكهربائي.`,
      timestampIso: nowIso,
      targetView: currentUser?.role === 'customs_officer' ? 'dashboard' : 'portal',
      targetContainerNo: rc.containerNo,
    });
  }

  // 3. Approaching Gulf of Aden vessels (visible to scoped agency or port/customs/public)
  const visibleVessels = vessels.filter((v) => {
    if (currentUser?.role === 'shipping_agent') {
      return v.agencyId === currentUser.agencyId;
    }
    return true;
  });

  const approaching = visibleVessels
    .filter((v) => v.status === 'at_sea' && v.distanceRemainingNm <= 160)
    .sort((a, b) => a.distanceRemainingNm - b.distanceRemainingNm);

  for (const av of approaching.slice(0, 3)) {
    alerts.push({
      id: `notif-vessel-${av.id}`,
      severity: av.distanceRemainingNm <= 70 ? 'warning' : 'info',
      category: 'vessel',
      titleAr: `اقتراب السفينة ${av.name} من خليج عدن`,
      messageAr: `المسافة المتبقية ${Math.round(av.distanceRemainingNm)} ميل بحري بسرعة ${av.speedKnots.toFixed(1)} عقدة — الوجهة: ${av.berthLabelAr}.`,
      timestampIso: nowIso,
      targetView: 'sea_map',
    });
  }

  // 4. Importer/Customs: Cleared containers ready for payment or Gate-Out pass
  if (currentUser?.role === 'importer') {
    const readyForPass = visibleContainers.filter(
      (c) => c.customsStatus === 'cleared' || c.customsStatus === 'gate_out_issued'
    );
    for (const c of readyForPass.slice(0, 2)) {
      alerts.push({
        id: `notif-pass-${c.containerNo}`,
        severity: 'info',
        category: 'customs',
        titleAr: c.feesPaid
          ? `تصريح الخروج جاهز للطباعة — ${c.containerNo}`
          : `تخليص مكتمل بانتظار سداد الرسوم — ${c.containerNo}`,
        messageAr: c.feesPaid
          ? `تم اعتماد التخليص وسداد الرسوم (${c.gateOutPermitNo ?? 'جاهز'}). يمكنك طباعة تصريح البوابة الآن.`
          : `تمت الموافقة الجمركية على البيان ${c.customsDeclarationNo}. سدد الرسوم لإصدار تصريح الخروج فوراً.`,
        timestampIso: nowIso,
        targetView: 'dashboard',
        targetContainerNo: c.containerNo,
      });
    }
  }

  return alerts;
}

/**
 * Neutralizes spreadsheet formula injection (CWE-1236) and formats RFC-4180 CSV with UTF-8 BOM.
 */
export function sanitizeCsvCell(
  value: string | number | boolean | null | undefined
): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildSafeCsv(
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): string {
  const bom = '\uFEFF';
  const headerLine = headers.map((h) => sanitizeCsvCell(h)).join(',');
  const bodyLines = rows.map((row) =>
    row.map((cell) => sanitizeCsvCell(cell)).join(',')
  );
  return `${bom}${[headerLine, ...bodyLines].join('\r\n')}`;
}
