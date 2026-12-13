import {
  BerthSlot,
  RoleProjectedContainer,
  TerminalId,
  UserAccount,
  Vessel,
} from '../types/port';
import { evaluateGateOutEligibility } from './customsGateLogic';
import {
  computeFuzzyScore,
  findBestFuzzyMatches,
  hasFuzzyKeyword,
  levenshteinDistance,
  normalizeCode,
  normalizeText,
  tokenizeNormalized,
} from './fuzzySearch';
import { calculatePortTariff } from './portLogic';
import { translateDomainText } from '../i18n/domainTranslator';

export type GoodsRestrictionLevel = 'prohibited' | 'restricted' | 'permit_required';

export interface RestrictedGoodsItem {
  id: string;
  hsPrefix: string;
  nameAr: string;
  nameEn: string;
  level: GoodsRestrictionLevel;
  authorityAr: string;
  requirementAr: string;
  notesAr: string;
}

export const YEMEN_RESTRICTED_GOODS: RestrictedGoodsItem[] = [
  {
    id: 'rg-1',
    hsPrefix: '9301 – 9306',
    nameAr: 'الأسلحة والذخائر والمواد المتفجرة ومكوناتها',
    nameEn: 'Arms, Ammunition & Explosives',
    level: 'prohibited',
    authorityAr: 'مصلحة الجمارك · وزارة الدفاع والأمن',
    requirementAr: 'محظور استيراده نهائياً للقطاع التجاري والمدني',
    notesAr: 'تُصادر الشحنة فوراً وتُحال للجهات الأمنية المختصة في ميناء عدن.',
  },
  {
    id: 'rg-2',
    hsPrefix: '3102.30',
    nameAr: 'نترات الأمونيوم والأسمدة الكيميائية عالية التركيز (ثنائية الاستخدام)',
    nameEn: 'Ammonium Nitrate & Dual-Use Fertilizers',
    level: 'restricted',
    authorityAr: 'وزارة الزراعة والري · أمن ميناء عدن',
    requirementAr: 'تصريح أمني مسبق وشهادة تحليل مخبري وإشراف تفريغ مباشر',
    notesAr: 'يُمنع تخزينها في ساحات محطة عدن للحاويات لأكثر من 24 ساعة.',
  },
  {
    id: 'rg-3',
    hsPrefix: '8806.10',
    nameAr: 'الطائرات المسيرة (الدرونز) وأجهزة الاتصال اللاسلكي المشفرة',
    nameEn: 'Unmanned Aerial Vehicles (Drones) & Encrypted Radio Gear',
    level: 'restricted',
    authorityAr: 'هيئة الطيران المدني · وزارة الاتصالات',
    requirementAr: 'موافقة خطية مسبقة قبل الشحن من ميناء التصدير',
    notesAr: 'تخضع للفحص الإشعاعي الإلزامي (X-Ray) والمعاينة اليدوية.',
  },
  {
    id: 'rg-4',
    hsPrefix: '3004.90',
    nameAr: 'الأدوية البشرية واللقاحات والمستحضرات الصيدلانية المبردة',
    nameEn: 'Pharmaceuticals, Vaccines & Cold-Chain Medicines',
    level: 'permit_required',
    authorityAr: 'الهيئة العليا للأدوية والمستلزمات الطبية — عدن',
    requirementAr: 'إذن إفراج دوائي + شهادة تسجيل + سجل حرارة التبريد (Data Logger)',
    notesAr: 'تحظى بأولوية التوصيل الكهربائي (Reefer Plug-in) والمسار الجمركي الأخضر.',
  },
  {
    id: 'rg-5',
    hsPrefix: '8504.40 / 8541.43',
    nameAr: 'منظومات الطاقة الشمسية وبطاريات الليثيوم عالية السعة',
    nameEn: 'Solar PV Systems & High-Capacity Lithium Batteries',
    level: 'permit_required',
    authorityAr: 'الهيئة اليمنية للمواصفات والمقاييس وضبط الجودة',
    requirementAr: 'شهادة مطابقة للمواصفات القياسية + بيان نقل مواد خطرة (IMO Class 9 للبطاريات)',
    notesAr: 'تخضع للفحص الفني والتأكد من شروط السلامة الحرارية في الساحة.',
  },
  {
    id: 'rg-6',
    hsPrefix: '0207 / 1001 / 1701',
    nameAr: 'المواد الغذائية المبردة والمجمدة والحبوب والسكريات',
    nameEn: 'Frozen Foods, Grains & Sugar Commodities',
    level: 'permit_required',
    authorityAr: 'الهيئة اليمنية للمواصفات والمقاييس · الحجر الصحي والبيطري',
    requirementAr: 'شهادة صحية وبيطرية + شهادة منشأ مصدقة + صلاحية لا تقل عن 65%',
    notesAr: 'تُفرغ الحبوب السائبة عبر أرصفة ميناء المعلا والمبردات عبر محطة ACT.',
  },
  {
    id: 'rg-7',
    hsPrefix: '2710.19',
    nameAr: 'المشتقات النفطية (ديزل، بنزين، مازوت، غاز مسال LPG)',
    nameEn: 'Petroleum Products & Liquefied Petroleum Gas',
    level: 'restricted',
    authorityAr: 'شركة مصافي عدن · شركة النفط اليمنية',
    requirementAr: 'ترخيص استيراد رسمي وفحص مختبري للجودة قبل التفريغ في ميناء الزيت (البريقة)',
    notesAr: 'تُخصص لها أرصفة ميناء الزيت بالبريقة مع تأمين القاطرة البريقة 4 لمكافحة الحريق.',
  },
  {
    id: 'rg-8',
    hsPrefix: '3808.91',
    nameAr: 'المبيدات الزراعية والمواد الكيميائية السامة المحظورة دولياً',
    nameEn: 'Banned Pesticides & Toxic Hazardous Chemicals',
    level: 'prohibited',
    authorityAr: 'وزارة الزراعة · الهيئة العامة لحماية البيئة',
    requirementAr: 'محظور استيراد الأصناف المدرجة في القائمة السوداء للمبيدات',
    notesAr: 'يُلزم الوكيل الملاحي بإعادة التصدير على نفقته الخاصة في حال المخالفة.',
  },
];

const RESTRICTED_GOODS_SYNONYMS: Record<string, string[]> = {
  'rg-1': ['سلاح', 'اسلحه', 'ذخيره', 'متفجرات', 'مسدس', 'guns', 'weapons', 'arms', 'ammunition', 'explosive'],
  'rg-2': ['سماد', 'اسمده', 'نترات', 'امونيوم', 'كيماوي', 'fertilizer', 'ammonium', 'nitrate', 'chemical'],
  'rg-3': ['درون', 'درونز', 'طائره مسيره', 'طايرات مسيره', 'لاسلكي', 'drone', 'drones', 'uav', 'radio'],
  'rg-4': ['دواء', 'دوا', 'ادويه', 'لقاح', 'انسولين', 'طبيه', 'صيدل', 'medicine', 'drug', 'pharma', 'vaccine'],
  'rg-5': ['شمسي', 'شمسيه', 'الواح', 'طاقه', 'بطاريه', 'بطاريات', 'ليثيوم', 'انفرتر', 'solar', 'panel', 'battery', 'lithium', 'pv'],
  'rg-6': ['غذاء', 'غذائيه', 'اكل', 'دجاج', 'دواجن', 'قمح', 'حبوب', 'سكر', 'ارز', 'مجمد', 'food', 'frozen', 'grain', 'wheat', 'sugar', 'poultry'],
  'rg-7': ['نفط', 'بترول', 'ديزل', 'بنزين', 'مازوت', 'غاز', 'وقود', 'fuel', 'diesel', 'petrol', 'oil', 'lpg', 'gas'],
  'rg-8': ['مبيد', 'مبيدات', 'سموم', 'سامه', 'pesticide', 'toxic', 'banned chemical'],
};

export function filterRestrictedGoods(
  items: RestrictedGoodsItem[],
  query: string,
  levelFilter: GoodsRestrictionLevel | 'all'
): RestrictedGoodsItem[] {
  const qNorm = normalizeText(query);
  return items.filter((item) => {
    if (levelFilter !== 'all' && item.level !== levelFilter) return false;
    if (!qNorm) return true;
    const haystack = normalizeText(
      `${item.hsPrefix} ${item.nameAr} ${item.nameEn} ${item.authorityAr} ${item.requirementAr}`
    );
    return haystack.includes(qNorm);
  });
}

export interface ReeferTelemetryItem {
  containerNo: string;
  vesselName: string;
  terminalNameAr: string;
  yardBay: string;
  setPointC: number;
  actualC: number;
  statusLabelAr: string;
  health: 'optimal' | 'attention' | 'critical';
  powerStatusAr: string;
  customsStatus: string;
  xrayFlagged: boolean;
}

export function buildReeferTelemetry(
  containers: RoleProjectedContainer[]
): ReeferTelemetryItem[] {
  return containers
    .filter((c) => c.cargoType === 'reefer')
    .map((c, idx) => {
      const setPointC = c.temperatureC ?? -18;
      const drift = c.xrayFlagged ? 1.1 : idx % 3 === 0 ? 0.3 : -0.2;
      const actualC = Number((setPointC + drift).toFixed(1));
      const deviation = Math.abs(actualC - setPointC);

      let health: ReeferTelemetryItem['health'] = 'optimal';
      if (c.xrayFlagged || deviation >= 1.0) {
        health = 'critical';
      } else if (setPointC > 0 || c.storageDays >= 5) {
        health = 'attention';
      }

      const powerStatusAr =
        c.currentStage === 'shipped' || c.currentStage === 'transit'
          ? 'تغذية السفينة (Vessel Reefer Grid)'
          : c.currentStage === 'gate_out'
            ? 'مفصول — خرجت عبر البوابة'
            : 'متصل بمأخذ الطاقة (ACT Reefer Rack 440V)';

      const yardBay =
        'isRedactedForPublic' in c && c.isRedactedForPublic
          ? 'محجوب للزوار'
          : 'yardBay' in c
            ? c.yardBay
            : 'ACT-RFR';

      return {
        containerNo: c.containerNo,
        vesselName: c.vesselName,
        terminalNameAr: c.terminalNameAr,
        yardBay,
        setPointC,
        actualC,
        statusLabelAr: c.statusLabelAr,
        health,
        powerStatusAr,
        customsStatus: c.customsStatus,
        xrayFlagged: c.xrayFlagged,
      };
    });
}

export interface AssistantHighlight {
  label: string;
  value: string;
  labelAr: string;
  labelEn: string;
  valueAr: string;
  valueEn: string;
}

export interface AssistantSuggestionChip {
  id: string;
  labelAr: string;
  labelEn: string;
  kind: 'query' | 'track_container' | 'calculate_tariff' | 'navigate_view';
  queryAr?: string;
  queryEn?: string;
  containerNo?: string;
  tariffParams?: {
    size: '20ft' | '40ft';
    cargoType: 'dry' | 'reefer';
    storageDays: number;
  };
  view?: 'portal' | 'sea_map' | 'berths' | 'dashboard';
}

export interface AssistantReply {
  answerAr: string;
  answerEn: string;
  status: 'found' | 'not_found' | 'did_you_mean' | 'info';
  highlights: AssistantHighlight[];
  suggestions: AssistantSuggestionChip[];
  suggestedView?: 'portal' | 'sea_map' | 'berths' | 'dashboard';
  suggestedContainerNo?: string;
}

export interface PortAssistantContext {
  vessels: Vessel[];
  containers: RoleProjectedContainer[];
  berths: BerthSlot[];
  currentUser?: UserAccount | null;
}

// === Helpers ===

function hl(
  labelAr: string,
  valueAr: string,
  labelEn?: string,
  valueEn?: string
): AssistantHighlight {
  return {
    label: labelAr,
    value: valueAr,
    labelAr,
    labelEn: labelEn ?? translateDomainText(labelAr, 'en'),
    valueAr,
    valueEn: valueEn ?? translateDomainText(valueAr, 'en'),
  };
}

function queryChip(
  id: string,
  labelAr: string,
  labelEn: string,
  queryAr = labelAr,
  queryEn = labelEn
): AssistantSuggestionChip {
  return { id, labelAr, labelEn, kind: 'query', queryAr, queryEn };
}

function defaultLiveSuggestions(context: PortAssistantContext): AssistantSuggestionChip[] {
  const sampleContainer =
    context.containers.find((c) => c.containerNo === 'MSKU9043215')?.containerNo ??
    context.containers[0]?.containerNo ??
    'MSKU9043215';
  const sampleVessel =
    context.vessels.find((v) => v.status === 'at_sea')?.name ??
    context.vessels[0]?.name ??
    'MAERSK SHAMSAN';

  return [
    queryChip(
      'sug-vessels',
      'عرض السفن القادمة حالياً',
      'Show inbound vessels now',
      'عرض السفن القادمة حالياً في خليج عدن',
      'Show currently inbound vessels in Gulf of Aden'
    ),
    queryChip(
      'sug-container',
      `فحص حالة الحاوية ${sampleContainer}`,
      `Check container ${sampleContainer}`,
      `فحص حالة الحاوية ${sampleContainer}`,
      `Check status of container ${sampleContainer}`
    ),
    queryChip(
      'sug-tariff',
      'حساب رسوم حاوية 40 قدم مبردة',
      'Estimate 40ft reefer tariff',
      'كم رسوم حاوية 40 قدم مبردة؟',
      'Calculate tariff for a 40ft reefer container'
    ),
    queryChip(
      'sug-prohibited',
      'الاستعلام عن البضائع المحظورة',
      'Check prohibited goods',
      'ما هي البضائع المحظورة والمقيدة في ميناء عدن؟',
      'What goods are prohibited or restricted at Aden Port?'
    ),
    queryChip(
      'sug-vessel-ex',
      `أين وصلت السفينة ${sampleVessel}؟`,
      `Where is ${sampleVessel}?`,
      `أين وصلت السفينة ${sampleVessel}؟`,
      `Where is vessel ${sampleVessel}?`
    ),
  ].slice(0, 4);
}

/**
 * Arabic-to-English phonetic aliases for Port of Aden vessels and shipping lines,
 * allowing colloquial Arabic queries like "فين وصلت باخرة ميرسك" or "سفينة كوسكو".
 */
const ARABIC_VESSEL_ALIASES: [RegExp, string][] = [
  [/ميرسك|مارسك|مرسك|مايرسك/g, ' maersk '],
  [/شمسان/g, ' shamsan '],
  [/صلاله|صلالة/g, ' salalah '],
  [/كوسكو|كاسكو/g, ' cosco '],
  [/ام\s*اس\s*سي|إم\s*إس\s*سي|امسسي/g, ' msc '],
  [/هاباج|هاباغ|هابغ|لويد/g, ' hapag lloyd '],
  [/سي\s*ام\s*ايه|سي\s*ام\s*اي|سي\s*ام\s*ا/g, ' cma cgm '],
  [/باب\s*المندب|المندب/g, ' bab el mandeb '],
  [/سقطري|سقطره|سقطرى/g, ' socotra '],
  [/اكسبريس|اكسبرس/g, ' express '],
  [/بيل|كوتا|مكمور/g, ' pil kota makmur '],
  [/جولدن|القمح|ويت/g, ' golden wheat '],
  [/مصافي|مصفاه|ستار|نجمه/g, ' refinery star '],
  [/السعيد|اسمنت|سمنت/g, ' al said cement '],
  [/هورايزون|اوتو/g, ' horizon auto '],
  [/تريدر|التاجر/g, ' arabian trader '],
  [/جلف\s*غاز|ناقله\s*الغاز|الغاز/g, ' gulf gas carrier '],
  [/الخليج\s*العربي/g, ' arabian gulf '],
  [/البحر\s*الاحمر/g, ' red sea '],
];

const VESSEL_QUERY_STOPWORDS = new Set([
  'فين',
  'وين',
  'اين',
  'متي',
  'كم',
  'باقي',
  'علي',
  'الي',
  'في',
  'من',
  'عن',
  'هل',
  'ايش',
  'وش',
  'شو',
  'ما',
  'هي',
  'هو',
  'وصلت',
  'توصل',
  'وصل',
  'حاله',
  'وضع',
  'موقع',
  'مكان',
  'سفينه',
  'السفينه',
  'باخره',
  'الباخره',
  'ناقله',
  'الناقله',
  'مركب',
  'سفن',
  'السفن',
  'بواخر',
  'البواخر',
  'قادمه',
  'القادمه',
  'راسيه',
  'الراسيه',
  'مغادره',
  'المغادره',
  'حركه',
  'ملاحه',
  'جدول',
  'ميناء',
  'عدن',
  'خليج',
  'بحر',
  'الان',
  'حاليا',
  'اليوم',
  'عرض',
  'جميع',
  'كل',
  'what',
  'which',
  'how',
  'many',
  'where',
  'is',
  'are',
  'the',
  'vessel',
  'vessels',
  'ship',
  'ships',
  'boat',
  'tanker',
  'status',
  'eta',
  'location',
  'of',
  'at',
  'in',
  'to',
  'for',
  'about',
  'show',
  'list',
  'all',
  'track',
  'find',
  'check',
  'port',
  'aden',
  'gulf',
  'sea',
  'now',
  'currently',
  'active',
  'arriving',
  'inbound',
  'outbound',
  'berthed',
  'departed',
  'traffic',
  'schedule',
  'radar',
  'vts',
]);

function expandVesselAliases(normQuery: string): string {
  let expanded = ` ${normQuery} `;
  for (const [re, rep] of ARABIC_VESSEL_ALIASES) {
    expanded = expanded.replace(re, rep);
  }
  return expanded.replace(/\s+/g, ' ').trim();
}

function getVesselStatusLabels(status: Vessel['status']): { ar: string; en: string } {
  switch (status) {
    case 'at_sea':
      return { ar: 'قادمة في البحر', en: 'Inbound at Sea' };
    case 'berthed':
      return { ar: 'راسية على الرصيف', en: 'Berthed at Quay' };
    case 'anchorage':
      return { ar: 'في منطقة المخطاف', en: 'At Anchorage' };
    case 'departed':
      return { ar: 'غادرت الميناء', en: 'Departed Port' };
  }
}

function isContainerConfidentialForUser(
  container: RoleProjectedContainer,
  currentUser?: UserAccount | null
): boolean {
  if ('isRedactedForPublic' in container && container.isRedactedForPublic) {
    return false;
  }
  // If caller did not pass currentUser, trust server/caller pre-projection
  if (currentUser === undefined) {
    return true;
  }
  // Explicitly unauthenticated visitor
  if (currentUser === null) {
    return false;
  }
  if (currentUser.role === 'port_admin' || currentUser.role === 'customs_officer') {
    return true;
  }
  if (currentUser.role === 'importer') {
    return 'importerId' in container && container.importerId === currentUser.importerId;
  }
  if (currentUser.role === 'shipping_agent') {
    return 'agencyId' in container && container.agencyId === currentUser.agencyId;
  }
  return false;
}

function buildContainerReply(
  found: RoleProjectedContainer,
  context: PortAssistantContext,
  asksReadiness: boolean
): AssistantReply {
  const canViewFull = isContainerConfidentialForUser(found, context.currentUser);
  const storageDays = Math.max(1, found.storageDays);
  const tariff = calculatePortTariff({
    size: found.size,
    cargoType: found.cargoType,
    storageDays,
    includeXrayInspection: true,
    exchangeRateYer: 1650,
  });

  const terminalEn = translateDomainText(found.terminalNameAr, 'en');
  const statusEn = translateDomainText(found.statusLabelAr, 'en');

  const tariffChip: AssistantSuggestionChip = {
    id: `calc-${found.containerNo}`,
    labelAr: `حساب الرسوم لهذه الحاوية (${found.size})`,
    labelEn: `Calculate tariff for ${found.containerNo}`,
    kind: 'calculate_tariff',
    tariffParams: {
      size: found.size,
      cargoType: found.cargoType,
      storageDays,
    },
  };

  const trackChip: AssistantSuggestionChip = {
    id: `track-${found.containerNo}`,
    labelAr: 'الانتقال إلى تتبع الشحنة',
    labelEn: 'Go to shipment tracking',
    kind: 'track_container',
    containerNo: found.containerNo,
  };

  const vesselChip = queryChip(
    `vessel-${found.vesselName}`,
    `متابعة السفينة ${found.vesselName}`,
    `Track vessel ${found.vesselName}`,
    `أين وصلت السفينة ${found.vesselName}؟`,
    `Where is vessel ${found.vesselName}?`
  );

  // Full authorized view
  if (canViewFull && !found.isRedactedForPublic) {
    const eligibility = evaluateGateOutEligibility(found);
    const readinessAr = eligibility.eligible
      ? found.gateOutPermitNo
        ? `نعم، الحاوية مؤهلة ومفسوحة جمركياً ومسددة الرسوم، وصدر لها تصريح الخروج ${found.gateOutPermitNo}.`
        : 'نعم، الحاوية مفسوحة جمركياً ومسددة الرسوم وجاهزة لإصدار تصريح الخروج.'
      : `ليست جاهزة للخروج بعد — السبب: ${eligibility.blockingReasonAr}.`;

    const readinessEn = eligibility.eligible
      ? found.gateOutPermitNo
        ? `Yes, it is customs cleared, port fees are settled, and Gate-Out permit ${found.gateOutPermitNo} is issued.`
        : 'Yes, it is customs cleared and port fees are settled — eligible for Gate-Out issuance.'
      : `Not ready for Gate-Out yet — blocker: ${eligibility.blockingReasonEn}.`;

    const answerAr = asksReadiness
      ? `الحاوية ${found.containerNo} (${found.specType}) على متن ${found.vesselName}: ${readinessAr} الحالة الحالية: "${found.statusLabelAr}".`
      : `الحاوية ${found.containerNo} (${found.specType}) على متن ${found.vesselName} — المستورد: ${found.importerNameAr}، البند الجمركي HS ${found.hsCode}، الوصف: ${found.cargoManifestAr}. الحالة: ${found.statusLabelAr}. ${readinessAr}`;

    const answerEn = asksReadiness
      ? `Container ${found.containerNo} (${found.specType}) aboard ${found.vesselName}: ${readinessEn} Current status: "${statusEn}".`
      : `Container ${found.containerNo} (${found.specType}) aboard ${found.vesselName} — Importer: ${translateDomainText(found.importerNameAr, 'en')}, HS Code ${found.hsCode}, Cargo: ${translateDomainText(found.cargoManifestAr, 'en')}. Status: ${statusEn}. ${readinessEn}`;

    const highlights: AssistantHighlight[] = [
      hl(
        'السفينة / المحطة',
        `${found.vesselName} · ${found.terminalNameAr}`,
        'Vessel / Terminal',
        `${found.vesselName} · ${terminalEn}`
      ),
      hl(
        'أهلية الخروج (Gate-Out)',
        eligibility.eligible
          ? found.gateOutPermitNo
            ? `جاهزة (${found.gateOutPermitNo})`
            : 'جاهزة للإصدار'
          : eligibility.blockingReasonAr ?? 'قيد الاستكمال',
        'Gate-Out Readiness',
        eligibility.eligible
          ? found.gateOutPermitNo
            ? `Authorized (${found.gateOutPermitNo})`
            : 'Eligible for Issuance'
          : eligibility.blockingReasonEn ?? 'Pending'
      ),
      hl(
        'الرسوم المقدّرة',
        `$${tariff.totalUsd.toFixed(2)} (${tariff.totalYer.toLocaleString('en-US')} ر.ي)`,
        'Estimated Port Tariff',
        `$${tariff.totalUsd.toFixed(2)} (${tariff.totalYer.toLocaleString('en-US')} YER)`
      ),
    ];

    if (found.inspectorNoteAr) {
      highlights.push(
        hl(
          'ملاحظة المفتش الجمركي',
          found.inspectorNoteAr,
          'Inspector Note',
          translateDomainText(found.inspectorNoteAr, 'en')
        )
      );
    }

    const suggestions: AssistantSuggestionChip[] = [
      tariffChip,
      trackChip,
      vesselChip,
    ];
    if (!asksReadiness) {
      suggestions.splice(
        2,
        0,
        queryChip(
          `ready-${found.containerNo}`,
          `هل الحاوية ${found.containerNo} جاهزة للخروج؟`,
          `Is ${found.containerNo} ready for Gate-Out?`
        )
      );
    }

    return {
      answerAr,
      answerEn,
      status: 'found',
      highlights,
      suggestions: suggestions.slice(0, 4),
      suggestedView: 'portal',
      suggestedContainerNo: found.containerNo,
    };
  }

  // Public or role-restricted container view (strict privacy preservation)
  const rolePrivacyAr =
    context.currentUser?.role === 'importer'
      ? 'بيانات المانيفست والمستورد والرسوم التفصيلية محجوبة تلقائياً لأن هذه الحاوية لا تتبع حسابك التجاري'
      : 'بيانات المانيفست والمستورد محجوبة تلقائياً وفق صلاحية الدور الحالي';
  const rolePrivacyEn =
    context.currentUser?.role === 'importer'
      ? 'Confidential manifest, importer, and billing details are automatically restricted because this container does not belong to your importer account.'
      : 'Confidential manifest and importer details are automatically restricted for your current access level.';

  const publicReadinessAr =
    found.customsStatus === 'gate_out_issued'
      ? 'صدر تصريح الخروج التشغيلي.'
      : found.xrayFlagged
        ? 'الحاوية محالة حالياً للفحص بالأشعة (X-Ray) ولم تُفسح بعد.'
        : found.physicalInspectionRequired || found.customsStatus === 'physical_inspection'
          ? 'الحاوية قيد المعاينة الفعلية الميدانية حالياً.'
          : found.customsStatus === 'cleared'
            ? 'الوضع الجمركي مفسوح — يرجى التحقق من سداد الرسوم من لوحة المستورد المعتمد.'
            : 'الحاوية لم تستكمل بعد مراحل التخليص الجمركي.';

  const publicReadinessEn =
    found.customsStatus === 'gate_out_issued'
      ? 'Operational Gate-Out permit has been issued.'
      : found.xrayFlagged
        ? 'Currently flagged for X-Ray inspection and not cleared for exit.'
        : found.physicalInspectionRequired || found.customsStatus === 'physical_inspection'
          ? 'Currently under field physical customs inspection.'
          : found.customsStatus === 'cleared'
            ? 'Customs cleared — please verify fee settlement from the authorized importer dashboard.'
            : 'Customs clearance stages are still pending.';

  const answerAr = asksReadiness
    ? `الحاوية ${found.containerNo} مسجلة على متن السفينة ${found.vesselName} ضمن ${found.terminalNameAr}. ${publicReadinessAr} (${rolePrivacyAr}).`
    : `الحاوية ${found.containerNo} مسجلة على متن السفينة ${found.vesselName} ضمن ${found.terminalNameAr} وحالتها التشغيلية الحالية: "${found.statusLabelAr}". (${rolePrivacyAr}).`;

  const answerEn = asksReadiness
    ? `Container ${found.containerNo} is registered aboard ${found.vesselName} at ${terminalEn}. ${publicReadinessEn} (${rolePrivacyEn})`
    : `Container ${found.containerNo} is registered aboard ${found.vesselName} at ${terminalEn}. Current operational status: "${statusEn}". (${rolePrivacyEn})`;

  return {
    answerAr,
    answerEn,
    status: 'found',
    highlights: [
      hl(
        'السفينة / المحطة',
        `${found.vesselName} · ${found.terminalNameAr}`,
        'Vessel / Terminal',
        `${found.vesselName} · ${terminalEn}`
      ),
      hl(
        'الوزن القائم',
        `${found.grossWeightKg.toLocaleString('en-US')} kg`,
        'Gross Weight',
        `${found.grossWeightKg.toLocaleString('en-US')} kg`
      ),
      hl(
        'الرسوم المقدّرة',
        `$${tariff.totalUsd.toFixed(2)} (${tariff.totalYer.toLocaleString('en-US')} ر.ي)`,
        'Estimated Port Tariff',
        `$${tariff.totalUsd.toFixed(2)} (${tariff.totalYer.toLocaleString('en-US')} YER)`
      ),
    ],
    suggestions: [tariffChip, trackChip, vesselChip],
    suggestedView: 'portal',
    suggestedContainerNo: found.containerNo,
  };
}

function buildVesselReply(
  vessel: Vessel,
  relatedVessels: Vessel[],
  context: PortAssistantContext
): AssistantReply {
  const statusLabels = getVesselStatusLabels(vessel.status);
  const locationEn = translateDomainText(vessel.currentLocationAr, 'en');
  const berthEn = translateDomainText(vessel.berthLabelAr, 'en');
  const cargoEn = translateDomainText(vessel.cargoSummaryAr, 'en');
  const originEn = translateDomainText(vessel.originPortAr, 'en');

  const etaHours =
    vessel.status === 'at_sea' && vessel.speedKnots > 0
      ? Math.max(1, Math.round(vessel.distanceRemainingNm / vessel.speedKnots))
      : null;

  const etaPhraseAr =
    vessel.status === 'at_sea'
      ? `تبعد حالياً ${Math.round(vessel.distanceRemainingNm)} ميل بحري عن عدن (الوصول المقدر خلال ~${etaHours} ساعة بسرعة ${vessel.speedKnots} عقدة).`
      : vessel.status === 'berthed'
        ? `راسية حالياً في ${vessel.berthLabelAr} (${vessel.currentLocationAr}).`
        : vessel.status === 'anchorage'
          ? `تنتظر حالياً في منطقة المخطاف (${vessel.currentLocationAr}).`
          : `غادرت الميناء (${vessel.currentLocationAr}).`;

  const etaPhraseEn =
    vessel.status === 'at_sea'
      ? `Currently ${Math.round(vessel.distanceRemainingNm)} NM from Aden (ETA ~${etaHours}h at ${vessel.speedKnots} knots).`
      : vessel.status === 'berthed'
        ? `Currently berthed at ${berthEn} (${locationEn}).`
        : vessel.status === 'anchorage'
          ? `Currently waiting at anchorage (${locationEn}).`
          : `Departed port (${locationEn}).`;

  const otherMatchesAr =
    relatedVessels.length > 0
      ? ` (توجد أيضاً: ${relatedVessels.map((v) => v.name).join('، ')}).`
      : '';
  const otherMatchesEn =
    relatedVessels.length > 0
      ? ` (Also in Aden records: ${relatedVessels.map((v) => v.name).join(', ')}).`
      : '';

  const vesselContainers = context.containers.filter((c) => c.vesselId === vessel.id);

  const suggestions: AssistantSuggestionChip[] = [
    {
      id: `map-${vessel.id}`,
      labelAr: 'فتح الخريطة البحرية الحية',
      labelEn: 'Open Live Sea Map',
      kind: 'navigate_view',
      view: 'sea_map',
    },
  ];

  if (vesselContainers.length > 0) {
    const firstC = vesselContainers[0];
    suggestions.push(
      queryChip(
        `vc-${firstC.containerNo}`,
        `فحص الحاوية ${firstC.containerNo} على متنها`,
        `Check container ${firstC.containerNo} aboard`,
        `فحص حالة الحاوية ${firstC.containerNo}`,
        `Check status of container ${firstC.containerNo}`
      )
    );
  }

  for (const rel of relatedVessels.slice(0, 2)) {
    suggestions.push(
      queryChip(
        `rel-${rel.id}`,
        `أين السفينة ${rel.name}؟`,
        `Where is ${rel.name}?`
      )
    );
  }

  if (suggestions.length < 3) {
    suggestions.push(
      queryChip(
        'all-inbound',
        'عرض جميع السفن القادمة',
        'Show all inbound vessels',
        'عرض السفن القادمة حالياً',
        'Show all currently inbound vessels'
      )
    );
  }

  return {
    answerAr: `السفينة ${vessel.name} (${vessel.imo} — ${vessel.shippingLine}) في حالة "${statusLabels.ar}". ${etaPhraseAr} الحمولة: ${vessel.cargoSummaryAr}.${otherMatchesAr}`,
    answerEn: `Vessel ${vessel.name} (${vessel.imo} — ${vessel.shippingLine}) is currently "${statusLabels.en}". ${etaPhraseEn} Cargo: ${cargoEn}.${otherMatchesEn}`,
    status: 'found',
    highlights: [
      hl('الموقع والرصيف', vessel.berthLabelAr, 'Berth / Location', berthEn),
      hl('ميناء القدوم', vessel.originPortAr, 'Origin Port', originEn),
      hl(
        'السعة / الغاطس',
        `${vessel.teuOrCapacityLabel} · ${vessel.draftMeters}m`,
        'Capacity / Draft',
        `${translateDomainText(vessel.teuOrCapacityLabel, 'en')} · ${vessel.draftMeters}m`
      ),
      hl(
        'الحاويات المسجلة عليها',
        `${vesselContainers.length} حاوية`,
        'Tracked Containers Aboard',
        `${vesselContainers.length} container(s)`
      ),
    ],
    suggestions: suggestions.slice(0, 4),
    suggestedView: 'sea_map',
  };
}

function detectTerminalIntent(normQuery: string, tokens: string[]): TerminalId | null {
  const hits: TerminalId[] = [];
  if (hasFuzzyKeyword(normQuery, tokens, ['كالتكس', 'caltex', 'act', 'محطه عدن للحاويات'])) {
    hits.push('act');
  }
  if (hasFuzzyKeyword(normQuery, tokens, ['المعلا', 'معلا', 'maalla', "ma'alla", 'صوامع'])) {
    hits.push('maalla');
  }
  if (hasFuzzyKeyword(normQuery, tokens, ['البريقه', 'ميناء الزيت', 'الزيت', 'buraika', 'oil harbor'])) {
    hits.push('oil_harbor');
  }
  if (hasFuzzyKeyword(normQuery, tokens, ['المخطاف', 'مخطاف', 'anchorage'])) {
    hits.push('anchorage');
  }
  // If user asks about multiple terminals together (e.g., "ACT and Ma'alla"), return port-wide summary
  return hits.length === 1 ? hits[0] : null;
}

/**
 * Resilient, fuzzy-matching, dialect-aware, strictly data-grounded Aden Port Smart Assistant.
 * Operates 100% locally/offline against live application state with zero external API dependency.
 */
export function answerPortAssistantQuery(
  rawQuery: string,
  context: PortAssistantContext
): AssistantReply {
  const q = rawQuery.trim();
  const norm = normalizeText(q);
  const tokens = tokenizeNormalized(q);

  if (!norm) {
    return {
      answerAr:
        'مرحباً بك! اكتب سؤالك باللغة العربية أو الإنجليزية أو باللهجة اليومية عن أي سفينة، حاوية، رسوم، أو بضائع محظورة في ميناء عدن.',
      answerEn:
        'Welcome! Ask in Arabic or English about any vessel, ISO container, berth occupancy, port tariff, or prohibited goods at the Port of Aden.',
      status: 'info',
      highlights: [],
      suggestions: defaultLiveSuggestions(context),
    };
  }

  const asksReadiness = hasFuzzyKeyword(norm, tokens, [
    'جاهز',
    'جاهزه',
    'خروج',
    'تصريح',
    'بوابه',
    'تخرج',
    'اطلع',
    'مفسوح',
    'تخليص',
    'مسدد',
    'ready',
    'gate',
    'exit',
    'permit',
    'cleared',
    'release',
    'eligible',
  ]);

  // -------------------------------------------------------------------------
  // 1. Gate-Out Permit, Bill of Lading, or ISO 6346 Container Lookup (Exact + Fuzzy Typo)
  // -------------------------------------------------------------------------
  const permitMatch = q.toUpperCase().match(/GO-ADN-\d{4}-[A-Z0-9]{3,6}/);
  if (permitMatch) {
    const permitCode = permitMatch[0];
    const found = context.containers.find(
      (c) => !c.isRedactedForPublic && c.gateOutPermitNo?.toUpperCase() === permitCode
    );
    if (found) {
      return buildContainerReply(found, context, true);
    }
    return {
      answerAr: `عذراً، تصريح الخروج "${permitCode}" غير موجود أو غير متاح ضمن صلاحيتك الحالية في سجلات ميناء عدن.`,
      answerEn: `Sorry, Gate-Out permit "${permitCode}" was not found or is not accessible under your current role in Port of Aden records.`,
      status: 'not_found',
      highlights: [
        hl(
          'إجمالي الحاويات المسجلة',
          String(context.containers.length),
          'Registered Containers',
          String(context.containers.length)
        ),
      ],
      suggestions: defaultLiveSuggestions(context),
    };
  }

  const blMatch = q.toUpperCase().match(/BL-[A-Z]{2,4}-\d{4}-\d{3,5}/);
  if (blMatch) {
    const blCode = blMatch[0];
    const found = context.containers.find(
      (c) => c.billOfLading.toUpperCase() === blCode
    );
    if (found) {
      return buildContainerReply(found, context, asksReadiness);
    }
    return {
      answerAr: `عذراً، بوليصة الشحن "${blCode}" غير موجودة حالياً في سجلات ميناء عدن.`,
      answerEn: `Sorry, Bill of Lading "${blCode}" was not found in current Port of Aden records.`,
      status: 'not_found',
      highlights: [],
      suggestions: defaultLiveSuggestions(context),
    };
  }

  // Messy ISO container detection: e.g. "msku 9043215", "MSKU-9043215", "msku9043216", "msku904321"
  const messyIsoMatch = q.toUpperCase().match(/\b([A-Z]{3,4})[\s\-_]*(\d{5,8})\b/);
  if (messyIsoMatch) {
    const compactCode = normalizeCode(`${messyIsoMatch[1]}${messyIsoMatch[2]}`);
    const exact = context.containers.find(
      (c) => normalizeCode(c.containerNo) === compactCode
    );
    if (exact) {
      return buildContainerReply(exact, context, asksReadiness);
    }

    // Typo detection (Levenshtein distance <= 2 against live container numbers)
    const nearContainers = context.containers
      .map((c) => ({
        container: c,
        dist: levenshteinDistance(compactCode, normalizeCode(c.containerNo)),
      }))
      .filter((x) => x.dist <= 2)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 3);

    if (nearContainers.length > 0) {
      const closest = nearContainers[0].container;
      const didYouMeanChips: AssistantSuggestionChip[] = nearContainers.map(
        ({ container }) =>
          queryChip(
            `dym-${container.containerNo}`,
            `هل تقصد الحاوية ${container.containerNo}؟`,
            `Did you mean ${container.containerNo}?`,
            asksReadiness
              ? `هل الحاوية ${container.containerNo} جاهزة للخروج؟`
              : `فحص حالة الحاوية ${container.containerNo}`,
            asksReadiness
              ? `Is container ${container.containerNo} ready for Gate-Out?`
              : `Check status of container ${container.containerNo}`
          )
      );
      didYouMeanChips.push(
        queryChip(
          'dym-vessels',
          'عرض السفن القادمة حالياً',
          'Show inbound vessels now'
        )
      );

      return {
        answerAr: `عذراً، رقم الحاوية ${compactCode} غير موجود حالياً في سجلات ميناء عدن. هل تقصد الحاوية ${closest.containerNo}؟`,
        answerEn: `Sorry, container ${compactCode} was not found in current Port of Aden records. Did you mean container ${closest.containerNo}?`,
        status: 'did_you_mean',
        highlights: [
          hl(
            'أقرب رقم مطابق',
            `${closest.containerNo} (${closest.vesselName})`,
            'Closest Match',
            `${closest.containerNo} (${closest.vesselName})`
          ),
          hl(
            'إجمالي الحاويات المسجلة',
            String(context.containers.length),
            'Total Registered Containers',
            String(context.containers.length)
          ),
        ],
        suggestions: didYouMeanChips.slice(0, 4),
      };
    }

    const sampleContainers = context.containers.slice(0, 2);
    return {
      answerAr: `عذراً، رقم الحاوية ${compactCode} غير موجود حالياً في سجلات ميناء عدن. تأكد من رقم ISO 6346 أو اختر أحد الأمثلة المتوفرة أدناه.`,
      answerEn: `Sorry, container number ${compactCode} is not found in current Port of Aden records. Please verify the ISO 6346 code or try one of the live records below.`,
      status: 'not_found',
      highlights: [
        hl(
          'إجمالي الحاويات المسجلة',
          String(context.containers.length),
          'Total Registered Containers',
          String(context.containers.length)
        ),
      ],
      suggestions: [
        ...sampleContainers.map((c) =>
          queryChip(
            `nf-c-${c.containerNo}`,
            `فحص حالة الحاوية ${c.containerNo}`,
            `Check container ${c.containerNo}`
          )
        ),
        queryChip('nf-vessels', 'عرض السفن القادمة حالياً', 'Show inbound vessels now'),
        queryChip('nf-tariff', 'حساب رسوم حاوية 40 قدم', 'Calculate 40ft container tariff'),
      ].slice(0, 4),
    };
  }

  // -------------------------------------------------------------------------
  // 2. IMO Vessel Number Lookup (Exact + Fuzzy Typo)
  // -------------------------------------------------------------------------
  const imoExplicit = q.toUpperCase().match(/\bIMO[\s\-]*(\d{6,8})\b/);
  const bareSevenDigit = !imoExplicit ? norm.match(/\b(\d{7})\b/) : null;
  const imoDigits = imoExplicit?.[1] ?? bareSevenDigit?.[1] ?? null;
  if (imoDigits) {
    const exactVessel = context.vessels.find(
      (v) => v.imo.replace(/\D/g, '') === imoDigits
    );
    if (exactVessel) {
      return buildVesselReply(exactVessel, [], context);
    }

    const nearVessels = context.vessels
      .map((v) => ({
        vessel: v,
        dist: levenshteinDistance(imoDigits, v.imo.replace(/\D/g, '')),
      }))
      .filter((x) => x.dist <= 2)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 2);

    if (nearVessels.length > 0) {
      const closest = nearVessels[0].vessel;
      return {
        answerAr: `عذراً، رقم السفينة IMO ${imoDigits} غير موجود في سجلات ميناء عدن. هل تقصد السفينة ${closest.name} (${closest.imo})؟`,
        answerEn: `Sorry, IMO ${imoDigits} was not found in Port of Aden records. Did you mean ${closest.name} (${closest.imo})?`,
        status: 'did_you_mean',
        highlights: [
          hl('أقرب سفينة مطابقة', `${closest.name} · ${closest.imo}`, 'Closest Vessel', `${closest.name} · ${closest.imo}`),
        ],
        suggestions: [
          ...nearVessels.map(({ vessel }) =>
            queryChip(
              `dym-imo-${vessel.id}`,
              `هل تقصد ${vessel.name} (${vessel.imo})؟`,
              `Did you mean ${vessel.name} (${vessel.imo})?`,
              `أين وصلت السفينة ${vessel.name}؟`,
              `Where is vessel ${vessel.name}?`
            )
          ),
          queryChip('dym-imo-all', 'عرض السفن القادمة حالياً', 'Show inbound vessels now'),
        ].slice(0, 4),
      };
    }

    return {
      answerAr: `عذراً، رقم السفينة IMO ${imoDigits} غير موجود حالياً في سجلات ميناء عدن.`,
      answerEn: `Sorry, vessel IMO ${imoDigits} is not found in current Port of Aden records.`,
      status: 'not_found',
      highlights: [],
      suggestions: defaultLiveSuggestions(context),
    };
  }

  // -------------------------------------------------------------------------
  // 3. HS Code Lookup (e.g. 8504.40, 0207, 3004)
  // -------------------------------------------------------------------------
  const hsMatch = norm.match(/\b(\d{4}(?:\.\d{2})?)\b/);
  const hsCandidate = hsMatch?.[1];
  const isYear =
    hsCandidate &&
    hsCandidate.length === 4 &&
    Number(hsCandidate) >= 2020 &&
    Number(hsCandidate) <= 2035;
  const mentionsHs = hasFuzzyKeyword(norm, tokens, ['hs', 'بند', 'رمز جمركي', 'تعرفه جمركيه']);
  if (hsCandidate && !isYear && (hsCandidate.includes('.') || mentionsHs)) {
    const hsPrefix4 = hsCandidate.slice(0, 4);
    const matchingRules = YEMEN_RESTRICTED_GOODS.filter((g) =>
      g.hsPrefix.includes(hsPrefix4)
    );
    const matchingContainers = context.containers.filter(
      (c) =>
        isContainerConfidentialForUser(c, context.currentUser) &&
        !c.isRedactedForPublic &&
        c.hsCode.startsWith(hsPrefix4)
    );

    if (matchingRules.length > 0 || matchingContainers.length > 0) {
      const highlights: AssistantHighlight[] = [];
      for (const r of matchingRules.slice(0, 2)) {
        highlights.push(
          hl(
            `HS ${r.hsPrefix} — ${r.nameAr}`,
            r.requirementAr,
            `HS ${r.hsPrefix} — ${r.nameEn}`,
            translateDomainText(r.requirementAr, 'en')
          )
        );
      }
      for (const c of matchingContainers.slice(0, 2)) {
        highlights.push(
          hl(
            `الحاوية ${c.containerNo}`,
            c.statusLabelAr,
            `Container ${c.containerNo}`,
            translateDomainText(c.statusLabelAr, 'en')
          )
        );
      }

      return {
        answerAr: `نتائج البند الجمركي HS ${hsCandidate} في منظومة ميناء عدن: عُثر على ${matchingRules.length} ضابط جمركي و${matchingContainers.length} حاوية مطابقة ضمن صلاحيتك.`,
        answerEn: `HS Code ${hsCandidate} lookup in Aden Port records: found ${matchingRules.length} customs guideline(s) and ${matchingContainers.length} matching container(s) within your role scope.`,
        status: 'found',
        highlights,
        suggestions: [
          ...matchingContainers.slice(0, 2).map((c) =>
            queryChip(
              `hs-c-${c.containerNo}`,
              `تفاصيل الحاوية ${c.containerNo}`,
              `Details for ${c.containerNo}`,
              `فحص حالة الحاوية ${c.containerNo}`,
              `Check status of container ${c.containerNo}`
            )
          ),
          queryChip('hs-all-rules', 'عرض جميع البضائع المحظورة والمقيدة', 'View all prohibited & restricted goods'),
          queryChip('hs-tariff', 'حساب رسوم التعرفة المينائية', 'Calculate port tariff fees'),
        ].slice(0, 4),
        suggestedView: 'portal',
      };
    }

    return {
      answerAr: `عذراً، البند الجمركي HS ${hsCandidate} غير مدرج ضمن قائمة الأصناف المقيدة أو الحاويات المتاحة لصلاحيتك حالياً في ميناء عدن.`,
      answerEn: `Sorry, HS Code ${hsCandidate} was not found in the Aden Port restricted goods directory or containers accessible to your role.`,
      status: 'not_found',
      highlights: [],
      suggestions: [
        queryChip('hs-nf-solar', 'استعلام الطاقة الشمسية (HS 8504.40)', 'Solar PV rules (HS 8504.40)'),
        queryChip('hs-nf-meds', 'استعلام الأدوية المبردة (HS 3004.90)', 'Cold-chain medicines (HS 3004.90)'),
        queryChip('hs-nf-prohib', 'الاستعلام عن البضائع المحظورة', 'Check prohibited goods'),
      ],
    };
  }

  // -------------------------------------------------------------------------
  // 4. Specific Vessel Name Lookup (Arabic Phonetics + Fuzzy English)
  // -------------------------------------------------------------------------
  const expandedForVessel = expandVesselAliases(norm);
  const meaningfulVesselTokens = tokenizeNormalized(expandedForVessel).filter(
    (tok) => tok.length >= 2 && !VESSEL_QUERY_STOPWORDS.has(tok)
  );
  const explicitlyAsksAboutVessel = hasFuzzyKeyword(norm, tokens, [
    'باخره',
    'سفينه',
    'ناقله',
    'فين وصلت',
    'وين وصلت',
    'اين وصلت',
    'متي توصل',
    'vessel',
    'ship',
    'tanker',
  ]);

  const terminalMentioned = detectTerminalIntent(norm, tokens);
  const isTariffQuery = hasFuzzyKeyword(norm, tokens, [
    'رسوم',
    'تعرف',
    'ارضيات',
    'تخزين',
    'تكلف',
    'يكلف',
    'بكم',
    'حساب',
    'فاتور',
    'tariff',
    'fee',
    'fees',
    'cost',
    'price',
    'demurrage',
    'storage',
    'charge',
    'calculate',
  ]);
  const isProhibitedQuery = hasFuzzyKeyword(norm, tokens, [
    'محظور',
    'ممنوع',
    'مقيد',
    'بضايع',
    'بضائع',
    'استيراد',
    'مسموح',
    'ادويه',
    'دواء',
    'شمسي',
    'بطاري',
    'درون',
    'اسلح',
    'مبيد',
    'اسمده',
    'prohibit',
    'restrict',
    'banned',
    'illegal',
    'solar',
    'lithium',
    'medicine',
    'pharma',
    'drone',
    'weapon',
    'pesticide',
    'fertilizer',
    'permit',
    'import',
  ]);

  const isReeferQuery = hasFuzzyKeyword(norm, tokens, [
    'مبرد',
    'مبرده',
    'تبريد',
    'حرار',
    'ثلاج',
    'ريفر',
    'reefer',
    'cold',
    'temperature',
    'chill',
    'frozen',
  ]);
  const isBerthQuery =
    terminalMentioned !== null ||
    hasFuzzyKeyword(norm, tokens, [
      'رصيف',
      'ارصف',
      'ارصفه',
      'محط',
      'فاضي',
      'شاغر',
      'متاح',
      'مشغول',
      'berth',
      'quay',
      'terminal',
      'occupan',
    ]);

  // Run vessel fuzzy matching when we have meaningful name tokens and it's not a tariff, prohibited, reefer, or berth query
  if (
    meaningfulVesselTokens.length > 0 &&
    !isTariffQuery &&
    !isProhibitedQuery &&
    !isBerthQuery &&
    !isReeferQuery
  ) {
    const cleanedVesselQuery = meaningfulVesselTokens.join(' ');
    const vesselMatches = findBestFuzzyMatches(
      cleanedVesselQuery,
      context.vessels,
      (v) => [v.name, v.shippingLine, `${v.name} ${v.shippingLine}`],
      0.46,
      4
    );

    if (vesselMatches.length > 0 && vesselMatches[0].score >= 0.72) {
      const primary = vesselMatches[0].item;
      const related = vesselMatches
        .slice(1)
        .filter((m) => m.score >= 0.72)
        .map((m) => m.item);
      return buildVesselReply(primary, related, context);
    }

    if (
      vesselMatches.length > 0 &&
      (explicitlyAsksAboutVessel || vesselMatches[0].score >= 0.56)
    ) {
      const closest = vesselMatches[0].item;
      return {
        answerAr: `عذراً، لم أجد مطابقة تامة لاسم السفينة المطلوب في سجلات ميناء عدن. هل تقصد السفينة ${closest.name} (${closest.imo})؟`,
        answerEn: `Sorry, I couldn't find an exact match for that vessel name in Port of Aden records. Did you mean ${closest.name} (${closest.imo})?`,
        status: 'did_you_mean',
        highlights: vesselMatches.slice(0, 2).map((m) =>
          hl(
            m.item.name,
            `${getVesselStatusLabels(m.item.status).ar} · ${m.item.berthLabelAr}`,
            m.item.name,
            `${getVesselStatusLabels(m.item.status).en} · ${translateDomainText(m.item.berthLabelAr, 'en')}`
          )
        ),
        suggestions: [
          ...vesselMatches.slice(0, 2).map((m) =>
            queryChip(
              `dym-v-${m.item.id}`,
              `هل تقصد السفينة ${m.item.name}؟`,
              `Did you mean ${m.item.name}?`,
              `أين وصلت السفينة ${m.item.name}؟`,
              `Where is vessel ${m.item.name}?`
            )
          ),
          queryChip('dym-v-all', 'عرض السفن القادمة حالياً', 'Show inbound vessels now'),
        ].slice(0, 4),
        suggestedView: 'sea_map',
      };
    }

    // User specifically asked about a named vessel that does NOT exist (e.g., "فين السفينة تايتانيك")
    const asksGenericFleet = hasFuzzyKeyword(norm, tokens, [
      'جميع',
      'كل',
      'قادم',
      'جاي',
      'راسي',
      'مغادر',
      'حركه',
      'ملاحه',
      'جدول',
      'all',
      'list',
      'inbound',
      'arriving',
      'berthed',
      'departed',
      'traffic',
      'schedule',
      'active',
    ]);
    if (explicitlyAsksAboutVessel && !asksGenericFleet && !terminalMentioned) {
      const liveVessels = context.vessels
        .filter((v) => v.status === 'at_sea' || v.status === 'berthed')
        .slice(0, 3);
      return {
        answerAr: `عذراً، السفينة المطلوبة غير موجودة حالياً في سجلات ميناء عدن. يمكنك اختيار إحدى السفن النشطة حالياً أدناه أو استعراض جدول السفن القادمة.`,
        answerEn: `Sorry, the requested vessel is not currently listed in Port of Aden records. You can select one of the active vessels below or view currently inbound traffic.`,
        status: 'not_found',
        highlights: [
          hl(
            'السفن المسجلة في النظام',
            `${context.vessels.length} سفينة`,
            'Vessels in Registry',
            `${context.vessels.length} vessels`
          ),
        ],
        suggestions: [
          ...liveVessels.slice(0, 2).map((v) =>
            queryChip(
              `nf-v-${v.id}`,
              `أين وصلت ${v.name}؟`,
              `Where is ${v.name}?`
            )
          ),
          queryChip('nf-v-in', 'عرض السفن القادمة حالياً', 'Show inbound vessels now'),
          queryChip('nf-v-map', 'حالة أرصفة ميناء عدن', 'Check Aden Port berth occupancy'),
        ].slice(0, 4),
      };
    }
  }

  // -------------------------------------------------------------------------
  // 5. Tariff & Fee Estimation (Dialect-Aware Parameter Extraction)
  // -------------------------------------------------------------------------
  if (isTariffQuery) {
    const is20 = /\b20\b|20ft|20'|عشرين/.test(norm);
    const is40 = /\b40\b|40ft|40'|اربعين/.test(norm);
    const isReefer = hasFuzzyKeyword(norm, tokens, [
      'مبرد',
      'مبرده',
      'تبريد',
      'ثلاج',
      'ريفر',
      'reefer',
      'cold',
      'frozen',
      'chilled',
    ]);
    const isDry = hasFuzzyKeyword(norm, tokens, ['جاف', 'جافه', 'عادي', 'dry']);
    const daysMatch = norm.match(/(\d{1,2})\s*(?:يوم|ايام|day|days)/);
    const parsedDays = daysMatch ? Math.max(1, Math.min(60, Number(daysMatch[1]))) : null;

    if (is20 || is40 || isReefer || isDry || parsedDays !== null) {
      const size: '20ft' | '40ft' = is20 && !is40 ? '20ft' : '40ft';
      const cargoType: 'dry' | 'reefer' = isReefer ? 'reefer' : 'dry';
      const storageDays = parsedDays ?? (cargoType === 'reefer' ? 6 : 10);
      const calc = calculatePortTariff({
        size,
        cargoType,
        storageDays,
        includeXrayInspection: true,
        exchangeRateYer: 1650,
      });

      const sizeAr = size === '20ft' ? '20 قدماً' : '40 قدماً';
      const typeAr = cargoType === 'reefer' ? 'مبردة (Reefer)' : 'جافة (Dry)';
      const typeEn = cargoType === 'reefer' ? 'Reefer' : 'Dry';
      const freeDays = cargoType === 'reefer' ? 4 : 7;

      return {
        answerAr: `تقدير رسوم ميناء عدن لحاوية ${sizeAr} ${typeAr} لمدة ${storageDays} أيام تخزين (تشمل المناولة THC، الأمن البحري ISPS، الفحص بالأشعة X-Ray${
          cargoType === 'reefer' ? '، وتغذية الكهرباء المبردة' : ''
        }، بعد فترة السماح المجانية ${freeDays} أيام): الإجمالي $${calc.totalUsd.toFixed(2)} (${calc.totalYer.toLocaleString('en-US')} ر.ي).`,
        answerEn: `Port of Aden tariff estimate for a ${size} ${typeEn} container with ${storageDays} storage days (including THC, ISPS security, Customs X-Ray${
          cargoType === 'reefer' ? ', and 440V reefer shore power' : ''
        }, after ${freeDays} free days): Total $${calc.totalUsd.toFixed(2)} (${calc.totalYer.toLocaleString('en-US')} YER).`,
        status: 'found',
        highlights: [
          hl(
            'الإجمالي التقديري',
            `$${calc.totalUsd.toFixed(2)} (${calc.totalYer.toLocaleString('en-US')} ر.ي)`,
            'Estimated Total',
            `$${calc.totalUsd.toFixed(2)} (${calc.totalYer.toLocaleString('en-US')} YER)`
          ),
          hl(
            'رسوم المناولة والأمن (THC + ISPS)',
            `$${(calc.thcUsd + calc.portSecurityUsd).toFixed(2)}`,
            'THC + ISPS Security',
            `$${(calc.thcUsd + calc.portSecurityUsd).toFixed(2)}`
          ),
          hl(
            'أرضيات التخزين والكهرباء',
            `$${(calc.demurrageUsd + calc.reeferPowerUsd).toFixed(2)} (${calc.billableStorageDays} يوم خاضع)`,
            'Demurrage & Reefer Power',
            `$${(calc.demurrageUsd + calc.reeferPowerUsd).toFixed(2)} (${calc.billableStorageDays} billable days)`
          ),
        ],
        suggestions: [
          {
            id: 'open-tariff-calc',
            labelAr: 'فتح حاسبة التعرفة بهذه القيم',
            labelEn: 'Open Tariff Calculator with these specs',
            kind: 'calculate_tariff',
            tariffParams: { size, cargoType, storageDays },
          },
          queryChip(
            'tariff-alt-size',
            size === '40ft'
              ? 'حساب رسوم حاوية 20 قدم جافة'
              : 'حساب رسوم حاوية 40 قدم مبردة',
            size === '40ft'
              ? 'Calculate 20ft dry container fee'
              : 'Calculate 40ft reefer container fee'
          ),
          queryChip(
            'tariff-prohib',
            'الاستعلام عن البضائع المحظورة',
            'Check prohibited goods'
          ),
        ],
        suggestedView: 'portal',
      };
    }

    // General tariff explanation with live sample estimates
    const sample40 = calculatePortTariff({
      size: '40ft',
      cargoType: 'dry',
      storageDays: 10,
      includeXrayInspection: true,
      exchangeRateYer: 1650,
    });
    const sampleReefer = calculatePortTariff({
      size: '40ft',
      cargoType: 'reefer',
      storageDays: 6,
      includeXrayInspection: true,
      exchangeRateYer: 1650,
    });

    return {
      answerAr:
        'تُحسب تعرفة ميناء عدن حسب مقاس الحاوية (20 أو 40 قدماً)، نوع الشحنة (جافة بسماح مجاني 7 أيام، أو مبردة بسماح 4 أيام + كهرباء يومية)، ورسوم الفحص بالأشعة X-Ray.',
      answerEn:
        'Port of Aden tariffs are calculated by container size (20ft or 40ft), cargo type (Dry: 7 free days; Reefer: 4 free days + daily 440V shore power), progressive yard demurrage, and Customs X-Ray scanning fees.',
      status: 'found',
      highlights: [
        hl(
          'مثال: حاوية 40ft جافة (10 أيام + X-Ray)',
          `$${sample40.totalUsd.toFixed(2)} (${sample40.totalYer.toLocaleString('en-US')} ر.ي)`,
          'Sample: 40ft Dry (10 days + X-Ray)',
          `$${sample40.totalUsd.toFixed(2)} (${sample40.totalYer.toLocaleString('en-US')} YER)`
        ),
        hl(
          'مثال: حاوية 40ft مبردة (6 أيام + كهرباء)',
          `$${sampleReefer.totalUsd.toFixed(2)} (${sampleReefer.totalYer.toLocaleString('en-US')} ر.ي)`,
          'Sample: 40ft Reefer (6 days + Power)',
          `$${sampleReefer.totalUsd.toFixed(2)} (${sampleReefer.totalYer.toLocaleString('en-US')} YER)`
        ),
      ],
      suggestions: [
        {
          id: 'calc-40-dry',
          labelAr: 'فتح حاسبة التعرفة (40ft جافة)',
          labelEn: 'Open Tariff Calculator (40ft Dry)',
          kind: 'calculate_tariff',
          tariffParams: { size: '40ft', cargoType: 'dry', storageDays: 10 },
        },
        queryChip('calc-40-rfr', 'كم رسوم حاوية 40 مبردة؟', 'Estimate 40ft reefer fee'),
        queryChip('calc-20-dry', 'كم رسوم حاوية 20 جافة؟', 'Estimate 20ft dry fee'),
      ],
      suggestedView: 'portal',
    };
  }

  // -------------------------------------------------------------------------
  // 6. Reefer / Cold-Chain Telemetry Queries
  // -------------------------------------------------------------------------
  if (
    hasFuzzyKeyword(norm, tokens, [
      'مبرد',
      'مبرده',
      'تبريد',
      'حرار',
      'ثلاج',
      'ريفر',
      'reefer',
      'cold',
      'temperature',
      'chill',
      'frozen',
    ])
  ) {
    const reefers = buildReeferTelemetry(context.containers);
    const critical = reefers.filter((r) => r.health === 'critical');
    const firstCritical = critical[0] ?? reefers[0];

    return {
      answerAr: `يرصد نظام ميناء عدن حالياً ${reefers.length} حاويات مبردة (Reefer) متصلة بسلسلة التبريد، منها ${critical.length} حاوية تتطلب أولوية فحص/متابعة حرارية.`,
      answerEn: `Aden Port is currently tracking ${reefers.length} active reefer containers on the cold-chain grid, with ${critical.length} unit(s) requiring priority thermal monitoring or X-Ray inspection.`,
      status: 'found',
      highlights: reefers.slice(0, 3).map((r) =>
        hl(
          `${r.containerNo} (${r.vesselName})`,
          `${r.actualC > 0 ? `+${r.actualC}` : r.actualC}°C · ${r.statusLabelAr}`,
          `${r.containerNo} (${r.vesselName})`,
          `${r.actualC > 0 ? `+${r.actualC}` : r.actualC}°C · ${translateDomainText(r.statusLabelAr, 'en')}`
        )
      ),
      suggestions: [
        ...(firstCritical
          ? [
              queryChip(
                `rfr-c-${firstCritical.containerNo}`,
                `فحص الحاوية المبردة ${firstCritical.containerNo}`,
                `Inspect reefer ${firstCritical.containerNo}`,
                `هل الحاوية ${firstCritical.containerNo} جاهزة للخروج؟`,
                `Is container ${firstCritical.containerNo} ready for Gate-Out?`
              ),
            ]
          : []),
        queryChip('rfr-fee', 'كم رسوم حاوية 40 مبردة؟', 'Calculate 40ft reefer tariff'),
        queryChip('rfr-meds', 'متطلبات استيراد الأدوية المبردة', 'Cold-chain medicine import rules'),
      ].slice(0, 4),
      suggestedView: 'portal',
    };
  }

  // -------------------------------------------------------------------------
  // 7. Prohibited & Restricted Goods Directory (Dialect & Fuzzy Search)
  // -------------------------------------------------------------------------
  if (isProhibitedQuery) {
    const asksOnlyProhibited =
      hasFuzzyKeyword(norm, tokens, ['محظور', 'ممنوع', 'prohibit', 'banned', 'illegal']) &&
      !hasFuzzyKeyword(norm, tokens, [
        'شمسي',
        'بطاري',
        'ادويه',
        'دواء',
        'درون',
        'غذاء',
        'نفط',
        'وقود',
        'سماد',
        'solar',
        'medicine',
        'pharma',
        'drone',
        'food',
        'fuel',
      ]);

    const rankedGoods = findBestFuzzyMatches(
      norm,
      YEMEN_RESTRICTED_GOODS,
      (item) => [
        item.nameAr,
        item.nameEn,
        item.hsPrefix,
        ...(RESTRICTED_GOODS_SYNONYMS[item.id] ?? []),
      ],
      0.52,
      4
    );

    const list = asksOnlyProhibited
      ? YEMEN_RESTRICTED_GOODS.filter(
          (g) => g.level === 'prohibited' || g.level === 'restricted'
        ).slice(0, 4)
      : rankedGoods.length > 0
        ? rankedGoods.map((m) => m.item)
        : YEMEN_RESTRICTED_GOODS.slice(0, 4);

    const hasSpecificMatch = !asksOnlyProhibited && rankedGoods.length > 0;

    return {
      answerAr: asksOnlyProhibited
        ? `فيما يلي أبرز البضائع المحظورة والمقيدة أمنياً في دليل جمارك ميناء عدن (إجمالي ${YEMEN_RESTRICTED_GOODS.length} فئات منظّمة):`
        : hasSpecificMatch
          ? `تم العثور على ${list.length} بند مطابق في دليل البضائع المحظورة والمقيدة لمصلحة جمارك ميناء عدن:`
          : `يحتوي دليل الجمارك المدمج على ${YEMEN_RESTRICTED_GOODS.length} تصنيفات للبضائع المحظورة والمقيدة (مثل الأسلحة، الدرونز، الأدوية المبردة، الطاقة الشمسية، والأسمدة الكيميائية).`,
      answerEn: asksOnlyProhibited
        ? `Here are the primary prohibited and security-restricted goods in the Aden Port Customs Directory (${YEMEN_RESTRICTED_GOODS.length} regulated categories total):`
        : hasSpecificMatch
          ? `Found ${list.length} matching item(s) in the Aden Port Customs Prohibited & Restricted Goods Directory:`
          : `The built-in Aden Port Customs guide covers ${YEMEN_RESTRICTED_GOODS.length} regulated commodity categories (arms, drones, cold-chain pharmaceuticals, solar PV & lithium batteries, and fertilizers).`,
      status: 'found',
      highlights: list.slice(0, 3).map((g) =>
        hl(
          `HS ${g.hsPrefix} — ${g.nameAr}`,
          g.requirementAr,
          `HS ${g.hsPrefix} — ${g.nameEn}`,
          translateDomainText(g.requirementAr, 'en')
        )
      ),
      suggestions: [
        queryChip('rg-solar', 'متطلبات الطاقة الشمسية والبطاريات', 'Solar PV & lithium battery rules'),
        queryChip('rg-meds', 'متطلبات استيراد الأدوية المبردة', 'Cold-chain medicine import rules'),
        queryChip('rg-drone', 'ضوابط استيراد الطائرات المسيرة (الدرونز)', 'Drone import restrictions'),
        queryChip('rg-tariff', 'حساب رسوم التعرفة المينائية', 'Calculate port tariff fees'),
      ].slice(0, 4),
      suggestedView: 'portal',
    };
  }

  // -------------------------------------------------------------------------
  // 8. Berth & Terminal Occupancy (Terminal-Specific or Port-Wide)
  // -------------------------------------------------------------------------
  if (isBerthQuery) {
    if (terminalMentioned === 'anchorage') {
      const anchVessels = context.vessels.filter((v) => v.status === 'anchorage');
      return {
        answerAr: `تضم منطقة المخطاف الخارجي في خليج عدن حالياً ${anchVessels.length} سفن بانتظار دور الرسو والإرشاد البحري.`,
        answerEn: `Aden Outer Anchorage currently holds ${anchVessels.length} vessel(s) awaiting berth assignment and marine pilotage.`,
        status: 'found',
        highlights: anchVessels.slice(0, 3).map((v) =>
          hl(
            `${v.name} (${v.imo})`,
            v.berthLabelAr,
            `${v.name} (${v.imo})`,
            translateDomainText(v.berthLabelAr, 'en')
          )
        ),
        suggestions: [
          ...(anchVessels[0]
            ? [
                queryChip(
                  `anch-v-${anchVessels[0].id}`,
                  `تفاصيل السفينة ${anchVessels[0].name}`,
                  `Details for ${anchVessels[0].name}`,
                  `أين وصلت السفينة ${anchVessels[0].name}؟`,
                  `Where is vessel ${anchVessels[0].name}?`
                ),
              ]
            : []),
          {
            id: 'anch-map',
            labelAr: 'عرض منطقة المخطاف على الخريطة',
            labelEn: 'View Anchorage on Live Map',
            kind: 'navigate_view' as const,
            view: 'sea_map' as const,
          },
          queryChip('anch-berths', 'إشغال الأرصفة في ACT والمعلا', "Check ACT & Ma'alla berths"),
        ].slice(0, 4),
        suggestedView: 'sea_map',
      };
    }

    if (terminalMentioned) {
      const termBerths = context.berths.filter((b) => b.terminalId === terminalMentioned);
      const termOcc = termBerths.filter((b) => b.status === 'occupied');
      const termAvail = termBerths.filter((b) => b.status === 'available');
      const termVessels = context.vessels.filter(
        (v) => v.terminalId === terminalMentioned && v.status === 'berthed'
      );
      const termNames: Record<Exclude<TerminalId, 'anchorage'>, { ar: string; en: string }> = {
        act: { ar: 'محطة عدن للحاويات (ACT — كالتكس)', en: 'Aden Container Terminal (ACT — Caltex)' },
        maalla: { ar: 'ميناء المعلا (الرصيف التجاري)', en: "Ma'alla Terminal (Commercial Quay)" },
        oil_harbor: { ar: 'ميناء الزيت (البريقة)', en: 'Aden Oil Harbor (Buraika)' },
      };
      const tName = termNames[terminalMentioned];

      return {
        answerAr: `وضع ${tName.ar} الآن: ${termOcc.length} من أصل ${termBerths.length} أرصفة مشغولة، و${termAvail.length} أرصفة متاحة للرسو (${termVessels.length} سفن راسية حالياً).`,
        answerEn: `${tName.en} status: ${termOcc.length} of ${termBerths.length} berths occupied, ${termAvail.length} available (${termVessels.length} vessel(s) currently berthed).`,
        status: 'found',
        highlights: [
          hl(
            'الأرصفة المشغولة / المتاحة',
            `${termOcc.length} مشغولة · ${termAvail.length} متاحة`,
            'Occupied / Available Berths',
            `${termOcc.length} occupied · ${termAvail.length} available`
          ),
          ...termVessels.slice(0, 2).map((v) =>
            hl(
              v.name,
              `${v.berthLabelAr} (${v.teuOrCapacityLabel})`,
              v.name,
              `${translateDomainText(v.berthLabelAr, 'en')} (${translateDomainText(v.teuOrCapacityLabel, 'en')})`
            )
          ),
        ],
        suggestions: [
          {
            id: 'term-berths-view',
            labelAr: 'فتح شاشة الأرصفة والمعدات',
            labelEn: 'Open Berths & Equipment View',
            kind: 'navigate_view',
            view: 'berths',
          },
          queryChip('term-all', 'ملخص جميع محطات ميناء عدن', 'Summary of all Aden terminals'),
          queryChip('term-inbound', 'عرض السفن القادمة حالياً', 'Show inbound vessels now'),
        ],
        suggestedView: 'berths',
      };
    }

    const occupied = context.berths.filter((b) => b.status === 'occupied');
    const available = context.berths.filter((b) => b.status === 'available');
    const actOcc = occupied.filter((b) => b.terminalId === 'act').length;
    const maallaOcc = occupied.filter((b) => b.terminalId === 'maalla').length;
    const oilOcc = occupied.filter((b) => b.terminalId === 'oil_harbor').length;

    return {
      answerAr: `إشغال الأرصفة الحالي في ميناء عدن: ${occupied.length} أرصفة مشغولة و${available.length} أرصفة متاحة للرسو عبر محطة عدن للحاويات (ACT)، ميناء المعلا، وميناء الزيت (البريقة).`,
      answerEn: `Current Aden Port berth occupancy: ${occupied.length} occupied berths and ${available.length} available berths across ACT Container Terminal, Ma'alla Terminal, and Oil Harbor (Buraika).`,
      status: 'found',
      highlights: [
        hl('محطة عدن للحاويات (ACT)', `${actOcc} / 4 مشغولة`, 'Aden Container Terminal (ACT)', `${actOcc} / 4 occupied`),
        hl("ميناء المعلا (Ma'alla)", `${maallaOcc} / 6 مشغولة`, "Ma'alla Terminal", `${maallaOcc} / 6 occupied`),
        hl('ميناء الزيت (البريقة)', `${oilOcc} / 4 مشغولة`, 'Oil Harbor (Buraika)', `${oilOcc} / 4 occupied`),
      ],
      suggestions: [
        {
          id: 'open-berths',
          labelAr: 'فتح إدارة الأرصفة والمعدات',
          labelEn: 'Open Berth & Equipment Panel',
          kind: 'navigate_view',
          view: 'berths',
        },
        queryChip('b-anch', 'كم سفينة في منطقة المخطاف؟', 'How many vessels are at Anchorage?'),
        queryChip('b-vessels', 'عرض السفن القادمة حالياً', 'Show currently inbound vessels'),
      ],
      suggestedView: 'berths',
    };
  }

  // -------------------------------------------------------------------------
  // 9. General Live Maritime Traffic / Inbound Vessels Overview
  // -------------------------------------------------------------------------
  if (
    hasFuzzyKeyword(norm, tokens, [
      'سفن',
      'سفينه',
      'بواخر',
      'باخره',
      'قادم',
      'جاي',
      'راسي',
      'مغادر',
      'حركه',
      'ملاحه',
      'جدول',
      'خليج عدن',
      'مفتوح',
      'vessel',
      'vessels',
      'ship',
      'ships',
      'inbound',
      'arriving',
      'berthed',
      'departed',
      'traffic',
      'schedule',
      'radar',
      'vts',
      'navigation',
    ])
  ) {
    const atSea = context.vessels
      .filter((v) => v.status === 'at_sea')
      .sort((a, b) => a.distanceRemainingNm - b.distanceRemainingNm);
    const berthed = context.vessels.filter((v) => v.status === 'berthed');
    const anchorage = context.vessels.filter((v) => v.status === 'anchorage');
    const closest = atSea[0];

    return {
      answerAr: `الملاحة مفتوحة في ميناء عدن. يتتبع برج المراقبة VTS حالياً ${berthed.length} سفن راسية على الأرصفة، ${atSea.length} سفن قادمة في البحر، و${anchorage.length} سفن في منطقة المخطاف الخارجي. أقرب سفينة قادمة هي ${closest?.name ?? 'لا توجد'} على بُعد ${Math.round(closest?.distanceRemainingNm ?? 0)} ميل بحري.`,
      answerEn: `Navigation is open at Port of Aden. VTS Radar currently tracks ${berthed.length} berthed vessels, ${atSea.length} inbound vessels at sea, and ${anchorage.length} vessels at outer anchorage. Closest inbound vessel: ${closest?.name ?? 'None'} (${Math.round(closest?.distanceRemainingNm ?? 0)} NM away).`,
      status: 'found',
      highlights: [
        hl('السفن الراسية (Berthed)', `${berthed.length} سفن`, 'Berthed Vessels', `${berthed.length} vessels`),
        hl('السفن القادمة (At Sea)', `${atSea.length} سفن`, 'Inbound Vessels (At Sea)', `${atSea.length} vessels`),
        hl('منطقة المخطاف (Anchorage)', `${anchorage.length} سفن`, 'At Anchorage', `${anchorage.length} vessels`),
      ],
      suggestions: [
        ...(closest
          ? [
              queryChip(
                `closest-${closest.id}`,
                `تفاصيل السفينة ${closest.name}`,
                `Track ${closest.name}`,
                `أين وصلت السفينة ${closest.name}؟`,
                `Where is vessel ${closest.name}?`
              ),
            ]
          : []),
        {
          id: 'open-sea-map',
          labelAr: 'فتح الخريطة البحرية الحية',
          labelEn: 'Open Live Sea Map',
          kind: 'navigate_view' as const,
          view: 'sea_map' as const,
        },
        queryChip('tr-berths', 'إشغال أرصفة ACT والمعلا', "Check ACT & Ma'alla berth occupancy"),
      ].slice(0, 4),
      suggestedView: 'sea_map',
    };
  }

  // -------------------------------------------------------------------------
  // 10. Greetings / Help
  // -------------------------------------------------------------------------
  if (
    hasFuzzyKeyword(norm, tokens, [
      'مرحبا',
      'اهلا',
      'هلا',
      'السلام',
      'صباح',
      'مساء',
      'مساعد',
      'تساعد',
      'تقدر',
      'كيف استخدم',
      'hello',
      'hi',
      'hey',
      'help',
      'capabilities',
    ])
  ) {
    return {
      answerAr:
        'أهلاً بك في المساعد الذكي لبوابة عدن البحرية! أستعلم لحظياً من السجلات الحية لحركة السفن، تتبع الحاويات (ISO 6346)، جاهزية الخروج الجمركي، إشغال الأرصفة، سلسلة التبريد، حاسبة التعرفة، ودليل البضائع المحظورة.',
      answerEn:
        'Welcome to the Aden Maritime Gateway Smart Assistant! I query live Aden Port records directly for vessel positions, ISO 6346 containers, Gate-Out readiness, berth occupancy, reefer telemetry, tariff estimates, and restricted goods.',
      status: 'info',
      highlights: [
        hl('السفن المتتبعة حالياً', `${context.vessels.length} سفينة`, 'Tracked Vessels', `${context.vessels.length} vessels`),
        hl('الحاويات المسجلة', `${context.containers.length} حاوية`, 'Registered Containers', `${context.containers.length} containers`),
      ],
      suggestions: defaultLiveSuggestions(context),
    };
  }

  // -------------------------------------------------------------------------
  // 11. Last-chance Fuzzy Match ("Did you mean?") before Honest Not-Found
  // -------------------------------------------------------------------------
  const fallbackGoods = findBestFuzzyMatches(
    norm,
    YEMEN_RESTRICTED_GOODS,
    (g) => [g.nameAr, g.nameEn, ...(RESTRICTED_GOODS_SYNONYMS[g.id] ?? [])],
    0.52,
    2
  );
  if (fallbackGoods.length > 0) {
    const topGood = fallbackGoods[0].item;
    return {
      answerAr: `لم أجد مطابقة مباشرة لاستفسارك في سجلات ميناء عدن. هل تقصد الاستعلام عن "${topGood.nameAr}" (HS ${topGood.hsPrefix})؟`,
      answerEn: `I couldn't find an exact match in Aden Port records. Did you mean to check customs rules for "${topGood.nameEn}" (HS ${topGood.hsPrefix})?`,
      status: 'did_you_mean',
      highlights: [
        hl(
          `HS ${topGood.hsPrefix} — ${topGood.nameAr}`,
          topGood.requirementAr,
          `HS ${topGood.hsPrefix} — ${topGood.nameEn}`,
          translateDomainText(topGood.requirementAr, 'en')
        ),
      ],
      suggestions: [
        ...fallbackGoods.map((m) =>
          queryChip(
            `fb-g-${m.item.id}`,
            `هل تقصد: ${m.item.nameAr.slice(0, 32)}؟`,
            `Did you mean: ${m.item.nameEn.slice(0, 32)}?`,
            `متطلبات استيراد ${m.item.nameAr}`,
            `Import requirements for ${m.item.nameEn}`
          )
        ),
        queryChip('fb-prohib', 'الاستعلام عن البضائع المحظورة', 'Check prohibited goods'),
        queryChip('fb-vessels', 'عرض السفن القادمة حالياً', 'Show inbound vessels now'),
      ].slice(0, 4),
    };
  }

  // Honest "Not Found / Unavailable in Current Port Records" response — NEVER fabricate!
  return {
    answerAr:
      'عذراً، المعلومة أو رقم الحاوية أو السفينة المطلوبة غير موجودة حالياً في سجلات ميناء عدن. لا أقوم بتخمين بيانات غير مسجلة — يمكنك تجربة أحد الاستعلامات المتوفرة مباشرة أدناه:',
    answerEn:
      'Sorry, the requested record, container, vessel, or topic is not available in current Port of Aden records. I only report verified live data — please try one of the available live queries below:',
    status: 'not_found',
    highlights: [
      hl(
        'البيانات المتاحة للاستعلام الفوري',
        `${context.vessels.length} سفينة · ${context.containers.length} حاوية · ${context.berths.length} رصيف`,
        'Live Data Available',
        `${context.vessels.length} vessels · ${context.containers.length} containers · ${context.berths.length} berths`
      ),
    ],
    suggestions: defaultLiveSuggestions(context),
  };
}
