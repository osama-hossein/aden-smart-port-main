import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_CONTAINERS, INITIAL_VESSELS } from '../data/adenPortData';
import {
  advanceContainerStage,
  calculatePortTariff,
  filterVessels,
  formatEtaCountdown,
  sanitizeContainerForPublic,
  searchContainers,
} from './portLogic';

test('dataset includes at least 12 realistic vessels and 20 ISO containers', () => {
  assert.ok(INITIAL_VESSELS.length >= 12, `Expected >=12 vessels, got ${INITIAL_VESSELS.length}`);
  assert.ok(
    INITIAL_CONTAINERS.length >= 20,
    `Expected >=20 containers, got ${INITIAL_CONTAINERS.length}`
  );

  // Verify key requested ISO container numbers exist
  const ids = new Set(INITIAL_CONTAINERS.map((c) => c.containerNo));
  for (const requiredId of ['MSKU9043215', 'CMAU4512980', 'MSCU7731042', 'HLCU3398120']) {
    assert.ok(ids.has(requiredId), `Missing expected container ${requiredId}`);
  }
});

test('sanitizeContainerForPublic strictly strips confidential importer and manifest fields', () => {
  const fullRecord = INITIAL_CONTAINERS.find((c) => c.containerNo === 'MSKU9043215')!;
  assert.ok(fullRecord.importerNameAr.length > 0);
  assert.ok(fullRecord.cargoManifestAr.length > 0);

  const publicView = sanitizeContainerForPublic(fullRecord) as unknown as Record<string, unknown>;
  assert.equal(publicView.containerNo, 'MSKU9043215');
  assert.equal(publicView.vesselName, fullRecord.vesselName);
  assert.equal(publicView.isRedactedForPublic, true);
  assert.equal('importerNameAr' in publicView, false);
  assert.equal('cargoManifestAr' in publicView, false);
  assert.equal('hsCode' in publicView, false);
  assert.equal('customsValueUsd' in publicView, false);
  assert.equal('shippingAgentAr' in publicView, false);
});

test('searchContainers matches both ISO container numbers and Bill of Lading numbers', () => {
  const byIso = searchContainers(INITIAL_CONTAINERS, ' msku9043215 ');
  assert.equal(byIso.length, 1);
  assert.equal(byIso[0].containerNo, 'MSKU9043215');

  const byBl = searchContainers(INITIAL_CONTAINERS, 'BL-SHA-2026-4512');
  assert.equal(byBl.length, 1);
  assert.equal(byBl[0].containerNo, 'CMAU4512980');

  const none = searchContainers(INITIAL_CONTAINERS, 'XXXX0000000');
  assert.equal(none.length, 0);
});

test('calculatePortTariff computes free storage period and progressive demurrage accurately', () => {
  // 20ft Dry within 7 free days -> zero demurrage
  const dryWithinFree = calculatePortTariff({
    size: '20ft',
    cargoType: 'dry',
    storageDays: 7,
    includeXrayInspection: false,
    exchangeRateYer: 1650,
  });
  assert.equal(dryWithinFree.freeDaysAllowed, 7);
  assert.equal(dryWithinFree.billableStorageDays, 0);
  assert.equal(dryWithinFree.demurrageUsd, 0);
  assert.equal(dryWithinFree.totalUsd, 210); // 165 THC + 45 Security
  assert.equal(dryWithinFree.totalYer, 210 * 1650);

  // 40ft Reefer for 15 days -> 4 free days, 11 billable days (7 tier1 + 4 tier2) + power + X-Ray
  const reeferExtended = calculatePortTariff({
    size: '40ft',
    cargoType: 'reefer',
    storageDays: 15,
    includeXrayInspection: true,
    exchangeRateYer: 2000,
  });
  assert.equal(reeferExtended.freeDaysAllowed, 4);
  assert.equal(reeferExtended.billableStorageDays, 11);
  assert.equal(reeferExtended.tier1Days, 7);
  assert.equal(reeferExtended.tier2Days, 4);
  assert.equal(reeferExtended.tier3Days, 0);
  // Tier1: 7 * (34 * 1.5 = 51) = 357; Tier2: 4 * (58 * 1.5 = 87) = 348 -> Demurrage = 705
  assert.equal(reeferExtended.demurrageUsd, 705);
  // Reefer power: 15 * 58 = 870
  assert.equal(reeferExtended.reeferPowerUsd, 870);
  // Total: 310 THC + 70 Security + 870 Power + 705 Demurrage + 85 XRay = 2040
  assert.equal(reeferExtended.totalUsd, 2040);
  assert.equal(reeferExtended.totalYer, 4080000);
});

test('filterVessels filters by status, terminal, and query accurately', () => {
  const atSea = filterVessels(INITIAL_VESSELS, 'at_sea', 'all', '');
  assert.equal(atSea.length, 4);

  const berthedAct = filterVessels(INITIAL_VESSELS, 'berthed', 'act', '');
  assert.equal(berthedAct.length, 2);

  const byImo = filterVessels(INITIAL_VESSELS, 'all', 'all', '9450612');
  assert.equal(byImo.length, 1);
  assert.equal(byImo[0].name, 'MAERSK SHAMSAN');
});

test('formatEtaCountdown returns accurate remaining time and handles past timestamps', () => {
  const baseMs = Date.UTC(2026, 11, 12, 12, 0, 0);
  const futureIso = new Date(baseMs + (2 * 86400 + 3 * 3600 + 15 * 60 + 9) * 1000).toISOString();
  const res = formatEtaCountdown(futureIso, baseMs);
  assert.equal(res.isPast, false);
  assert.equal(res.days, 2);
  assert.equal(res.hours, 3);
  assert.equal(res.minutes, 15);
  assert.equal(res.seconds, 9);
  assert.equal(res.label, '2ي 03:15:09');

  const pastRes = formatEtaCountdown(new Date(baseMs - 5000).toISOString(), baseMs);
  assert.equal(pastRes.isPast, true);
  assert.equal(pastRes.label, 'وصلت الميناء');
});

test('advanceContainerStage progresses clearance stage sequentially up to gate_out', () => {
  const sample = INITIAL_CONTAINERS.find((c) => c.containerNo === 'CMAU4512980')!;
  assert.equal(sample.currentStage, 'customs_inspection');

  const next = advanceContainerStage(sample, '2026-12-12T15:00:00.000Z');
  assert.equal(next.currentStage, 'fees_cleared');
  const clearedStep = next.timeline.find((t) => t.stage === 'fees_cleared')!;
  assert.equal(clearedStep.isCurrent, true);
  assert.equal(clearedStep.timestampIso, '2026-12-12T15:00:00.000Z');
});
