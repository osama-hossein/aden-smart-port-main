import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_BERTHS,
  INITIAL_CONTAINERS,
  INITIAL_USERS,
  INITIAL_VESSELS,
} from '../data/adenPortData';
import {
  allocateBerthPure,
  appendImmutableAuditLog,
  canViewConfidentialManifest,
  getScopedContainersForUser,
  getScopedVesselsForUser,
  projectContainerForUser,
  validateCommercialRegistrationInput,
} from './rbacLogic';

test('strict role isolation: Importer only sees own containers and cannot inspect others', () => {
  const importer = INITIAL_USERS.find((u) => u.role === 'importer')!;
  const scoped = getScopedContainersForUser(importer, INITIAL_CONTAINERS);
  assert.ok(scoped.length >= 4, 'Demo importer should own multiple containers');
  for (const c of scoped) {
    assert.equal(c.importerId, importer.importerId);
  }

  const otherImporterContainer = INITIAL_CONTAINERS.find(
    (c) => c.importerId !== importer.importerId
  )!;
  assert.equal(canViewConfidentialManifest(importer, otherImporterContainer), false);

  const projected = projectContainerForUser(importer, otherImporterContainer);
  assert.equal(projected.isRedactedForPublic, true);
  assert.equal('importerNameAr' in projected, false);
});

test('strict role isolation: Shipping Agent only sees own agency vessels and manifests', () => {
  const agent = INITIAL_USERS.find((u) => u.role === 'shipping_agent')!;
  const scopedVessels = getScopedVesselsForUser(agent, INITIAL_VESSELS);
  assert.ok(scopedVessels.length >= 3);
  for (const v of scopedVessels) {
    assert.equal(v.agencyId, agent.agencyId);
  }

  const foreignContainer = INITIAL_CONTAINERS.find((c) => c.agencyId !== agent.agencyId)!;
  assert.equal(canViewConfidentialManifest(agent, foreignContainer), false);
});

test('Customs Officer and Port Admin can inspect all confidential manifests', () => {
  const customs = INITIAL_USERS.find((u) => u.role === 'customs_officer')!;
  const admin = INITIAL_USERS.find((u) => u.role === 'port_admin')!;
  const sample = INITIAL_CONTAINERS[0];

  assert.equal(canViewConfidentialManifest(customs, sample), true);
  assert.equal(canViewConfidentialManifest(admin, sample), true);
  assert.equal(canViewConfidentialManifest(null, sample), false);
});

test('anti-fraud registration rejects port_admin and customs_officer self-assignment', () => {
  const attemptAdmin = validateCommercialRegistrationInput({
    fullNameAr: 'مستخدم غير مصرح',
    organizationAr: 'شركة وهمية',
    commercialRegNo: 'CR-99999',
    email: 'fake@example.com',
    password: 'StrongPassword123',
    requestedRole: 'port_admin',
  });
  assert.equal(attemptAdmin.ok, false);

  const attemptCustoms = validateCommercialRegistrationInput({
    fullNameAr: 'مستخدم غير مصرح',
    organizationAr: 'شركة وهمية',
    commercialRegNo: 'CR-99999',
    email: 'fake2@example.com',
    password: 'StrongPassword123',
    requestedRole: 'customs_officer',
  });
  assert.equal(attemptCustoms.ok, false);

  const validImporter = validateCommercialRegistrationInput({
    fullNameAr: 'عبدالله باعبيد',
    organizationAr: 'مؤسسة باعبيد التجارية',
    commercialRegNo: 'CR-ADN-77412',
    email: 'trade@baobaid.ye',
    password: 'StrongPassword123',
    requestedRole: 'importer',
  });
  assert.equal(validImporter.ok, true);
});

test('allocateBerthPure assigns anchorage vessel to free berth and blocks maintenance or deep draft', () => {
  const res = allocateBerthPure(INITIAL_BERTHS, INITIAL_VESSELS, 'act-3', 'v-01', ['STS-06']);
  assert.equal(res.ok, true);
  if (res.ok) {
    const berth = res.berths.find((b) => b.id === 'act-3')!;
    assert.equal(berth.status, 'occupied');
    assert.equal(berth.vesselId, 'v-01');
    const vessel = res.vessels.find((v) => v.id === 'v-01')!;
    assert.equal(vessel.status, 'berthed');
  }

  const maintRes = allocateBerthPure(INITIAL_BERTHS, INITIAL_VESSELS, 'maalla-6', 'v-09', []);
  assert.equal(maintRes.ok, false);
});

test('appendImmutableAuditLog creates monotonically incrementing frozen entries', () => {
  const updated = appendImmutableAuditLog(INITIAL_AUDIT_LOGS, {
    timestampIso: '2026-12-13T10:00:00.000Z',
    actorId: 'usr-admin-01',
    actorNameAr: 'م. طارق السقاف',
    actorRole: 'port_admin',
    actionType: 'ACCOUNT_APPROVED',
    actionLabelAr: 'اعتماد حساب تجاري',
    targetId: 'usr-pending-01',
    detailsAr: 'تم اعتماد حساب مؤسسة بن محفوظ',
  });
  assert.equal(updated.length, INITIAL_AUDIT_LOGS.length + 1);
  assert.equal(updated[0].sequenceNo, 1005);
  assert.equal(Object.isFrozen(updated[0]), true);
});
