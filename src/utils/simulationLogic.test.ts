import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_BERTHS,
  INITIAL_CONTAINERS,
  INITIAL_USERS,
  INITIAL_VESSELS,
} from '../data/adenPortData';
import {
  buildSafeCsv,
  dispatchOutboundVesselPure,
  formatVesselMovementInfo,
  generatePortNotifications,
  stepVesselSimulation,
} from './simulationLogic';

test('stepVesselSimulation advances incoming vessels toward Port of Aden and reduces NM', () => {
  const nowMs = Date.now();
  const inboundBefore = INITIAL_VESSELS.find((v) => v.status === 'at_sea')!;
  const res = stepVesselSimulation(INITIAL_VESSELS, 2, nowMs);
  const inboundAfter = res.vessels.find((v) => v.id === inboundBefore.id)!;

  assert.ok(
    inboundAfter.distanceRemainingNm < inboundBefore.distanceRemainingNm,
    'Inbound vessel remaining NM should decrease on tick'
  );
  assert.ok(inboundAfter.maritimeSectorAr, 'Inbound vessel should have Arabic maritime sector');
  assert.ok(inboundAfter.lastMovedAtIso, 'Inbound vessel should stamp lastMovedAtIso');
  assert.ok(res.eventsAr.length >= 1, 'Simulation should emit Arabic event description');
});

test('stepVesselSimulation moves outbound departed vessels outward along international shipping lanes', () => {
  const nowMs = Date.now();
  const outboundBefore = INITIAL_VESSELS.find((v) => v.status === 'departed')!;
  const res = stepVesselSimulation(INITIAL_VESSELS, 5, nowMs);
  const outboundAfter = res.vessels.find((v) => v.id === outboundBefore.id)!;

  assert.equal(outboundAfter.status, 'departed');
  assert.ok(
    (outboundAfter.distanceFromAdenNm ?? 0) > outboundBefore.distanceRemainingNm,
    'Outbound vessel distance from Aden should increase'
  );
  assert.notEqual(
    outboundAfter.lon,
    outboundBefore.lon,
    'Outbound vessel GPS longitude should move outward'
  );
  assert.ok(outboundAfter.outboundEtaIso, 'Outbound vessel should calculate outbound ETA');
  assert.ok(outboundAfter.maritimeSectorAr, 'Outbound vessel should have Arabic sea sector');
  assert.ok(res.outboundVessels.length >= 3, 'Should track all departing vessels');
});

test('stepVesselSimulation transitions vessel within <= 4 NM to anchorage and reports arrivedVessels', () => {
  const nowMs = Date.now();
  const nearVessel = {
    ...INITIAL_VESSELS[0],
    status: 'at_sea' as const,
    distanceRemainingNm: 3.0,
    speedKnots: 14,
  };
  const res = stepVesselSimulation([nearVessel], 1, nowMs);
  assert.equal(res.vessels[0].status, 'anchorage');
  assert.equal(res.arrivedVessels.length, 1);
  assert.ok(res.eventsAr[0].includes('المخطاف'));
});

test('dispatchOutboundVesselPure transitions berthed vessel to departed and frees berth', () => {
  const nowMs = Date.now();
  const occupiedBerth = INITIAL_BERTHS.find((b) => b.status === 'occupied' && b.vesselId)!;
  const result = dispatchOutboundVesselPure(
    INITIAL_VESSELS,
    INITIAL_BERTHS,
    occupiedBerth.vesselId!,
    nowMs
  );

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.departedVessel.status, 'departed');
    assert.ok(result.departedVessel.departedAtIso);
    const updatedBerth = result.berths.find((b) => b.id === occupiedBerth.id)!;
    assert.equal(updatedBerth.status, 'available');
    assert.equal(updatedBerth.vesselId, null);
  }
});

test('formatVesselMovementInfo formats Arabic elapsed movement time and voyage status for inbound and outbound', () => {
  const nowMs = Date.now();
  const inbound = INITIAL_VESSELS.find((v) => v.status === 'at_sea')!;
  const outbound = INITIAL_VESSELS.find((v) => v.status === 'departed')!;

  const inInfo = formatVesselMovementInfo(inbound, nowMs);
  const outInfo = formatVesselMovementInfo(outbound, nowMs);

  assert.equal(inInfo.direction, 'inbound');
  assert.equal(inInfo.voyageStatusAr, 'في البحر متجهة إلى عدن');
  assert.ok(inInfo.movementElapsedAr.includes('منذ'));

  assert.equal(outInfo.direction, 'outbound');
  assert.equal(outInfo.voyageStatusAr, 'غادرت الميناء');
  assert.ok(outInfo.movementElapsedAr.includes('منذ'));
});

test('generatePortNotifications restricts pending account alerts exclusively to port_admin', () => {
  const admin = INITIAL_USERS.find((u) => u.role === 'port_admin')!;
  const importer = INITIAL_USERS.find((u) => u.role === 'importer')!;
  const agent = INITIAL_USERS.find((u) => u.role === 'shipping_agent')!;

  const adminNotifs = generatePortNotifications(
    INITIAL_VESSELS,
    INITIAL_CONTAINERS,
    INITIAL_USERS,
    admin
  );
  const importerNotifs = generatePortNotifications(
    INITIAL_VESSELS,
    INITIAL_CONTAINERS,
    INITIAL_USERS,
    importer
  );
  const agentNotifs = generatePortNotifications(
    INITIAL_VESSELS,
    INITIAL_CONTAINERS,
    INITIAL_USERS,
    agent
  );

  assert.ok(
    adminNotifs.some((n) => n.category === 'account'),
    'Port admin must receive pending commercial account alerts'
  );
  assert.equal(
    importerNotifs.some((n) => n.category === 'account'),
    false,
    'Importer must NOT see pending account requests'
  );
  assert.equal(
    agentNotifs.some((n) => n.category === 'account'),
    false,
    'Shipping agent must NOT see pending account requests'
  );
});

test('buildSafeCsv includes UTF-8 BOM and neutralizes formula injection cells', () => {
  const csv = buildSafeCsv(
    ['ColA', 'ColB'],
    [
      ['=SUM(A1:A5)', '+cmd|calc'],
      ['Normal "Quoted"', '-2+3'],
    ]
  );
  assert.ok(csv.startsWith('\uFEFF'), 'CSV should start with UTF-8 BOM');
  assert.ok(csv.includes('"\'=SUM(A1:A5)"'), 'Formula starting with = must be neutralized');
  assert.ok(csv.includes('"\'+cmd|calc"'), 'Formula starting with + must be neutralized');
  assert.ok(csv.includes('"\'-2+3"'), 'Formula starting with - must be neutralized');
  assert.ok(csv.includes('"Normal ""Quoted"""'), 'Quotes must be RFC-4180 escaped');
});
