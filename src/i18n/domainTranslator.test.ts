import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADEN_MARINE_WEATHER,
  ADEN_TERMINALS,
  CUSTOMS_DOCUMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BERTHS,
  INITIAL_CONTAINERS,
  INITIAL_TUG_LOGS,
  INITIAL_USERS,
  INITIAL_VESSELS,
  PORT_ANNOUNCEMENTS,
  VTS_CONTACTS,
} from '../data/adenPortData';
import { calculatePortTariff } from '../utils/portLogic';
import {
  formatVesselMovementInfo,
  generatePortNotifications,
  stepVesselSimulation,
} from '../utils/simulationLogic';
import {
  answerPortAssistantQuery,
  buildReeferTelemetry,
  YEMEN_RESTRICTED_GOODS,
} from '../utils/portAssistantLogic';
import { translateDomainText } from './domainTranslator';

const ARABIC_RE = /[\u0600-\u06FF]/;

function assertNoArabic(label: string, arValue: string | undefined) {
  if (!arValue) return;
  const en = translateDomainText(arValue, 'en');
  assert.equal(
    ARABIC_RE.test(en),
    false,
    `Untranslated Arabic left in [${label}]: "${arValue}" -> "${en}"`
  );
}

test('translateDomainText leaves zero untranslated Arabic across all Aden Port datasets', () => {
  // Weather
  assertNoArabic('weather.navigationStatusAr', ADEN_MARINE_WEATHER.navigationStatusAr);
  assertNoArabic('weather.navigationDetailAr', ADEN_MARINE_WEATHER.navigationDetailAr);
  assertNoArabic('weather.windDirectionAr', ADEN_MARINE_WEATHER.windDirectionAr);
  assertNoArabic('weather.tideStateAr', ADEN_MARINE_WEATHER.tideStateAr);
  assertNoArabic('weather.nextHighTideTime', ADEN_MARINE_WEATHER.nextHighTideTime);
  assertNoArabic('weather.updatedAtLabel', ADEN_MARINE_WEATHER.updatedAtLabel);

  // Terminals
  for (const term of ADEN_TERMINALS) {
    assertNoArabic(`terminal.${term.id}.code`, term.code);
    assertNoArabic(`terminal.${term.id}.nameAr`, term.nameAr);
    assertNoArabic(`terminal.${term.id}.locationAr`, term.locationAr);
    assertNoArabic(`terminal.${term.id}.descriptionAr`, term.descriptionAr);
    assertNoArabic(`terminal.${term.id}.specializationAr`, term.specializationAr);
    assertNoArabic(`terminal.${term.id}.equipmentSummaryAr`, term.equipmentSummaryAr);
  }

  // Vessels
  for (const v of INITIAL_VESSELS) {
    assertNoArabic(`vessel.${v.id}.flagAr`, v.flagAr);
    assertNoArabic(`vessel.${v.id}.vesselTypeAr`, v.vesselTypeAr);
    assertNoArabic(`vessel.${v.id}.originPortAr`, v.originPortAr);
    assertNoArabic(`vessel.${v.id}.nextPortAr`, v.nextPortAr);
    assertNoArabic(`vessel.${v.id}.berthLabelAr`, v.berthLabelAr);
    assertNoArabic(`vessel.${v.id}.currentLocationAr`, v.currentLocationAr);
    assertNoArabic(`vessel.${v.id}.teuOrCapacityLabel`, v.teuOrCapacityLabel);
    assertNoArabic(`vessel.${v.id}.shippingAgentAr`, v.shippingAgentAr);
    assertNoArabic(`vessel.${v.id}.cargoSummaryAr`, v.cargoSummaryAr);
  }

  // Berths & Tug Logs
  for (const b of INITIAL_BERTHS) {
    assertNoArabic(`berth.${b.id}.berthNameAr`, b.berthNameAr);
    assertNoArabic(`berth.${b.id}.specializationAr`, b.specializationAr);
  }
  for (const t of INITIAL_TUG_LOGS) {
    assertNoArabic(`tug.${t.id}.tugboatNameAr`, t.tugboatNameAr);
    assertNoArabic(`tug.${t.id}.pilotNameAr`, t.pilotNameAr);
    assertNoArabic(`tug.${t.id}.operationTypeAr`, t.operationTypeAr);
    assertNoArabic(`tug.${t.id}.terminalNameAr`, t.terminalNameAr);
  }

  // Users & Audit Logs
  for (const u of INITIAL_USERS) {
    assertNoArabic(`user.${u.id}.fullNameAr`, u.fullNameAr);
    assertNoArabic(`user.${u.id}.organizationAr`, u.organizationAr);
    assertNoArabic(`user.${u.id}.reviewedByAr`, u.reviewedByAr);
  }
  for (const a of INITIAL_AUDIT_LOGS) {
    assertNoArabic(`audit.${a.id}.actorNameAr`, a.actorNameAr);
    assertNoArabic(`audit.${a.id}.actionLabelAr`, a.actionLabelAr);
    assertNoArabic(`audit.${a.id}.detailsAr`, a.detailsAr);
  }

  // Containers & Timelines
  for (const c of INITIAL_CONTAINERS) {
    assertNoArabic(`container.${c.containerNo}.terminalNameAr`, c.terminalNameAr);
    assertNoArabic(`container.${c.containerNo}.yardBay`, c.yardBay);
    assertNoArabic(`container.${c.containerNo}.originPortAr`, c.originPortAr);
    assertNoArabic(`container.${c.containerNo}.statusLabelAr`, c.statusLabelAr);
    assertNoArabic(`container.${c.containerNo}.importerNameAr`, c.importerNameAr);
    assertNoArabic(`container.${c.containerNo}.cargoManifestAr`, c.cargoManifestAr);
    assertNoArabic(`container.${c.containerNo}.xrayNoteAr`, c.xrayNoteAr);
    for (const step of c.timeline) {
      assertNoArabic(`timeline.${c.containerNo}.${step.stage}.labelAr`, step.labelAr);
      assertNoArabic(`timeline.${c.containerNo}.${step.stage}.locationAr`, step.locationAr);
      assertNoArabic(`timeline.${c.containerNo}.${step.stage}.noteAr`, step.noteAr);
    }
  }

  // Announcements, Customs Documents, VTS Contacts, Restricted Goods
  for (const ann of PORT_ANNOUNCEMENTS) {
    assertNoArabic(`ann.${ann.id}.circularNo`, ann.circularNo);
    assertNoArabic(`ann.${ann.id}.categoryAr`, ann.categoryAr);
    assertNoArabic(`ann.${ann.id}.dateAr`, ann.dateAr);
    assertNoArabic(`ann.${ann.id}.titleAr`, ann.titleAr);
    assertNoArabic(`ann.${ann.id}.summaryAr`, ann.summaryAr);
    assertNoArabic(`ann.${ann.id}.bodyAr`, ann.bodyAr);
    assertNoArabic(`ann.${ann.id}.issuingDeptAr`, ann.issuingDeptAr);
  }
  for (const doc of CUSTOMS_DOCUMENTS) {
    assertNoArabic(`doc.${doc.id}.issuedByAr`, doc.issuedByAr);
    assertNoArabic(`doc.${doc.id}.descriptionAr`, doc.descriptionAr);
  }
  for (const vts of VTS_CONTACTS) {
    assertNoArabic(`vts.${vts.id}.unitAr`, vts.unitAr);
    assertNoArabic(`vts.${vts.id}.secondaryInfo`, vts.secondaryInfo);
    assertNoArabic(`vts.${vts.id}.availabilityAr`, vts.availabilityAr);
  }
  for (const rg of YEMEN_RESTRICTED_GOODS) {
    assertNoArabic(`rg.${rg.id}.authorityAr`, rg.authorityAr);
    assertNoArabic(`rg.${rg.id}.requirementAr`, rg.requirementAr);
    assertNoArabic(`rg.${rg.id}.notesAr`, rg.notesAr);
  }
});

test('translateDomainText translates dynamic simulation, tariff, notifications, and assistant strings while preserving exact codes', () => {
  const nowMs = Date.now();
  const sim = stepVesselSimulation(INITIAL_VESSELS, 2, nowMs);
  for (const ev of sim.eventsAr) {
    assertNoArabic('sim.event', ev);
  }
  for (const v of sim.vessels) {
    const info = formatVesselMovementInfo(v, nowMs);
    assertNoArabic(`sim.${v.id}.voyageStatusAr`, info.voyageStatusAr);
    assertNoArabic(`sim.${v.id}.sectorAr`, info.sectorAr);
    assertNoArabic(`sim.${v.id}.movementElapsedAr`, info.movementElapsedAr);
    assertNoArabic(`sim.${v.id}.countdownLabelAr`, info.countdownLabelAr);
    assertNoArabic(`sim.${v.id}.distanceLabelAr`, info.distanceLabelAr);
  }

  const tariff = calculatePortTariff({
    size: '40ft',
    cargoType: 'reefer',
    storageDays: 14,
    includeXrayInspection: true,
    exchangeRateYer: 1650,
  });
  for (const item of tariff.items) {
    assertNoArabic(`tariff.${item.id}.labelAr`, item.labelAr);
    assertNoArabic(`tariff.${item.id}.detailAr`, item.detailAr);
  }

  const admin = INITIAL_USERS.find((u) => u.role === 'port_admin')!;
  const notifs = generatePortNotifications(INITIAL_VESSELS, INITIAL_CONTAINERS, INITIAL_USERS, admin);
  for (const n of notifs) {
    assertNoArabic(`notif.${n.id}.titleAr`, n.titleAr);
    assertNoArabic(`notif.${n.id}.messageAr`, n.messageAr);
  }

  const projectedContainers = INITIAL_CONTAINERS.map((c) => ({
    ...c,
    isRedactedForPublic: false as const,
  }));

  const reefers = buildReeferTelemetry(projectedContainers);
  for (const r of reefers) {
    assertNoArabic(`reefer.${r.containerNo}.powerStatusAr`, r.powerStatusAr);
    assertNoArabic(`reefer.${r.containerNo}.yardBay`, r.yardBay);
  }

  const queries = [
    'MSKU9043215',
    'What is the status of inbound vessels in the Gulf of Aden?',
    "What is the berth occupancy at ACT and Ma'alla?",
    'Monitor refrigerated Reefer containers',
    'What are the requirements for importing solar panels?',
    'How are port tariffs and storage fees calculated?',
  ];

  for (const q of queries) {
    const reply = answerPortAssistantQuery(q, {
      vessels: INITIAL_VESSELS,
      containers: projectedContainers,
      berths: INITIAL_BERTHS,
    });
    assertNoArabic(`assistant(${q}).answerAr`, reply.answerAr);
    for (const h of reply.highlights) {
      assertNoArabic(`assistant(${q}).highlight.label`, h.label);
      assertNoArabic(`assistant(${q}).highlight.value`, h.value);
    }
  }

  const isoReply = answerPortAssistantQuery('MSKU9043215', {
    vessels: INITIAL_VESSELS,
    containers: projectedContainers,
    berths: INITIAL_BERTHS,
  });
  const enReply = translateDomainText(isoReply.answerAr, 'en');
  assert.ok(enReply.includes('MSKU9043215'), 'Exact ISO code must be preserved');
  assert.ok(enReply.includes('8504.40'), 'Exact HS code must be preserved');
});
