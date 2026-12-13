import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_BERTHS,
  INITIAL_CONTAINERS,
  INITIAL_USERS,
  INITIAL_VESSELS,
} from '../data/adenPortData';
import { sanitizeContainerForPublic } from './portLogic';
import {
  levenshteinDistance,
  normalizeText,
  trigramSimilarity,
} from './fuzzySearch';
import {
  answerPortAssistantQuery,
  buildReeferTelemetry,
  filterRestrictedGoods,
  YEMEN_RESTRICTED_GOODS,
} from './portAssistantLogic';

const IMPORTER_HSA = INITIAL_USERS.find((u) => u.role === 'importer')!;
const CUSTOMS_OFFICER = INITIAL_USERS.find((u) => u.role === 'customs_officer')!;
const FULL_CONTAINERS = INITIAL_CONTAINERS.map((c) => ({
  ...c,
  isRedactedForPublic: false as const,
}));

test('normalizeText and fuzzy metrics handle Arabic variants, diacritics, and keyboard typos', () => {
  assert.equal(normalizeText('أحْمَدْ — إِبراهيم آلة كبرى ٤٠'), 'احمد ابراهيم اله كبري 40');
  assert.equal(levenshteinDistance('MSKU9043215', 'MSKU9043216'), 1);
  assert.ok(trigramSimilarity('maerskk shamsn', 'MAERSK SHAMSAN') > 0.55);
});

test('filterRestrictedGoods filters accurately by keyword and restriction level', () => {
  const prohibited = filterRestrictedGoods(YEMEN_RESTRICTED_GOODS, '', 'prohibited');
  assert.ok(prohibited.length >= 2);
  assert.ok(prohibited.every((g) => g.level === 'prohibited'));

  const solar = filterRestrictedGoods(YEMEN_RESTRICTED_GOODS, 'شمسية', 'all');
  assert.equal(solar.length, 1);
  assert.ok(solar[0].hsPrefix.includes('8504'));
});

test('buildReeferTelemetry extracts only reefer containers with deterministic cold-chain status', () => {
  const publicContainers = INITIAL_CONTAINERS.map(sanitizeContainerForPublic);
  const telemetry = buildReeferTelemetry(publicContainers);
  assert.ok(telemetry.length >= 3);
  assert.ok(
    telemetry.every(
      (t) => typeof t.actualC === 'number' && typeof t.setPointC === 'number'
    )
  );
  assert.ok(telemetry.some((t) => t.containerNo === 'CMAU4512980'));
});

test('answerPortAssistantQuery respects public redaction when looking up an ISO container', () => {
  const publicContainers = INITIAL_CONTAINERS.map(sanitizeContainerForPublic);
  const reply = answerPortAssistantQuery('تتبع الحاوية MSKU9043215', {
    vessels: INITIAL_VESSELS,
    containers: publicContainers,
    berths: INITIAL_BERTHS,
  });
  assert.equal(reply.status, 'found');
  assert.ok(reply.answerAr.includes('MSKU9043215'));
  assert.ok(reply.answerAr.includes('محجوبة'));
  assert.equal(reply.suggestedContainerNo, 'MSKU9043215');
  assert.ok(reply.suggestions.some((s) => s.kind === 'calculate_tariff'));
  assert.ok(reply.suggestions.some((s) => s.kind === 'track_container'));
});

test('answerPortAssistantQuery understands Yemeni colloquial Arabic queries accurately', () => {
  const publicContainers = INITIAL_CONTAINERS.map(sanitizeContainerForPublic);

  // 1. Colloquial vessel lookup: "فين وصلت باخرة ميرسك"
  const maerskReply = answerPortAssistantQuery('فين وصلت باخرة ميرسك', {
    vessels: INITIAL_VESSELS,
    containers: publicContainers,
    berths: INITIAL_BERTHS,
  });
  assert.equal(maerskReply.status, 'found');
  assert.ok(maerskReply.answerAr.includes('MAERSK'));
  assert.ok(maerskReply.suggestions.length >= 2);
  assert.equal(/[\u0600-\u06FF]/.test(maerskReply.answerEn), false);

  // 2. Colloquial tariff query: "كم رسوم حاويه 40 مبرده"
  const tariffReply = answerPortAssistantQuery('كم رسوم حاويه 40 مبرده', {
    vessels: INITIAL_VESSELS,
    containers: publicContainers,
    berths: INITIAL_BERTHS,
  });
  assert.equal(tariffReply.status, 'found');
  assert.ok(tariffReply.answerAr.includes('مبردة'));
  assert.ok(tariffReply.answerAr.includes('$'));
  const calcChip = tariffReply.suggestions.find(
    (s) => s.kind === 'calculate_tariff'
  );
  assert.ok(calcChip?.tariffParams);
  assert.equal(calcChip?.tariffParams?.size, '40ft');
  assert.equal(calcChip?.tariffParams?.cargoType, 'reefer');
  assert.equal(/[\u0600-\u06FF]/.test(tariffReply.answerEn), false);

  // 3. Messy lowercase + space container readiness: "حاوية msku 9043215 جاهزه للخروج؟"
  const readyReply = answerPortAssistantQuery(
    'حاوية msku 9043215 جاهزه للخروج؟',
    {
      vessels: INITIAL_VESSELS,
      containers: FULL_CONTAINERS,
      berths: INITIAL_BERTHS,
      currentUser: CUSTOMS_OFFICER,
    }
  );
  assert.equal(readyReply.status, 'found');
  assert.ok(readyReply.answerAr.includes('MSKU9043215'));
  assert.ok(readyReply.answerAr.includes('بانتظار اعتماد التخليص الجمركي'));
  assert.equal(/[\u0600-\u06FF]/.test(readyReply.answerEn), false);

  // 4. Colloquial prohibited goods: "ايش البضايع الممنوعه"
  const prohibReply = answerPortAssistantQuery('ايش البضايع الممنوعه', {
    vessels: INITIAL_VESSELS,
    containers: publicContainers,
    berths: INITIAL_BERTHS,
  });
  assert.equal(prohibReply.status, 'found');
  assert.ok(prohibReply.highlights.some((h) => h.labelAr.includes('9301')));
  assert.equal(/[\u0600-\u06FF]/.test(prohibReply.answerEn), false);
});

test('answerPortAssistantQuery enforces strict role-aware privacy for Importers', () => {
  // Own container (PONU2047891 belongs to IMP-HSA-001) -> full details & permit shown
  const ownReply = answerPortAssistantQuery('حاوية PONU2047891 جاهزة للخروج؟', {
    vessels: INITIAL_VESSELS,
    containers: FULL_CONTAINERS,
    berths: INITIAL_BERTHS,
    currentUser: IMPORTER_HSA,
  });
  assert.equal(ownReply.status, 'found');
  assert.ok(ownReply.answerAr.includes('GO-ADN-2026-8812'));

  // Another company's container (CMAU4512980 belongs to Al-Ruwishan) -> confidential manifest MUST be redacted
  const otherReply = answerPortAssistantQuery('تتبع الحاوية CMAU4512980', {
    vessels: INITIAL_VESSELS,
    containers: FULL_CONTAINERS,
    berths: INITIAL_BERTHS,
    currentUser: IMPORTER_HSA,
  });
  assert.equal(otherReply.status, 'found');
  assert.ok(otherReply.answerAr.includes('محجوبة'));
  assert.equal(otherReply.answerAr.includes('الرويشان'), false);
  assert.equal(otherReply.answerAr.includes('دواجن مجمدة'), false);
});

test('answerPortAssistantQuery detects typos with Did-You-Mean chips and answers honestly on missing records', () => {
  const publicContainers = INITIAL_CONTAINERS.map(sanitizeContainerForPublic);

  // 1-digit typo in ISO container -> Did you mean MSKU9043215?
  const typoContainer = answerPortAssistantQuery('فحص الحاوية MSKU9043216', {
    vessels: INITIAL_VESSELS,
    containers: publicContainers,
    berths: INITIAL_BERTHS,
  });
  assert.equal(typoContainer.status, 'did_you_mean');
  assert.ok(typoContainer.answerAr.includes('غير موجود'));
  assert.ok(
    typoContainer.suggestions.some((s) => s.labelAr.includes('MSKU9043215'))
  );
  assert.equal(/[\u0600-\u06FF]/.test(typoContainer.answerEn), false);

  // Unknown container -> Honest Not Found + live suggestions
  const missingContainer = answerPortAssistantQuery('تتبع الحاوية ZZZZ9999999', {
    vessels: INITIAL_VESSELS,
    containers: publicContainers,
    berths: INITIAL_BERTHS,
  });
  assert.equal(missingContainer.status, 'not_found');
  assert.ok(missingContainer.answerAr.includes('غير موجود'));
  assert.ok(missingContainer.suggestions.length >= 2);
  assert.equal(/[\u0600-\u06FF]/.test(missingContainer.answerEn), false);

  // Non-existent vessel -> Honest Not Found (never fabricates ETA!)
  const missingVessel = answerPortAssistantQuery('فين السفينة تايتانيك', {
    vessels: INITIAL_VESSELS,
    containers: publicContainers,
    berths: INITIAL_BERTHS,
  });
  assert.equal(missingVessel.status, 'not_found');
  assert.ok(missingVessel.answerAr.includes('غير موجودة'));
  assert.ok(missingVessel.suggestions.length >= 2);

  // Unrelated out-of-scope query -> Honest Not Found (never dumps unrelated vessel summary!)
  const outOfScope = answerPortAssistantQuery('ما سعر الذهب في صنعاء اليوم؟', {
    vessels: INITIAL_VESSELS,
    containers: publicContainers,
    berths: INITIAL_BERTHS,
  });
  assert.equal(outOfScope.status, 'not_found');
  assert.ok(outOfScope.answerAr.includes('غير موجودة'));
  assert.ok(outOfScope.suggestions.length >= 3);
  assert.equal(/[\u0600-\u06FF]/.test(outOfScope.answerEn), false);
});

test('answerPortAssistantQuery summarizes berth occupancy from live berth slots', () => {
  const reply = answerPortAssistantQuery(
    'ما هي حالة الأرصفة في محطة عدن للحاويات ACT؟',
    {
      vessels: INITIAL_VESSELS,
      containers: INITIAL_CONTAINERS.map(sanitizeContainerForPublic),
      berths: INITIAL_BERTHS,
    }
  );
  assert.equal(reply.suggestedView, 'berths');
  assert.ok(reply.answerAr.includes('ACT'));
});
