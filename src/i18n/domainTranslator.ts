import {
  AuditLogEntry,
  CustomsClearanceStatus,
  SeaRouteCorridor,
  UserRole,
  VesselStatus,
} from '../types/port';

export type AppLang = 'ar' | 'en';

export const ROLE_LABELS_BILINGUAL: Record<
  UserRole | 'public_registration' | 'vts_simulation',
  { ar: string; en: string }
> = {
  port_admin: { ar: 'مدير الميناء والعمليات', en: 'Port Admin & Operations' },
  customs_officer: { ar: 'موظف الجمارك', en: 'Customs Officer' },
  shipping_agent: { ar: 'وكيل ملاحي', en: 'Shipping Agent' },
  importer: { ar: 'تاجر / مستورد', en: 'Importer / Broker' },
  public_registration: {
    ar: 'بوابة التسجيل الخارجية',
    en: 'Public Registration Gate',
  },
  vts_simulation: { ar: 'محاكاة VTS الآلية', en: 'Automated VTS Simulation' },
};

export const VESSEL_STATUS_BILINGUAL: Record<
  VesselStatus,
  { ar: string; en: string }
> = {
  at_sea: { ar: 'قادمة في البحر', en: 'Inbound at Sea' },
  berthed: { ar: 'راسية على الرصيف', en: 'Berthed at Quay' },
  anchorage: { ar: 'في منطقة المخطاف', en: 'At Anchorage' },
  departed: { ar: 'غادرت الميناء', en: 'Departed Port' },
};

export const CUSTOMS_STATUS_BILINGUAL: Record<
  CustomsClearanceStatus,
  { ar: string; en: string }
> = {
  pre_arrival: { ar: 'تخليص مسبق (قبل الوصول)', en: 'Pre-Arrival Clearance' },
  under_review: { ar: 'قيد المراجعة الجمركية', en: 'Under Customs Review' },
  xray_flagged: { ar: 'محالة للفحص بالأشعة (X-Ray)', en: 'Flagged for X-Ray' },
  physical_inspection: {
    ar: 'قيد المعاينة الفعلية',
    en: 'Physical Inspection',
  },
  cleared: { ar: 'تم اعتماد التخليص الجمركي', en: 'Customs Cleared' },
  gate_out_issued: {
    ar: 'صادر تصريح خروج البوابة',
    en: 'Gate-Out Permit Issued',
  },
};

export const ROUTE_CORRIDOR_BILINGUAL: Record<
  SeaRouteCorridor,
  { ar: string; en: string }
> = {
  china_india: {
    ar: 'خط الشرق الأقصى والهند (شنغهاي / مومباي)',
    en: 'Far East & India Corridor (Shanghai / Mumbai)',
  },
  uae_gulf: {
    ar: 'خط الخليج العربي (جبل علي / الفجيرة / صلالة)',
    en: 'Arabian Gulf Corridor (Jebel Ali / Fujairah / Salalah)',
  },
  red_sea_jeddah: {
    ar: 'خط البحر الأحمر وباب المندب (جدة / جيبوتي)',
    en: 'Red Sea & Bab al-Mandab Corridor (Jeddah / Djibouti)',
  },
};

/**
 * Exact-match Arabic -> English maritime domain dictionary covering all seeded datasets,
 * terminals, vessels, containers, customs documents, announcements, VTS contacts,
 * restricted goods, tug logs, users, and audit logs.
 */
const EXACT_AR_TO_EN: Record<string, string> = {
  // Weather
  'الملاحة مفتوحة': 'Navigation Open',
  'القناة الملاحية تعمل بكامل طاقتها — الإرشاد البحري متاح على مدار الساعة':
    'Fairway operating at full capacity — 24/7 marine pilotage available',
  'جنوب شرق (SE)': 'Southeast (SE)',
  'مد مرتفع (+1.8 م)': 'High Tide (+1.8 m)',
  '17:40 بتوقيت عدن': '17:40 Aden Time',
  'تحديث برج المراقبة البحرية VTS — خليج عدن':
    'VTS Maritime Control Tower Update — Gulf of Aden',

  // Terminals
  'ACT — كالتكس': 'ACT — Caltex',
  'محطة عدن للحاويات (ACT)': 'Aden Container Terminal (ACT)',
  'الرصيف الشمالي — منطقة كالتكس، عدن': 'North Quay — Caltex District, Aden',
  'المحطة المحورية للمياه العميقة في خليج عدن، مجهزة برافعات جسرية عملاقة (Gantry Cranes) لمناولة سفن الحاويات الحديثة والحاويات المبردة.':
    'Deep-water flagship container hub on the Gulf of Aden, equipped with Ship-to-Shore gantry cranes for modern container vessels and reefers.',
  'حاويات 20 و40 قدماً · الحاويات المبردة · الشحن الترانزيت':
    "20' & 40' Containers · Reefer Cargo · Transshipment",
  '7 رافعات جسرية STS · 18 رافعة ساحة RTG · 450 مقبس تبريد':
    '7 STS Gantry Cranes · 18 RTG Yard Cranes · 450 Reefer Plugs',

  'MAALLA — المعلا': "MAALLA — Ma'alla",
  'ميناء المعلا (الرصيف التجاري)': "Ma'alla Terminal (Commercial Quay)",
  'مديرية المعلا — الميناء الداخلي، عدن': "Ma'alla District — Inner Harbor, Aden",
  'الأرصفة التجارية متعددة الأغراض المخصصة للبضائع العامة، صوامع الحبوب والقمح السائب، الإسمنت، حديد التسليح، وسفن الدحرجة والمركبات (Ro-Ro).':
    'Multi-purpose commercial quays handling general cargo, bulk grain & wheat silos, cement, steel rebar, and Ro-Ro vehicle carriers.',
  'البضائع العامة · صوامع الحبوب · الإسمنت · المركبات والآليات':
    'General Cargo · Grain Silos · Cement · Ro-Ro Vehicles',
  'صوامع حبوب 65 ألف طن · 4 رافعات ساحلية متنقلة · ساحات دحرجة':
    '65,000 MT Grain Silos · 4 Mobile Harbor Cranes · Ro-Ro Yards',

  'OIL — البريقة': 'OIL — Buraika',
  'ميناء الزيت (البريقة)': 'Aden Oil Harbor (Buraika)',
  'مديرية البريقة — عدن الصغرى': 'Al-Buraika District — Little Aden',
  'الميناء البترولي المتخصص لاستقبال ناقلات المشتقات النفطية (الديزل، البنزين، المازوت) وناقلات الغاز المنزلي المسال (LPG) عبر أرصفة بحرية مزودة بأذرع تفريغ آمنة.':
    'Specialized petroleum harbor receiving diesel, petrol, mazut, and LPG tankers via dedicated marine jetties equipped with hydraulic unloading arms.',
  'المشتقات النفطية · الغاز المسال LPG · وقود محطات الكهرباء':
    'Petroleum Products · LPG Gas · Power Plant Fuel',
  '4 أرصفة بحرية Jetties · أذرع تفريغ هيدروليكية · منظومة إطفاء رغوية':
    '4 Marine Jetties · Hydraulic Loading Arms · Foam Fire Suppression',

  'ANCH — المخطاف': 'ANCH — Anchorage',
  'منطقة المخطاف (الانتظار البحري)': 'Anchorage Area (Offshore Waiting)',
  'المياه المفتوحة — المخطاف الخارجي والداخلي، خليج عدن':
    'Open Waters — Outer & Inner Anchorage, Gulf of Aden',
  'نطاق الانتظار البحري الخاضع لمراقبة برج VTS حيث تنتظر السفن التجارية والناقلات دور الرسو وصعود المرشد البحري وإجراءات التفتيش الصحي والأمني.':
    'VTS-monitored offshore waiting zone where commercial vessels and tankers await berth assignment, marine pilot boarding, and health/security inspection.',
  'الانتظار الملاحي · تبديل الإرشاد البحري · التموين بالوقود':
    'Offshore Waiting · Pilot Boarding · Marine Bunkering',
  'نطاق انتظار عميق (12 قطاعاً) · قوارب إرشاد وقطر · رادار VTS':
    'Deep Waiting Zone (12 Sectors) · Pilot & Tug Boats · VTS Radar',

  // Flags
  'الدنمارك': 'Denmark',
  'فرنسا': 'France',
  'ليبيريا': 'Liberia',
  'ألمانيا': 'Germany',
  'هونغ كونغ': 'Hong Kong',
  'سنغافورة': 'Singapore',
  'جزر مارشال': 'Marshall Islands',
  'بنما': 'Panama',
  'الإمارات': 'UAE',
  'السعودية': 'Saudi Arabia',

  // Vessel Types
  'سفينة حاويات': 'Container Ship',
  'ناقلة حبوب سائبة (Bulk)': 'Bulk Grain Carrier',
  'ناقلة مشتقات نفطية': 'Petroleum Tanker',
  'ناقلة بضائع عامة وإسمنت': 'General Cargo & Cement Carrier',
  'ناقلة غاز مسال (LPG)': 'LPG Gas Tanker',
  'ناقلة سيارات وآليات (Ro-Ro)': 'Vehicle & Machinery Carrier (Ro-Ro)',
  'سفينة بضائع عامة': 'General Cargo Vessel',

  // Ports
  'جبل علي - الإمارات': 'Jebel Ali, UAE',
  'جدة - السعودية': 'Jeddah, Saudi Arabia',
  'شنغهاي - الصين': 'Shanghai, China',
  'جيبوتي - جيبوتي': 'Djibouti, Djibouti',
  'مومباي - الهند': 'Mumbai, India',
  'بورتسودان - السودان': 'Port Sudan, Sudan',
  'صلالة - عُمان': 'Salalah, Oman',
  'مرسين - تركيا': 'Mersin, Turkey',
  'الفجيرة - الإمارات': 'Fujairah, UAE',
  'ينبع - السعودية': 'Yanbu, Saudi Arabia',
  'ميناء المعلا - عدن': "Ma'alla Terminal, Aden",
  'ميناء الزيت - البريقة': 'Oil Harbor, Buraika',

  // Agencies & Organizations
  'شركة عدن للتوكيلات الملاحية المحدودة': 'Aden Shipping Agencies Ltd.',
  'الشركة اليمنية الخليجية للملاحة والشحن': 'Yemeni Gulf Navigation & Shipping Co.',
  'مؤسسة السعيد للتوكيلات البحرية': 'Al-Saeed Maritime Agencies Est.',
  'مجموعة هائل سعيد أنعم للخدمات اللوجستية': 'Hayel Saeed Anam Logistics Group',
  'شركة البريقة للتوكيلات البترولية والبحرية': 'Buraika Petroleum & Marine Agencies Co.',
  'وكالة البحر الأحمر للشحن والخدمات البحرية': 'Red Sea Shipping & Marine Services Agency',
  'مؤسسة موانئ خليج عدن — إدارة العمليات العليا':
    'Yemen Gulf of Aden Ports Corp. — Senior Operations',
  'مصلحة الجمارك — جمرك المنطقة الحرة وميناء عدن':
    'Customs Authority — Aden Free Zone & Port Customs',
  'مجموعة هائل سعيد أنعم وشركاه للتجارة': 'Hayel Saeed Anam & Partners Trading Group',
  'مؤسسة بن محفوظ لتجارة الإطارات والزيوت': 'Bin Mahfouz Tires & Lubricants Est.',
  'شركة الرويشان للاستيراد والتبريد الغذائي': 'Al-Ruwishan Import & Cold Food Co.',
  'الشركة اليمنية للأدوية والمستلزمات الطبية (عدن)':
    'Yemeni Pharmaceuticals & Medical Supplies Co. (Aden)',
  'مؤسسة العيسي للتجارة والمقاولات الكهربائية':
    'Al-Eisi Trading & Electrical Contracting Est.',
  'مؤسسة بن دول للتجارة والاستيراد': 'Bin Dowal Trading & Import Est.',
  'شركة النهدي للإلكترونيات والأجهزة المنزلية':
    'Al-Nahdi Electronics & Home Appliances Co.',
  'مجموعة الشيباني للمواد الغذائية والحبوب': 'Al-Shaibani Foods & Grains Group',
  'شركة عدن الوطنية لمواد البناء والحديد': 'Aden National Building Materials & Steel Co.',
  'مؤسسة العمودي للبطاريات والطاقة البديلة': 'Al-Amoudi Batteries & Solar Energy Est.',
  'مجموعة المفلحي للاستيراد والتوريدات العامة': 'Al-Muflahi Import & General Supplies Group',
  'مؤسسة اليافعي للأثاث والمفروشات الحديثة': 'Al-Yafei Modern Furniture & Furnishings Est.',
  'شركة السعيد لتجارة الفواكه والخضروات المستوردة':
    'Al-Saeed Imported Fruits & Produce Trading Co.',
  'شركة الضالعي للإنشاءات ومواد البناء': 'Al-Dhalei Construction & Building Materials Co.',
  'شركة عدن لتوريدات المستشفيات والمختبرات':
    'Aden Hospital & Laboratory Supplies Co.',
  'الشركة الوطنية للألبان والأغذية المبردة': 'National Dairy & Chilled Foods Co.',
  'مؤسسة العمقي للتجارة والمستلزمات الزراعية':
    'Al-Omqi Trading & Agricultural Supplies Est.',
  'شركة السقلدي لتقنية المعلومات والاتصالات': 'Al-Saqladi IT & Telecommunications Co.',
  'مجموعة الرويشد للمعدات الثقيلة والآليات': 'Al-Ruwaished Heavy Equipment & Machinery Group',
  'مؤسسة الشاطر للمنسوجات والملابس الجاهزة': 'Al-Shater Textiles & Apparel Est.',

  // Users & Pilots
  'م. طارق السقاف': 'Eng. Tariq Al-Saqqaf',
  'أ. نادية باوزير': 'Ms. Nadia Bawazir',
  'أ. فهد الكلدي': 'Mr. Fahd Al-Kaldi',
  'أ. مازن هائل أنعم': 'Mr. Mazen Hayel Anam',
  'سالم بن محفوظ': 'Salem Bin Mahfouz',
  'ياسر العوبثاني': 'Yasser Al-Obathani',
  'النظام التأسيسي': 'Core System',
  'الربان محمد باحارثة': 'Capt. Mohammed Baharitha',
  'الربان سالم العمودي': 'Capt. Salem Al-Amoudi',
  'الربان خالد المقطري': 'Capt. Khaled Al-Maqtari',
  'الربان عبد الله الكازمي': 'Capt. Abdullah Al-Kazemi',

  // Tugboats & Tug Operations
  'القاطرة شمسان 1 + القاطرة صيرة 2': 'Tug Shamsan 1 + Tug Sira 2',
  'القاطرة البريقة 4 (مكافحة حريق)': 'Tug Buraika 4 (Firefighting)',
  'القاطرة خليج عدن 3': 'Tug Gulf of Aden 3',
  'القاطرة شمسان 1': 'Tug Shamsan 1',
  'القاطرة صيرة 2': 'Tug Sira 2',
  'إرشاد دخول ورسو': 'Inbound Pilotage & Berthing',
  'تأمين رصيف بترولي': 'Oil Jetty Safety Escort',
  'تحويل من المخطاف': 'Anchorage-to-Berth Shift',
  'مغادرة وفك رباط': 'Unberthing & Outbound Escort',

  // Vessel Berth Labels & Locations & Cargo Summaries
  'محطة عدن للحاويات — رصيف 3 (مخطط)': 'ACT Container Terminal — Berth 3 (Planned)',
  'محطة عدن للحاويات — رصيف 4 (مخطط)': 'ACT Container Terminal — Berth 4 (Planned)',
  'محطة عدن للحاويات — رصيف 3 (انتظار)': 'ACT Container Terminal — Berth 3 (Waiting)',
  'محطة عدن للحاويات — رصيف 1': 'ACT Container Terminal — Berth 1',
  'محطة عدن للحاويات — رصيف 2': 'ACT Container Terminal — Berth 2',
  'محطة عدن للحاويات — رصيف 3': 'ACT Container Terminal — Berth 3',
  'محطة عدن للحاويات — رصيف 4': 'ACT Container Terminal — Berth 4',
  'ميناء المعلا — رصيف 1': "Ma'alla Terminal — Berth 1",
  'ميناء المعلا — رصيف الصوامع 2': "Ma'alla Terminal — Grain Silo Berth 2",
  'ميناء المعلا — رصيف 3': "Ma'alla Terminal — Berth 3",
  'ميناء المعلا — رصيف 4': "Ma'alla Terminal — Berth 4",
  'ميناء المعلا — رصيف 5': "Ma'alla Terminal — Berth 5",
  'ميناء المعلا — رصيف 6': "Ma'alla Terminal — Berth 6",
  'ميناء الزيت (البريقة) — رصيف 1': 'Oil Harbor (Buraika) — Jetty 1',
  'ميناء الزيت (البريقة) — رصيف 2': 'Oil Harbor (Buraika) — Jetty 2',
  'ميناء الزيت (البريقة) — رصيف 3': 'Oil Harbor (Buraika) — Jetty 3',
  'ميناء الزيت (البريقة) — رصيف 4': 'Oil Harbor (Buraika) — Jetty 4',
  'منطقة المخطاف — قطاع B3 (وجهة: المعلا)': "Anchorage — Sector B3 (Dest: Ma'alla)",
  'منطقة المخطاف — قطاع D1 (وجهة: البريقة)': 'Anchorage — Sector D1 (Dest: Buraika)',
  'منطقة المخطاف — قطاع A2 (وجهة: المعلا)': "Anchorage — Sector A2 (Dest: Ma'alla)",
  'غادرت من محطة عدن للحاويات — رصيف 1': 'Departed ACT Container Terminal — Berth 1',
  'غادرت من محطة عدن للحاويات — رصيف 2': 'Departed ACT Container Terminal — Berth 2',
  'غادرت من ميناء المعلا — رصيف 4': "Departed Ma'alla Terminal — Berth 4",

  'بحر العرب - على بُعد 180 ميل بحري شرق عدن': 'Arabian Sea — 180 NM east of Aden',
  'خليج عدن - شمال جزيرة سقطرى (142 ميل بحري)': 'Gulf of Aden — North of Socotra (142 NM)',
  'بحر العرب - قبالة سواحل المكلا (245 ميل بحري)': 'Arabian Sea — Off Mukalla Coast (245 NM)',
  'مضيق باب المندب - الممر الجنوبي (64 ميل بحري)': 'Bab al-Mandab Strait — South Lane (64 NM)',
  'راسية على الرصيف 1 — تفريغ 3 رافعات جسرية': 'Berthed at Quay 1 — Discharging via 3 STS Cranes',
  'راسية على الرصيف 2 — تفريغ الحاويات المبردة': 'Berthed at Quay 2 — Discharging Reefer Containers',
  'راسية على رصيف 2 — تفريغ آلي إلى صوامع المعلا': "Berthed at Quay 2 — Automated Grain Silo Discharge",
  'راسية على رصيف 1 — ضخ الديزل إلى خزانات مصافي عدن':
    'Berthed at Jetty 1 — Pumping Diesel to Aden Refinery Tanks',
  'المخطاف الخارجي - على بُعد 2.4 ميل بحري جنوب عدن':
    'Outer Anchorage — 2.4 NM south of Aden',
  'المخطاف البترولي - بانتظار فحص السلامة والإرشاد':
    'Oil Anchorage — Awaiting safety inspection & pilotage',
  'المخطاف الداخلي - على بُعد 1.6 ميل بحري': 'Inner Anchorage — 1.6 NM offshore',
  'أبحرت غرباً نحو باب المندب (42 ميل بحري)': 'Sailed west toward Bab al-Mandab (42 NM)',
  'خليج عدن - متجهة جنوب غرب نحو جيبوتي (58 ميل بحري)':
    'Gulf of Aden — Outbound SW toward Djibouti (58 NM)',
  'بحر العرب - شرق عدن (95 ميل بحري)': 'Arabian Sea — East of Aden (95 NM)',

  'حاويات استيراد متنوعة ومواد غذائية مبردة وألواح طاقة شمسية':
    'Mixed import containers, chilled food products & solar PV panels',
  'أجهزة منزلية، معدات شبكات، وإطارات شاحنات':
    'Home appliances, networking hardware & heavy truck tires',
  'أدوية طبية مبردة، أرز هندي، ومستلزمات زراعية':
    'Cold-chain pharmaceuticals, Indian basmati rice & agricultural supplies',
  'مولدات كهربائية صناعية، أنابيب مياه، ومواد بناء':
    'Industrial power generators, water pipelines & building materials',
  'تفريغ 640 حاوية استيراد وتحميل 180 حاوية فارغة':
    'Discharging 640 import containers & loading 180 empty units',
  'تفريغ 410 حاوية (منها 95 حاوية مبردة)':
    'Discharging 410 containers (including 95 reefers)',
  '42,000 طن قمح أسترالي وتركي لصوامع المطاحن':
    '42,000 MT Australian & Turkish wheat for Ma\'alla grain silos',
  'تفريغ شحنة ديزل مخصصة لمحطات توليد الكهرباء':
    'Discharging diesel fuel consignment for power generation stations',
  'إسمنت بورتلاندي وحديد تسليح بانتظار خلو رصيف المعلا 3':
    "Portland cement & steel rebar awaiting Ma'alla Berth 3 availability",
  'شحنة غاز طبخ منزلي بانتظار الرسو على رصيف الزيت 2':
    'Domestic LPG consignment awaiting Oil Harbor Jetty 2 berthing',
  'سيارات، شاحنات نقل ثقيل، ومعدات حفر طرقات':
    'Passenger vehicles, heavy trucks & road construction machinery',
  'أتمت تفريغ 520 حاوية ومغادرة باتجاه جدة':
    'Completed 520-container discharge and departed toward Jeddah',
  'أتمت تفريغ 390 حاوية ومغادرة باتجاه جيبوتي':
    'Completed 390-container discharge and departed toward Djibouti',
  'أتمت تفريغ شحنة أخشاب ومواد إنشائية':
    'Completed timber and construction materials discharge',

  '42,000 طن متري': '42,000 MT',
  '38,500 طن ديزل': '38,500 MT Diesel',
  '24,000 طن إسمنت': '24,000 MT Cement',
  '9,200 طن غاز LPG': '9,200 MT LPG',
  '1,150 مركبة وشاحنة': '1,150 Vehicles & Trucks',
  '16,500 طن بضائع': '16,500 MT Cargo',

  // Berth Specializations
  'سفن حاويات المياه العميقة (Super Post-Panamax)':
    'Deep-water Container Vessels (Super Post-Panamax)',
  'سفن الحاويات والشحن المبرد (Reefer Hub)':
    'Container Vessels & Cold-Chain Cargo (Reefer Hub)',
  'مخصص لاستقبال سفن الترانزيت والخطوط الإقليمية':
    'Dedicated to Transshipment & Regional Feeder Lines',
  'حاويات التغذية السريعة (Feeder Vessels)': 'Express Feeder Container Vessels',
  'البضائع العامة والحديد والأخشاب': 'General Cargo, Steel Rebar & Timber',
  'تفريغ القمح والحبوب السائبة لصوامع المعلا':
    "Bulk Wheat & Grain Discharge to Ma'alla Silos",
  'الإسمنت السائب والمعبأ ومواد الإنشاء': 'Bulk & Bagged Cement and Construction Materials',
  'سفن الدحرجة والمركبات والآليات (Ro-Ro)': 'Ro-Ro Vehicle & Heavy Machinery Carriers',
  'سفن التموين الساحلي والتجارة الإقليمية': 'Coastal Supply & Regional Trade Vessels',
  'صيانة دورية للرصيف والحاجز الواقي': 'Scheduled Quay & Fender Maintenance',
  'ناقلات الديزل والمازوت لمحطات الكهرباء': 'Diesel & Mazut Tankers for Power Plants',
  'ناقلات الغاز المنزلي المسال (LPG)': 'Liquefied Petroleum Gas (LPG) Tankers',
  'ناقلات البنزين ووقود الطيران (Jet A-1)': 'Petrol & Aviation Fuel (Jet A-1) Tankers',
  'تموين السفن بالوقود البحري (Bunkering)': 'Marine Fuel Bunkering Operations',

  // Audit Log Labels & Initial Entries
  'تخصيص رصيف ورافعات جسرية': 'Berth & Gantry Crane Allocation',
  'تخصيص الرصيف 1 والرافعات STS-01/02/03 للسفينة COSCO ARABIAN GULF (IMO 9521489)':
    'Allocated Berth 1 and cranes STS-01/02/03 to COSCO ARABIAN GULF (IMO 9521489)',
  'إحالة حاوية للفحص بالأشعة (X-Ray)': 'Container Flagged for X-Ray Inspection',
  'تحويل حاوية للفحص بالأشعة (X-Ray)': 'Container Flagged for X-Ray Inspection',
  'تحويل حاوية للمعاينة الفعلية': 'Container Flagged for Physical Inspection',
  'تسجيل ملاحظة مفتش جمركي': 'Customs Inspector Note Recorded',
  'اعتماد الفسح والتخليص الجمركي': 'Customs Clearance Approved',
  'تحقق بوابة الخروج — مقبول (مسموح بالخروج)':
    'Gate-Out Verification — Accepted (Authorized)',
  'تحقق بوابة الخروج — مرفوض — غير مسدد':
    'Gate-Out Verification — Rejected (Unpaid Fees)',
  'تحقق بوابة الخروج — مرفوض — قيد الفحص الجمركي':
    'Gate-Out Verification — Rejected (Under Inspection)',
  'تحقق بوابة الخروج — رمز غير صالح أو منتهٍ':
    'Gate-Out Verification — Rejected (Invalid / Expired)',
  'ماسح بوابة ميناء عدن الإلكتروني': 'Aden Port Digital Gate Scanner',
  'إعادة ضبط بيانات العرض': 'Demo Data Reset',
  'تمت إعادة ضبط بيانات العرض التجريبي بالكامل إلى الحالة المبدئية المعتمدة لميناء عدن.':
    'All demo data has been reset to the verified initial Port of Aden dataset.',
  'بانتظار إتمام الفحص بالأشعة (X-Ray)':
    'Awaiting X-Ray scanner inspection completion',
  'بانتظار إتمام المعاينة الفعلية الميدانية':
    'Awaiting physical customs inspection completion',
  'بانتظار اعتماد التخليص الجمركي': 'Awaiting customs clearance approval',
  'بانتظار سداد الرسوم المينائية إلكترونياً':
    'Awaiting electronic port fee settlement',
  'إحالة للفحص الإشعاعي الدقيق (X-Ray) ومطابقة البند الجمركي':
    'Flagged for detailed X-Ray scan and HS Code verification',
  'إحالة للمعاينة الفعلية الميدانية ومطابقة الطرود والأختام الجمركية':
    'Flagged for field physical inspection and customs seal/package verification',
  'مطابقة المستندات والفحص سليمة — معتمد ومفسوح جمركياً':
    'Documents and inspection verified — customs cleared',
  'مطلوب فحص بالأشعة (X-Ray) — محالة للمسار الإشعاعي':
    'X-Ray Required — Routed to Radiological Scanner',
  'قيد المعاينة الفعلية الميدانية — جمرك ميناء عدن':
    'Under Field Physical Inspection — Aden Port Customs',
  'معتمد ومفسوح جمركياً ومُسدد الرسوم — جاهز لإصدار تصريح الخروج':
    'Customs Cleared & Fees Settled — Ready for Gate-Out Permit',
  'معتمد ومفسوح جمركياً — بانتظار سداد الرسوم المينائية':
    'Customs Cleared — Awaiting Port Fee Payment',
  'مقبول — مسموح بالخروج': 'Accepted — Authorized for Exit',
  'مرفوض — غير مسدد': 'Rejected — Unpaid Port Fees',
  'مرفوض — قيد الفحص الجمركي': 'Rejected — Under Customs Inspection',
  'رمز غير صالح أو منتهٍ': 'Invalid or Expired Code',
  'تحويل الحاوية المبردة CMAU4512980 (-18°C) لمسار الفحص الإشعاعي والمطابقة الصحية':
    'Flagged reefer container CMAU4512980 (-18°C) for X-Ray scanning and veterinary verification',
  'طلب تسجيل حساب تجاري جديد': 'New Commercial Account Request',
  'طلب فتح حساب تجاري جديد': 'New Commercial Account Request',
  'طلب حساب مستورد جديد (CR-ADN-55410) — وُضع تلقائياً تحت حالة قيد المراجعة الإدارية':
    'New importer account request (CR-ADN-55410) — automatically placed under Pending Admin Review',
  'إصدار تصريح خروج من البوابة (Gate-Out)': 'Gate-Out Permit Issued',
  'إصدار تصريح الخروج الإلكتروني GO-ADN-2026-8812 للحاوية PONU2047891 بعد استيفاء الرسوم':
    'Issued digital Gate-Out permit GO-ADN-2026-8812 for container PONU2047891 after fee settlement',
  'اعتماد حساب تجاري': 'Commercial Account Approved',
  'رفض طلب حساب تجاري': 'Commercial Account Rejected',
  'تخصيص رصيف ومعدات مناولة': 'Berth & Handling Equipment Allocated',
  'إصدار أمر قطر وإرشاد بحري': 'Tugboat & Pilotage Order Dispatched',
  'اعتماد التخليص الجمركي': 'Customs Clearance Approved',
  'تقديم جدول سفينة قادمة جديد': 'Incoming Vessel Schedule Submitted',
  'رفع مانيفست حاوية مسبق قبل الوصول': 'Pre-Arrival Container Manifest Uploaded',
  'سداد رسوم الميناء إلكترونياً': 'Port Fees Settled Electronically',
  'تحديث الحركة البحرية الحية (VTS)': 'Live Maritime Traffic Update (VTS)',
  'تشغيل محاكاة حركة السفن': 'Vessel Traffic Simulation Started',
  'إيقاف محاكاة حركة السفن': 'Vessel Traffic Simulation Paused',
  'وصول سفينة إلى المخطاف (محاكاة)': 'Vessel Arrived at Anchorage (Simulation)',
  'إطلاق مغادرة سفينة من الرصيف (محاكاة)': 'Vessel Berth Departure Dispatched (Simulation)',

  // Container Timeline Stages & Statuses
  'تم الشحن في ميناء المنشأ': 'Shipped at Origin Port',
  'تحميل الحاوية وختمها وإصدار بوليصة الشحن البحرية':
    'Container stuffed, sealed & ocean Bill of Lading issued',
  'في العبور البحري': 'Ocean Transit',
  'السفينة في خط الملاحة الدولي باتجاه خليج عدن':
    'Vessel underway on international shipping corridor toward Gulf of Aden',
  'الممر الملاحي — خليج عدن': 'Shipping Corridor — Gulf of Aden',
  'الوصول والتفريغ على الرصيف': 'Arrived & Discharged at Quay',
  'إنزال الحاوية بالرافعة الجسرية ونقلها إلى ساحة المحطة':
    'Discharged via STS gantry crane and transferred to terminal yard',
  'المعاينة والفحص الجمركي': 'Customs Inspection & X-Ray',
  'المعاينة الجمركية والفحص بالأشعة (X-Ray) ومطابقة البيان':
    'Customs examination, X-Ray scanning & declaration verification',
  'تسديد الرسوم والإفراج': 'Fees Settled & Released',
  'استيفاء رسوم الميناء والجمارك وإصدار إذن الإفراج الإلكتروني':
    'Port & customs charges settled and electronic release authorized',
  'خروج من بوابة الميناء': 'Port Gate-Out Completed',
  'مغادرة الحاوية على الشاحنة عبر بوابة الميناء الرئيسية':
    'Container departed on truck via Main Port Gate',

  'مشحونة في ميناء المنشأ': 'Shipped at Origin Port',
  'في البحر باتجاه ميناء عدن': 'At Sea — En Route to Port of Aden',
  'مفرغة في ساحة المحطة': 'Discharged in Terminal Yard',
  'قيد المعاينة الجمركية والفحص بالأشعة': 'Under Customs Inspection & X-Ray',
  'تم تسديد الرسوم — جاهزة للاستلام': 'Fees Cleared — Ready for Pickup',
  'خرجت من بوابة الميناء': 'Exited Port Main Gate',
  'محالة للفحص بالأشعة (X-Ray) والمعاينة الجمركية':
    'Flagged for X-Ray Scan & Customs Inspection',
  'تم اعتماد التخليص الجمركي — جاهزة لإصدار تصريح الخروج':
    'Customs Clearance Approved — Ready for Gate-Out Permit',
  'في البحر باتجاه ميناء عدن (مانيفست مسبق)':
    'At Sea toward Port of Aden (Pre-Arrival Manifest)',

  // Container Manifest Descriptions & Yard Bays
  'ألواح طاقة شمسية عالية الكفاءة ومحولات قدرة كهربائية (420 طرد)':
    'High-efficiency solar PV panels & power inverters (420 packages)',
  'دواجن مجمدة مستوردة ومعتمدة صحياً درجة -18 مئوية (1,850 كرتون)':
    'Certified frozen poultry maintained at -18°C (1,850 cartons)',
  'فحص إشعاعي إلزامي ومطابقة الشهادة البيطرية المبردة':
    'Mandatory X-Ray scan and chilled veterinary certificate verification',
  'مستحضرات صيدلانية وأنسولين مبرد بضبط حراري +4 مئوية':
    'Pharmaceuticals & cold-chain insulin maintained at +4°C',
  'مولدات كهربائية صناعية وقطع غيار شبكات توزيع':
    'Industrial electrical generators & power grid spare parts',
  'مواد خام لتعبئة الشاي والمنتجات الغذائية الجافة (980 طرد)':
    'Tea packaging raw materials & dry food commodities (980 packages)',
  'زبدة ومستلزمات ألبان مبردة درجة -20 مئوية لمصانع الأغذية':
    'Frozen butter & dairy ingredients at -20°C for food manufacturing',
  'قطع غيار خطوط إنتاج وتغليف غذائي أصلية':
    'OEM food production & packaging line spare parts',
  'زيت طبخ نباتي مكرر معبأ في عبوات 4 لتر (2,100 كرتون)':
    'Refined vegetable cooking oil in 4L packs (2,100 cartons)',
  'مكيفات سبليت موفرة للطاقة وثلاجات منزلية (310 وحدة)':
    'Energy-efficient split A/C units & home refrigerators (310 units)',
  'أرز بسمتي هندي درجة أولى في أكياس 10 كجم (2,200 كيس)':
    'Grade-A Indian basmati rice in 10kg bags (2,200 bags)',
  'أنابيب بوليثيلين ومستلزمات شبكات مياه الصرف والتمديدات':
    'HDPE polyethylene pipes & municipal water network fittings',
  'بطاريات ليثيوم لتخزين الطاقة الشمسية (180 وحدة)':
    'Lithium-ion solar energy storage batteries (180 units)',
  'فحص بطاريات الليثيوم والتأكد من مطابقة شهادة النقل الآمن':
    'Inspect lithium batteries and verify IMO Class 9 safety compliance',
  'سكر أبيض مكرر معبأ في أكياس 50 كجم (520 كيس)':
    'Refined white sugar in 50kg sacks (520 sacks)',
  'أثاث خشبي مكتبي ومنزلي مفكك معبأ للتصدير':
    'Knock-down office and home wooden furniture packed for export',
  'تفاح طازج وحمضيات مبردة درجة +2 مئوية':
    'Fresh apples & citrus fruits chilled at +2°C',
  'محسنات دقيق ومستلزمات تشغيل صوامع الحبوب بميناء المعلا':
    "Flour improvers & grain silo operational supplies for Ma'alla Port",
  'بلاط بورسلان وسيراميك أرضيات (620 منصة خشبية)':
    'Porcelain & ceramic floor tiles (620 wooden pallets)',
  'إطارات شاحنات وحافلات نقل ثقيل مقاسات متعددة (380 إطاراً)':
    'Heavy-duty truck & bus tires, assorted sizes (380 tires)',
  'أجهزة تشخيص طبي ومستلزمات غرف عمليات ومختبرات':
    'Medical diagnostic equipment, surgical & laboratory supplies',
  'زبدة طبيعية ومنتجات ألبان مجمدة للتصنيع الغذائي':
    'Natural butter & frozen dairy inputs for food processing',
  'أسمدة زراعية مركبة وبذور محسنة للمحاصيل الحقلية':
    'Compound NPK agricultural fertilizers & certified field crop seeds',
  'معدات شبكات ألياف ضوئية وخوادم اتصالات ومحولات شبكة':
    'Fiber-optic networking equipment, telecom servers & switches',
  'قطع غيار حفارات هيدروليكية ومضخات خرسانة جاهزة':
    'Hydraulic excavator spare parts & ready-mix concrete pumps',
  'منسوجات قطنية وأقمشة تجارية متعددة الأصناف':
    'Assorted commercial cotton textiles and woven fabrics',

  'تم الخروج عبر البوابة الرئيسية — ACT': 'Exited via Main Gate — ACT',
  'ميناء المنشأ — جاري التوثيق الملاحي': 'Origin Port — Maritime Documentation in Progress',
  'منطقة المخطاف — بانتظار الرسو في المعلا': "Anchorage Area — Awaiting Berthing at Ma'alla",
  'مانيفست مسبق — على متن السفينة': 'Pre-Arrival Manifest — Aboard Vessel',
  'محجوب للزوار': 'Restricted for Visitors',

  // Reefer Power Status
  'تغذية السفينة (Vessel Reefer Grid)': 'Vessel Reefer Power Grid',
  'مفصول — خرجت عبر البوابة': 'Unplugged — Departed via Gate',
  'متصل بمأخذ الطاقة (ACT Reefer Rack 440V)': 'Connected to Power (ACT Reefer Rack 440V)',

  // Announcements
  'تعميم رقم (2026/48)': 'Circular No. (2026/48)',
  'عمليات الحاويات': 'Container Operations',
  '10 ديسمبر 2026': '10 Dec 2026',
  'تشغيل البوابة الإلكترونية الموحدة للفحص بالأشعة في محطة عدن للحاويات (ACT)':
    'Launch of Unified Digital X-Ray Inspection Gate at Aden Container Terminal (ACT)',
  'تعميم لكافة الوكلاء الملاحيين والمخلصين الجمركيين بشأن جدولة مواعيد الفحص بالأشعة (X-Ray) مسبقاً لتقليص زمن بقاء الحاويات في الساحة.':
    'Notice to all shipping agents and customs brokers regarding pre-scheduling X-Ray scan slots to reduce container yard dwell time.',
  'تُعلن إدارة عمليات محطة عدن للحاويات عن تفعيل الحجز الإلكتروني المسبق لمسار الفحص بالأشعة (X-Ray) قبل 24 ساعة من وصول السفينة، مما يقلص زمن الإفراج الجمركي إلى أقل من 18 ساعة للحاويات المكتملة الوثائق. يُرجى من الوكلاء الملاحيين رفع المانيفست الإلكتروني قبل وصول السفينة بـ 48 ساعة كحد أدنى.':
    'ACT Operations announces the activation of digital pre-booking for X-Ray inspection lanes 24 hours prior to vessel arrival, cutting customs release time to under 18 hours for fully documented containers. Shipping agents must upload electronic manifests at least 48 hours before ETA.',
  'مؤسسة موانئ خليج عدن — إدارة العمليات': 'Yemen Gulf of Aden Ports Corp. — Operations',

  'تعميم رقم (2026/45)': 'Circular No. (2026/45)',
  'السلامة الملاحية': 'Maritime Safety',
  '06 ديسمبر 2026': '06 Dec 2026',
  'تحديث إجراءات الإرشاد البحري الليلي في القناة الملاحية وميناء الزيت (البريقة)':
    'Updated Night Marine Pilotage Procedures for Aden Fairway & Oil Harbor (Buraika)',
  'استمرار عمليات القطر والإرشاد الليلي للسفن ذات الغاطس حتى 15.5 متر وفق اشتراطات برج المراقبة البحرية VTS.':
    'Continuous 24/7 night tugboat and pilotage operations for vessels up to 15.5m draft under VTS Aden protocols.',
  'تؤكد إدارة الإرشاد البحري وبرج المراقبة (VTS) جاهزية القاطرات البحرية الحديثة لاستقبال السفن على مدار الساعة. يُلزم ربابنة السفن المتجهة إلى ميناء الزيت بالبريقة الإبلاغ قبل الوصول بـ 6 ساعات على القناة الدولية VHF Ch 16 ثم الانتقال لقناة العمل VHF Ch 12 لتأكيد جاهزية أرصفة التفريغ.':
    'Marine Pilotage & VTS Aden confirm 24/7 tugboat readiness. Masters of tankers bound for Oil Harbor (Buraika) must report 6 hours prior to arrival on VHF Ch 16 and switch to working channel VHF Ch 12 to confirm jetty readiness.',
  'إدارة الإرشاد البحري وبرج المراقبة VTS': 'Marine Pilotage & VTS Control Department',

  'تعميم رقم (2026/41)': 'Circular No. (2026/41)',
  'التعرفة والتخزين': 'Tariffs & Storage',
  '29 نوفمبر 2026': '29 Nov 2026',
  'ضوابط فترة السماح المجانية وأرضيات التخزين للحاويات المبردة (Reefer) والأدوية':
    'Free Storage Allowance & Demurrage Rules for Reefer Containers & Pharmaceuticals',
  'تأكيد أولوية الإفراج الفوري للحاويات المبردة والمستلزمات الطبية مع منح فترة سماح مجانية 4 أيام شاملة مراقبة التبريد المستمرة.':
    'Priority fast-track clearance for reefer containers and medical supplies with a 4-day free storage period and continuous cold-chain telemetry.',
  'حرصاً على سلامة السلاسل الغذائية والدوائية، تمنح مؤسسة موانئ خليج عدن مساراً سريعاً للحاويات المبردة (Reefer) وخاصة شحنات الأدوية والأغذية الأساسية، مع توفير تغذية كهربائية مستمرة ومراقبة حرارية رقمية على مدار الساعة في ساحات التبريد بـ ACT.':
    'To safeguard food and medical cold chains, Yemen Gulf of Aden Ports Corp. provides green-lane clearance for reefer shipments, backed by uninterrupted 440V shore power and 24/7 digital temperature monitoring at ACT reefer racks.',
  'الإدارة التجارية والشؤون المالية': 'Commercial & Finance Directorate',

  // Customs Documents
  'الخط الملاحي / الناقل البحري': 'Shipping Line / Ocean Carrier',
  'الوثيقة الأساسية لإثبات ملكية الشحنة، ويجب أن تتطابق أرقام الحاويات والأوزان مع المانيفست المقدم لجمارك ميناء عدن.':
    'Primary title document for cargo ownership; container ISO numbers and gross weights must match the manifest filed with Aden Port Customs.',
  'المُصدّر ومصدقة من الغرفة التجارية': 'Exporter (Chamber of Commerce Attested)',
  'توضح القيمة التفصيلية للبضائع، رمز النظام المنسق (HS Code)، شروط الشحن (CIF / FOB)، وبلد التصدير.':
    'Specifies itemized cargo value, Harmonized System (HS) Code, Incoterms (CIF / FOB), and country of export.',
  'الغرفة التجارية في بلد المنشأ': 'Chamber of Commerce at Origin',
  'تثبت بلد تصنيع أو إنتاج البضائع للاستفادة من الإعفاءات الجمركية العربية أو الدولية المعمول بها.':
    'Certifies country of manufacture/origin for applicable Arab or international tariff exemptions.',
  'المُصدّر / المصنع': 'Exporter / Manufacturer',
  'تفصيل عدد الطرود والكراتين والوزن القائم والصافي لكل صنف داخل الحاوية لتسهيل المعاينة الجمركية.':
    'Itemizes package counts, cartons, gross and net weights per commodity to expedite customs examination.',
  'الوكيل الملاحي المعتمد في عدن': 'Authorized Shipping Agent in Aden',
  'يُصدر من الوكيل الملاحي بعد تسوية أجور الشحن البحري، ويُعد شرطاً إلزامياً لبدء الترسيم الجمركي.':
    'Issued by the local shipping agent upon ocean freight settlement; mandatory to initiate customs clearance.',
  'الهيئة اليمنية للمواصفات والمقاييس / الحجر الصحي':
    'Yemen Standardization Authority (YSMO) / Quarantine',
  'إلزامية لشحنات المواد الغذائية، الأدوية، الحاويات المبردة، والمنتجات الزراعية قبل السماح بخروجها من البوابة.':
    'Mandatory for foodstuff, pharmaceuticals, reefers, and agricultural consignments prior to Gate-Out release.',

  // VTS Contacts
  'برج المراقبة البحرية — نداء الطوارئ الدولي':
    'VTS Control Tower — International Distress & Calling',
  'تردد المراقبة المستمر 156.8 MHz': 'Continuous Watch Frequency 156.8 MHz',
  '24/7 — استجابة فورية': '24/7 — Immediate Response',
  'غرفة عمليات الإرشاد والقطر البحري (VTS Aden)':
    'Marine Pilotage & Tugboat Control (VTS Aden)',
  'إحداثيات البرج: 12°47′18″N 044°58′54″E': 'Tower Coords: 12°47′18″N 044°58′54″E',
  '24/7 — تنسيق الرسو والمخطاف': '24/7 — Berthing & Anchorage Coordination',
  'غرفة العمليات الرئيسية — محطة عدن للحاويات (ACT)':
    'Main Operations Room — Aden Container Terminal (ACT)',
  'مناوبات مستمرة على مدار الساعة': 'Continuous 24/7 Shift Operations',
  'عمليات ميناء المعلا والأرصفة التجارية': "Ma'alla Terminal & Commercial Quays Ops",
  '24/7 — البضائع العامة والصوامع': '24/7 — General Cargo & Grain Silos',
  'الطوارئ البحرية والإطفاء ومكافحة التلوث (البريقة وعدن)':
    'Maritime Emergency, Firefighting & Spill Response (Buraika & Aden)',
  'خط ساخن للحوادث البحرية والتسرب النفطي':
    'Direct Hotline for Marine Incidents & Oil Spills',
  'طوارئ قصوى 24/7': 'Critical Emergency 24/7',

  // Restricted Goods Catalog
  'الأسلحة والذخائر والمواد المتفجرة ومكوناتها': 'Arms, Ammunition & Explosives',
  'نترات الأمونيوم والأسمدة الكيميائية عالية التركيز (ثنائية الاستخدام)':
    'Ammonium Nitrate & Dual-Use Fertilizers',
  'الطائرات المسيرة (الدرونز) وأجهزة الاتصال اللاسلكي المشفرة':
    'Unmanned Aerial Vehicles (Drones) & Encrypted Radio Gear',
  'الأدوية البشرية واللقاحات والمستحضرات الصيدلانية المبردة':
    'Pharmaceuticals, Vaccines & Cold-Chain Medicines',
  'منظومات الطاقة الشمسية وبطاريات الليثيوم عالية السعة':
    'Solar PV Systems & High-Capacity Lithium Batteries',
  'المواد الغذائية المبردة والمجمدة والحبوب والسكريات':
    'Frozen Foods, Grains & Sugar Commodities',
  'المشتقات النفطية (ديزل، بنزين، مازوت، غاز مسال LPG)':
    'Petroleum Products & Liquefied Petroleum Gas',
  'المبيدات الزراعية والمواد الكيميائية السامة المحظورة دولياً':
    'Banned Pesticides & Toxic Hazardous Chemicals',
  'مصلحة الجمارك · وزارة الدفاع والأمن': 'Customs Authority · Ministry of Defense & Security',
  'محظور استيراده نهائياً للقطاع التجاري والمدني':
    'Strictly prohibited for commercial and civilian import',
  'تُصادر الشحنة فوراً وتُحال للجهات الأمنية المختصة في ميناء عدن.':
    'Consignment is immediately seized and referred to Aden Port security authorities.',
  'وزارة الزراعة والري · أمن ميناء عدن':
    'Ministry of Agriculture & Irrigation · Aden Port Security',
  'تصريح أمني مسبق وشهادة تحليل مخبري وإشراف تفريغ مباشر':
    'Prior security clearance, lab analysis certificate & supervised direct discharge',
  'يُمنع تخزينها في ساحات محطة عدن للحاويات لأكثر من 24 ساعة.':
    'Yard storage at ACT Container Terminal is strictly capped at 24 hours.',
  'هيئة الطيران المدني · وزارة الاتصالات':
    'Civil Aviation Authority · Ministry of Telecommunications',
  'موافقة خطية مسبقة قبل الشحن من ميناء التصدير':
    'Written prior authorization required before loading at export port',
  'تخضع للفحص الإشعاعي الإلزامي (X-Ray) والمعاينة اليدوية.':
    'Subject to mandatory X-Ray scanning and physical customs examination.',
  'الهيئة العليا للأدوية والمستلزمات الطبية — عدن':
    'Supreme Board of Drugs & Medical Appliances — Aden',
  'إذن إفراج دوائي + شهادة تسجيل + سجل حرارة التبريد (Data Logger)':
    'Pharmaceutical release permit + registration certificate + cold-chain data logger',
  'تحظى بأولوية التوصيل الكهربائي (Reefer Plug-in) والمسار الجمركي الأخضر.':
    'Granted priority 440V Reefer Plug-in and Green-Lane customs clearance.',
  'الهيئة اليمنية للمواصفات والمقاييس وضبط الجودة':
    'Yemen Standardization, Metrology & Quality Control (YSMO)',
  'شهادة مطابقة للمواصفات القياسية + بيان نقل مواد خطرة (IMO Class 9 للبطاريات)':
    'Certificate of Conformity + Dangerous Goods Declaration (IMO Class 9 for batteries)',
  'تخضع للفحص الفني والتأكد من شروط السلامة الحرارية في الساحة.':
    'Subject to technical inspection and yard thermal safety compliance.',
  'الهيئة اليمنية للمواصفات والمقاييس · الحجر الصحي والبيطري':
    'Yemen Standards Authority (YSMO) · Health & Veterinary Quarantine',
  'شهادة صحية وبيطرية + شهادة منشأ مصدقة + صلاحية لا تقل عن 65%':
    'Health & veterinary certificate + attested COO + minimum 65% remaining shelf life',
  'تُفرغ الحبوب السائبة عبر أرصفة ميناء المعلا والمبردات عبر محطة ACT.':
    "Bulk grains discharge at Ma'alla Terminal; reefers are handled at ACT.",
  'شركة مصافي عدن · شركة النفط اليمنية':
    'Aden Refinery Company · Yemen Petroleum Company',
  'ترخيص استيراد رسمي وفحص مختبري للجودة قبل التفريغ في ميناء الزيت (البريقة)':
    'Official import license and lab quality assay required before discharge at Oil Harbor (Buraika)',
  'تُخصص لها أرصفة ميناء الزيت بالبريقة مع تأمين القاطرة البريقة 4 لمكافحة الحريق.':
    'Assigned to Oil Harbor (Buraika) jetties with Tug Buraika 4 fire-safety escort.',
  'وزارة الزراعة · الهيئة العامة لحماية البيئة':
    'Ministry of Agriculture · Environment Protection Authority',
  'محظور استيراد الأصناف المدرجة في القائمة السوداء للمبيدات':
    'Import of blacklisted hazardous pesticides is strictly prohibited',
  'يُلزم الوكيل الملاحي بإعادة التصدير على نفقته الخاصة في حال المخالفة.':
    'The shipping agent is legally liable to re-export non-compliant cargo at its own expense.',

  // Maritime Sectors & Simulation Voyage Statuses
  'في البحر متجهة إلى عدن': 'At Sea — Inbound to Aden',
  'غادرت الميناء': 'Departed Port',
  'في المخطاف': 'At Anchorage',
  'راسية على الرصيف': 'Berthed at Quay',
  'منطقة المخطاف الخارجي — خليج عدن': 'Outer Anchorage Area — Gulf of Aden',
  'منطقة المخطاف الخارجي — على بُعد 2.5 ميل بحري من قناة عدن':
    'Outer Anchorage — 2.5 NM from Aden Fairway',
  'خليج عدن - الممر الجنوبي الغربي': 'Gulf of Aden — Southwest Corridor',
  'خليج عدن - الممر الجنوبي الغربي نحو جيبوتي':
    'Gulf of Aden — Southwest Corridor toward Djibouti',
  'مضيق باب المندب - المسار الشمالي': 'Bab al-Mandab Strait — Northbound Lane',
  'مضيق باب المندب - المسار الشمالي نحو البحر الأحمر':
    'Bab al-Mandab Strait — Northbound Lane toward Red Sea',
  'مضيق باب المندب - الممر الجنوبي': 'Bab al-Mandab Strait — Southbound Lane',
  'جنوب البحر الأحمر - خط جدة': 'Southern Red Sea — Jeddah Corridor',
  'خليج عدن - قناة المغادرة الغربية': 'Gulf of Aden — Western Departure Channel',
  'خليج عدن - الممر الشرقي': 'Gulf of Aden — Eastern Corridor',
  'خليج عدن - الممر الشرقي نحو بحر العرب والخليج':
    'Gulf of Aden — Eastern Corridor toward Arabian Sea & Gulf',
  'بحر العرب - ممر المغادرة الدولي': 'Arabian Sea — International Departure Lane',
  'بحر العرب - ممر المغادرة الدولي شرق سقطرى':
    'Arabian Sea — International Departure Lane East of Socotra',
  'بحر العرب - الممر الملاحي الدولي': 'Arabian Sea — International Shipping Lane',
  'قناة المغادرة الرئيسية — خليج عدن': 'Main Departure Channel — Gulf of Aden',
  'الوقت المقدر للرسو على الرصيف': 'Estimated Time to Berth (ETB)',
  'الفترة المقدرة للمغادرة (ETD)': 'Estimated Time of Departure (ETD)',
  'الفترة المقدرة للوصول (ETA)': 'Estimated Time of Arrival (ETA)',
  'في وضع العمليات والتفريغ على الرصيف': 'Active Cargo Operations at Quay',
  'وصلت الميناء': 'Arrived at Port',

  // Tariff Line Labels
  'رسوم المناولة على الرصيف (THC)': 'Terminal Handling Charge (THC)',
  'رسوم الرصيف والأمن البحري (ISPS)': 'Quay & Maritime Security Fee (ISPS)',
  'خدمات الساحة والأمن والتوثيق المينائي': 'Yard Services, Port Security & Documentation',
  'رسوم أمن الميناء والرصيف (ISPS & Wharfage)': 'Port Security & Wharfage (ISPS)',
  'تغذية الكهرباء ومراقبة التبريد': 'Reefer Shore Power & Telemetry',
  'تغذية الكهرباء ومراقبة التبريد (Reefer Power)':
    'Reefer Shore Power & Monitoring',
  'أرضيات التخزين والتأخير (Demurrage)': 'Yard Storage & Demurrage',
  'أرضيات التخزين التصاعدية (Demurrage)': 'Progressive Yard Demurrage',
  'رسوم الفحص الجمركي بالأشعة (X-Ray)': 'Customs X-Ray Inspection Fee',
  'بوابة الفحص الإشعاعي لميناء عدن': 'Aden Port Radiological Scanner Gate',
  'رسوم الفحص الجمركي بالأشعة (X-Ray Scanner)': 'Customs X-Ray Scanner Fee',
  'ضمن فترة السماح المجانية (لا توجد أرضيات)':
    'Within free storage allowance (no demurrage)',
  'شامل التوصيل الكهربائي والمراقبة الحرارية':
    'Includes 440V shore power & 24/7 thermal telemetry',
  'فحص أمني وجمركي إلزامي عند البوابة':
    'Mandatory security & customs scan at main gate',
  'سداد رسوم الميناء والجمارك': 'Port & Customs Fee Settlement',

  // Notifications Static Titles
  'طلب فتح حساب تجاري بانتظار الاعتماد':
    'Commercial Account Request Pending Approval',
};

/**
 * Glossary of common maritime Arabic fragments for translating dynamic / user-entered
 * compound phrases cleanly into English without touching IMO/ISO/HS codes.
 */
const PHRASE_REPLACEMENTS: [RegExp, string][] = [
  [/محطة عدن للحاويات \(ACT\)/g, 'Aden Container Terminal (ACT)'],
  [/محطة عدن للحاويات/g, 'Aden Container Terminal (ACT)'],
  [/ميناء المعلا \(الرصيف التجاري\)/g, "Ma'alla Terminal"],
  [/ميناء المعلا/g, "Ma'alla Terminal"],
  [/ميناء الزيت \(البريقة\)/g, 'Oil Harbor (Buraika)'],
  [/ميناء الزيت/g, 'Oil Harbor'],
  [/منطقة المخطاف \(الانتظار البحري\)/g, 'Anchorage Area'],
  [/منطقة المخطاف الخارجي/g, 'Outer Anchorage Area'],
  [/منطقة المخطاف/g, 'Anchorage Area'],
  [/مؤسسة موانئ خليج عدن/g, 'Yemen Gulf of Aden Ports Corp.'],
  [/ميناء عدن/g, 'Port of Aden'],
  [/خليج عدن/g, 'Gulf of Aden'],
  [/بحر العرب/g, 'Arabian Sea'],
  [/البحر الأحمر/g, 'Red Sea'],
  [/مضيق باب المندب/g, 'Bab al-Mandab Strait'],
  [/جزيرة سقطرى/g, 'Socotra Island'],
  [/رصيف الصوامع/g, 'Grain Silo Berth'],
  [/البوابة الرئيسية/g, 'Main Gate'],
  [/على متن السفينة/g, 'Aboard Vessel'],
  [/مصرح بالخروج عبر البوابة الرئيسية/g, 'Cleared for Exit via Main Gate'],
  [/سفينة حاويات/g, 'Container Ship'],
  [/شحنات تجارية وحاويات استيراد/g, 'Commercial cargo & import containers'],
  [/قيد الجدولة/g, 'Scheduling'],
  [/رصيف العمليات/g, 'Active Berth'],
  [/السفينة القادمة/g, 'Inbound vessel'],
  [/السفينة/g, 'Vessel'],
  [/الحاوية/g, 'Container'],
  [/حاوية/g, 'Container'],
  [/بوليصة الشحن/g, 'Bill of Lading'],
  [/البند الجمركي/g, 'HS Code'],
  [/البيان الجمركي/g, 'Customs Declaration'],
  [/المستورد/g, 'Importer'],
  [/رصيف/g, 'Berth'],
  [/الرصيف/g, 'Berth'],
  [/ميل بحري/g, 'NM'],
  [/عقدة/g, 'knots'],
  [/ر\.ي/g, 'YER'],
  [/كجم/g, 'kg'],
  [/سجل تجاري/g, 'CR No.'],
  [/قيد المطابقة/g, 'Under Verification'],
  [/قيد المراجعة/g, 'Pending Review'],
  [/تاجر \/ مستورد/g, 'Importer / Broker'],
  [/وكيل ملاحي/g, 'Shipping Agent'],
  [/موظف الجمارك/g, 'Customs Officer'],
  [/مدير الميناء/g, 'Port Admin'],
  [/محاكاة VTS/g, 'VTS Simulation'],
  [/اليوم الساعة/g, 'today at'],
  [/أمس الساعة/g, 'yesterday at'],
  [/الساعة/g, 'at'],
  [/\bص\b/g, 'AM'],
  [/\bم\b/g, 'PM'],
  [/منذ/g, 'ago ·'],
  [/يوم و/g, 'd '],
  [/ساعة و/g, 'h '],
  [/(?<![\u0600-\u06FF])أيام(?![\u0600-\u06FF])/g, 'days'],
  [/(?<![\u0600-\u06FF])يوم(?![\u0600-\u06FF])/g, 'day'],
  [/(?<![\u0600-\u06FF])ساعات(?![\u0600-\u06FF])/g, 'hours'],
  [/(?<![\u0600-\u06FF])ساعة(?![\u0600-\u06FF])/g, 'hr'],
  [/(?<![\u0600-\u06FF])دقائق(?![\u0600-\u06FF])/g, 'min'],
  [/(?<![\u0600-\u06FF])دقيقة(?![\u0600-\u06FF])/g, 'min'],
  [/قدماً/g, 'ft'],
  [/مبردة/g, 'Reefer'],
  [/جافة/g, 'Dry'],
  [/شريحة 1/g, 'Tier 1'],
  [/شريحة 2/g, 'Tier 2'],
  [/شريحة 3/g, 'Tier 3'],
  [/تخزين/g, 'storage'],
  [/مشغولة/g, 'occupied'],
  [/متاحة/g, 'available'],
  [/(?<![\u0600-\u06FF])سفن(?![\u0600-\u06FF])/g, 'vessels'],
  [/(?<![\u0600-\u06FF])سفينة(?![\u0600-\u06FF])/g, 'vessel'],
  [/جبل علي - الإمارات/g, 'Jebel Ali, UAE'],
  [/جدة - السعودية/g, 'Jeddah, Saudi Arabia'],
  [/شنغهاي - الصين/g, 'Shanghai, China'],
  [/جيبوتي - جيبوتي/g, 'Djibouti'],
  [/مومباي - الهند/g, 'Mumbai, India'],
  [/بورتسودان - السودان/g, 'Port Sudan, Sudan'],
  [/صلالة - عُمان/g, 'Salalah, Oman'],
  [/مرسين - تركيا/g, 'Mersin, Turkey'],
  [/الفجيرة - الإمارات/g, 'Fujairah, UAE'],
  [/ينبع - السعودية/g, 'Yanbu, Saudi Arabia'],
  [/جدة/g, 'Jeddah'],
  [/جيبوتي/g, 'Djibouti'],
  [/عدن/g, 'Aden'],
  [/،/g, ','],
];

function normalizeArabicDigits(text: string): string {
  return text.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

function translateElapsedSegment(seg: string): string {
  const normalized = normalizeArabicDigits(seg);
  // e.g., "اليوم الساعة 07:30 ص — منذ 45 دقيقة" or "أمس الساعة 11:15 م — منذ 3 ساعة و 10 دقيقة"
  const match = normalized.match(
    /^(اليوم|أمس|[^—]+?)\s+الساعة\s+([\d:]+)\s*([صم]?)\s*—\s*منذ\s+(.+)$/
  );
  if (!match) return normalized;
  const [, rawDay, timeDigits, meridiem, rawDuration] = match;
  const dayEn =
    rawDay === 'اليوم'
      ? 'Today'
      : rawDay === 'أمس'
        ? 'Yesterday'
        : translateMonthShort(rawDay.trim());
  const merEn = meridiem === 'ص' ? ' AM' : meridiem === 'م' ? ' PM' : '';
  const durEn = rawDuration
    .replace(/(\d+)\s*يوم\s*و\s*(\d+)\s*ساعة/, '$1d $2h')
    .replace(/(\d+)\s*يوم/, '$1d')
    .replace(/(\d+)\s*ساعة\s*و\s*(\d+)\s*دقيقة/, '$1h $2m')
    .replace(/(\d+)\s*ساعة/, '$1h')
    .replace(/(\d+)\s*دقيقة/, '$1m');
  return `${dayEn} at ${timeDigits}${merEn} — ${durEn} ago`;
}

function translateMonthShort(text: string): string {
  return normalizeArabicDigits(text)
    .replace(/يناير/g, 'Jan')
    .replace(/فبراير/g, 'Feb')
    .replace(/مارس/g, 'Mar')
    .replace(/أبريل|إبريل/g, 'Apr')
    .replace(/مايو/g, 'May')
    .replace(/يونيو/g, 'Jun')
    .replace(/يوليو/g, 'Jul')
    .replace(/أغسطس/g, 'Aug')
    .replace(/سبتمبر/g, 'Sep')
    .replace(/أكتوبر/g, 'Oct')
    .replace(/نوفمبر/g, 'Nov')
    .replace(/ديسمبر/g, 'Dec');
}

function translateCompoundPatterns(text: string): string | null {
  const norm = normalizeArabicDigits(text);
  // 1. Movement elapsed strings from formatVesselMovementInfo
  const mInbound = norm.match(
    /^تحركت من (.+?) ((?:اليوم|أمس|\d+\s+\S+)\s+الساعة .+)$/
  );
  if (mInbound) {
    return `Departed ${translateDomainText(mInbound[1], 'en')} · ${translateElapsedSegment(mInbound[2])}`;
  }
  const mDeparted = norm.match(/^غادرت الرصيف (.+)$/);
  if (mDeparted) {
    return `Departed berth · ${translateElapsedSegment(mDeparted[1])}`;
  }
  const mAnch = norm.match(/^دخلت المخطاف (.+)$/);
  if (mAnch) {
    return `Entered anchorage · ${translateElapsedSegment(mAnch[1])}`;
  }
  const mBerthed = norm.match(/^رست على الرصيف (.+)$/);
  if (mBerthed) {
    return `Berthed at quay · ${translateElapsedSegment(mBerthed[1])}`;
  }

  // 2. Countdown & distance labels
  const mEtaTo = text.match(/^الوصول المقدر إلى (.+)$/);
  if (mEtaTo) {
    return `Estimated Arrival at ${translateDomainText(mEtaTo[1], 'en')}`;
  }
  const mDistAway = text.match(/^ابتعدت (\d+) ميل بحري عن عدن$/);
  if (mDistAway) {
    return `${mDistAway[1]} NM outbound from Aden`;
  }
  const mDistRem = text.match(/^متبقي (\d+) ميل بحري حتى عدن$/);
  if (mDistRem) {
    return `${mDistRem[1]} NM remaining to Aden`;
  }
  const mDistCh = text.match(/^على بُعد ([\d.]+) ميل بحري من القناة$/);
  if (mDistCh) {
    return `${mDistCh[1]} NM from Aden Channel`;
  }

  // 3. Sector-prefixed live locations from stepVesselSimulation
  const mSecIn = text.match(/^(.+?) - على بُعد (\d+) ميل بحري من عدن$/);
  if (mSecIn) {
    return `${translateDomainText(mSecIn[1], 'en')} — ${mSecIn[2]} NM from Aden`;
  }
  const mSecOut = text.match(/^(.+?) — ابتعدت (\d+) ميل بحري عن عدن$/);
  if (mSecOut) {
    return `${translateDomainText(mSecOut[1], 'en')} — ${mSecOut[2]} NM from Aden`;
  }
  const mChanOut = text.match(
    /^قناة المغادرة الرئيسية — ابتعدت (\d+) ميل بحري عن عدن باتجاه (.+)$/
  );
  if (mChanOut) {
    return `Main Departure Channel — ${mChanOut[1]} NM from Aden toward ${translateDomainText(mChanOut[2], 'en')}`;
  }
  const mLeftBerth = text.match(/^غادرت من (.+)$/);
  if (mLeftBerth) {
    return `Departed from ${translateDomainText(mLeftBerth[1], 'en')}`;
  }
  const mOpBerth = text.match(/^رصيف العمليات — (.+)$/);
  if (mOpBerth) {
    return `Active Berth — ${translateDomainText(mOpBerth[1], 'en')}`;
  }
  const mGateLoc = text.match(/^البوابة الرئيسية — (.+)$/);
  if (mGateLoc) {
    return `Main Gate — ${translateDomainText(mGateLoc[1], 'en')}`;
  }

  // 4. Simulation event strings & control messages
  const mSimTick = text.match(
    /^محاكاة حركة السفن \((\d+)x\): تحديث (\d+) سفن قادمة و(\d+) سفن مغادرة(?: — الأقرب للوصول (.+?) \((\d+) ميل بحري\))?$/
  );
  if (mSimTick) {
    const base = `Vessel Simulation (${mSimTick[1]}x): updated ${mSimTick[2]} inbound & ${mSimTick[3]} outbound vessels`;
    return mSimTick[4]
      ? `${base} — closest inbound ${mSimTick[4]} (${mSimTick[5]} NM)`
      : base;
  }
  const mSimStart = text.match(
    /^تم تشغيل محاكاة مواقع السفن القادمة والمغادرة بسرعة (\d+)x عبر برج عمليات ميناء عدن$/
  );
  if (mSimStart) {
    return `Started inbound & outbound vessel simulation at ${mSimStart[1]}x via Aden Port Control`;
  }
  const mSimPause = text.match(
    /^تم إيقاف محاكاة مواقع السفن القادمة والمغادرة مؤقتاً \(السرعة المضبوطة (\d+)x\)$/
  );
  if (mSimPause) {
    return `Paused inbound & outbound vessel simulation (speed set to ${mSimPause[1]}x)`;
  }
  const mArrived = text.match(
    /^وصول السفينة القادمة (.+?) \((.+?)\) إلى منطقة المخطاف الخارجي في ميناء عدن — (.+)$/
  );
  if (mArrived) {
    return `Inbound vessel ${mArrived[1]} (${mArrived[2]}) arrived at Aden Outer Anchorage — ready for berth allocation & pilotage`;
  }
  const mDepEvent = text.match(
    /^مغادرة السفينة (.+?) \((.+?)\) من ميناء عدن باتجاه (.+?) — تم تحرير الرصيف$/
  );
  if (mDepEvent) {
    return `Vessel ${mDepEvent[1]} (${mDepEvent[2]}) departed Port of Aden toward ${translateDomainText(mDepEvent[3], 'en')} — berth released`;
  }

  // 5. Notifications patterns
  const mNotifReefer = text.match(
    /^(تنبيه تبريد حرج للحاوية|متابعة تغذية التبريد للحاوية) ([A-Z0-9]+)$/
  );
  if (mNotifReefer) {
    return mNotifReefer[1].startsWith('تنبيه')
      ? `Critical Reefer Temperature Alert — ${mNotifReefer[2]}`
      : `Reefer Power Monitoring — ${mNotifReefer[2]}`;
  }
  const mNotifReeferBody = text.match(
    /^درجة الحرارة المسجلة ([+-]?[\d.]+°C) على (.+?) — أولوية الفحص والتوصيل الكهربائي\.$/
  );
  if (mNotifReeferBody) {
    return `Recorded temperature ${mNotifReeferBody[1]} aboard ${mNotifReeferBody[2]} — priority inspection & shore power.`;
  }
  const mNotifVesselTitle = text.match(/^اقتراب السفينة (.+?) من خليج عدن$/);
  if (mNotifVesselTitle) {
    return `Vessel ${mNotifVesselTitle[1]} Approaching Gulf of Aden`;
  }
  const mNotifVesselBody = text.match(
    /^المسافة المتبقية (\d+) ميل بحري بسرعة ([\d.]+) عقدة — الوجهة: (.+?)\.$/
  );
  if (mNotifVesselBody) {
    return `${mNotifVesselBody[1]} NM remaining at ${mNotifVesselBody[2]} knots — Destination: ${translateDomainText(mNotifVesselBody[3], 'en')}.`;
  }
  const mNotifPassTitle = text.match(
    /^(تصريح الخروج جاهز للطباعة|تخليص مكتمل بانتظار سداد الرسوم) — ([A-Z0-9]+)$/
  );
  if (mNotifPassTitle) {
    return mNotifPassTitle[1].startsWith('تصريح')
      ? `Gate-Out Pass Ready to Print — ${mNotifPassTitle[2]}`
      : `Customs Cleared — Awaiting Fee Payment (${mNotifPassTitle[2]})`;
  }
  const mNotifPassPaid = text.match(
    /^تم اعتماد التخليص وسداد الرسوم \((.+?)\)\. يمكنك طباعة تصريح البوابة الآن\.$/
  );
  if (mNotifPassPaid) {
    const code = mNotifPassPaid[1] === 'جاهز' ? 'Ready' : mNotifPassPaid[1];
    return `Customs cleared & fees settled (${code}). You can print your Gate-Out pass now.`;
  }
  const mNotifPassUnpaid = text.match(
    /^تمت الموافقة الجمركية على البيان (.+?)\. سدد الرسوم لإصدار تصريح الخروج فوراً\.$/
  );
  if (mNotifPassUnpaid) {
    return `Customs declaration ${mNotifPassUnpaid[1]} approved. Settle port fees to issue the Gate-Out pass immediately.`;
  }
  const mNotifPending = text.match(
    /^(.+?) \((.+?)\) — سجل تجاري (.+)$/
  );
  if (mNotifPending) {
    return `${translateDomainText(mNotifPending[1], 'en')} (${translateDomainText(mNotifPending[2], 'en')}) — CR ${translateDomainText(mNotifPending[3], 'en')}`;
  }

  // 6. Tariff detail lines from calculatePortTariff
  const mThcDetail = norm.match(/^حاوية (40|20) قدماً — (مبردة|جافة)$/);
  if (mThcDetail) {
    return `${mThcDetail[1]}ft Container — ${mThcDetail[2] === 'مبردة' ? 'Reefer' : 'Dry'}`;
  }
  const mSecDetail = norm.match(/^مقاس (40|20) قدماً — رسوم أرصفة وأمن بحري$/);
  if (mSecDetail) {
    return `${mSecDetail[1]}ft Unit — Quay & ISPS Maritime Security`;
  }
  const mReeferPow = norm.match(/^(\d+) يوم × \$(\d+)\/يوم(?: — تغذية مستمرة 24\/7)?$/);
  if (mReeferPow) {
    return `${mReeferPow[1]} days × $${mReeferPow[2]}/day`;
  }
  const mFreePeriod = norm.match(/^ضمن فترة السماح المجانية \((\d+) أيام\)$/);
  if (mFreePeriod) {
    return `Within free storage period (${mFreePeriod[1]} days)`;
  }
  const mBillableDem = norm.match(
    /^(\d+) يوم خاضع للرسوم بعد (\d+) أيام سماح$/
  );
  if (mBillableDem) {
    return `${mBillableDem[1]} billable days after ${mBillableDem[2]} free days`;
  }
  const mDemurrage = norm.match(
    /^(\d+) يوم تخزين بعد فترة السماح المجانية \((\d+) أيام\)(.*)$/
  );
  if (mDemurrage) {
    const rest = mDemurrage[3]
      .replace(/شريحة 1:/g, 'Tier 1:')
      .replace(/شريحة 2:/g, 'Tier 2:')
      .replace(/شريحة 3:/g, 'Tier 3:')
      .replace(/ي/g, 'd');
    return `${mDemurrage[1]} billable days after ${mDemurrage[2]}-day free period${rest}`;
  }

  // 7. Container Gate-Out / Paid status labels
  const mGateStatus = text.match(/^تم إصدار تصريح الخروج \((.+?)\)$/);
  if (mGateStatus) {
    return `Gate-Out Permit Issued (${mGateStatus[1]})`;
  }
  const mPaidPermit = text.match(/^تم السداد وإصدار تصريح الخروج \((.+?)\)$/);
  if (mPaidPermit) {
    return `Fees Paid & Gate-Out Permit Issued (${mPaidPermit[1]})`;
  }
  const mPaidOnly = text.match(/^تم سداد الرسوم المينائية إلكترونياً \((.+?)\)$/);
  if (mPaidOnly) {
    return `Port Fees Settled Electronically (${mPaidOnly[1]})`;
  }

  // 8. Port Assistant replies
  const mAstPublic = text.match(
    /^الحاوية ([A-Z0-9]+) مسجلة على متن السفينة (.+?) ضمن (.+?) وحالتها التشغيلية الحالية: "(.+?)"\. \(بيانات المانيفست والمستورد محجوبة تلقائياً وفق صلاحية الدور الحالي\)\.$/
  );
  if (mAstPublic) {
    return `Container ${mAstPublic[1]} is registered aboard ${mAstPublic[2]} at ${translateDomainText(mAstPublic[3], 'en')}. Operational status: "${translateDomainText(mAstPublic[4], 'en')}". (Manifest and importer details are redacted for your current access level.)`;
  }
  const mAstFull = text.match(
    /^الحاوية ([A-Z0-9]+) \((.+?)\) على متن (.+?) — المستورد: (.+?)، البند الجمركي HS (.+?)، الوصف: (.+?)\. الحالة: (.+?)\.(?:\s+(.+))?$/
  );
  if (mAstFull) {
    const base = `Container ${mAstFull[1]} (${mAstFull[2]}) aboard ${mAstFull[3]} — Importer: ${translateDomainText(mAstFull[4], 'en')}, HS Code ${mAstFull[5]}, Cargo: ${translateDomainText(mAstFull[6], 'en')}. Status: ${translateDomainText(mAstFull[7], 'en')}.`;
    if (!mAstFull[8]) return base;
    const tail = mAstFull[8]
      .replace(/^ليست جاهزة للخروج بعد — السبب:\s*/, 'Not ready for Gate-Out yet — Blocker: ')
      .replace(/^نعم، الحاوية مفسوحة جمركياً ومسددة الرسوم وجاهزة لإصدار تصريح الخروج\.$/, 'Yes, customs cleared and fees settled — eligible for Gate-Out.')
      .replace(/^نعم، الحاوية مؤهلة ومفسوحة جمركياً ومسددة الرسوم، وصدر لها تصريح الخروج\s*/, 'Yes, customs cleared & fees settled — Gate-Out permit issued: ');
    return `${base} ${translateDomainText(tail, 'en')}`;
  }
  const mAstNotFound = text.match(
    /^لم يتم العثور على حاوية بالرقم ([A-Z0-9]+) ضمن السجل الحالي لميناء عدن\./
  );
  if (mAstNotFound) {
    return `No container matching ${mAstNotFound[1]} was found in Aden Port records. Verify the ISO 6346 code or try MSKU9043215 or CMAU4512980.`;
  }
  const mAstReefer = text.match(
    /^يرصد نظام ميناء عدن حالياً (\d+) حاويات مبردة \(Reefer\) متصلة بسلسلة التبريد، منها (\d+) حاوية تتطلب أولوية فحص\/متابعة حرارية\.$/
  );
  if (mAstReefer) {
    return `Aden Port is currently tracking ${mAstReefer[1]} active reefer containers on the cold-chain grid, with ${mAstReefer[2]} unit(s) flagged for priority thermal inspection.`;
  }
  const mAstBerth = text.match(
    /^إشغال الأرصفة الحالي في ميناء عدن: (\d+) أرصفة مشغولة و(\d+) أرصفة متاحة للرسو/
  );
  if (mAstBerth) {
    return `Current Aden Port berth occupancy: ${mAstBerth[1]} occupied berths and ${mAstBerth[2]} available berths across ACT Container Terminal, Ma'alla Terminal, and Oil Harbor (Buraika).`;
  }
  const mAstTraffic = text.match(
    /^الملاحة مفتوحة في ميناء عدن\. يتتبع برج المراقبة VTS حالياً (\d+) سفن راسية على الأرصفة، (\d+) سفن قادمة في البحر، و(\d+) سفن في منطقة المخطاف الخارجي\. أقرب سفينة قادمة هي (.+?) على بُعد (\d+) ميل بحري\.$/
  );
  if (mAstTraffic) {
    const closestName = mAstTraffic[4] === 'لا توجد' ? 'None' : mAstTraffic[4];
    return `Navigation is open at Port of Aden. VTS Radar currently tracks ${mAstTraffic[1]} berthed vessels, ${mAstTraffic[2]} inbound vessels at sea, and ${mAstTraffic[3]} vessels at outer anchorage. Closest inbound vessel: ${closestName} (${mAstTraffic[5]} NM).`;
  }
  if (text.startsWith('تُحسب تعرفة ميناء عدن حسب مقاس الحاوية')) {
    return 'Aden Port tariffs are calculated by container size (20ft or 40ft), cargo type (Dry: 7 free days; Reefer: 4 free days + daily 440V shore power), progressive yard demurrage, and Customs X-Ray scanning fees.';
  }
  if (text.startsWith('تم العثور على') && text.includes('دليل البضائع المحظورة')) {
    const cnt = text.match(/(\d+)/)?.[1] ?? '';
    return `Found ${cnt} matching item(s) in the Aden Port Customs Restricted & Prohibited Goods Catalog:`;
  }
  if (text.startsWith('يحتوي دليل الجمارك المدمج على')) {
    const cnt = text.match(/(\d+)/)?.[1] ?? '';
    return `The built-in Aden Port Customs guide covers ${cnt} regulated commodity categories (cold-chain pharmaceuticals, solar PV & lithium batteries, drones, fertilizers, and petroleum).`;
  }

  // 9. Assistant Highlight labels
  if (text === 'السفينة / المحطة') return 'Vessel / Terminal';
  if (text === 'الوزن القائم') return 'Gross Weight';
  if (text === 'الرسوم المقدّرة') return 'Estimated Charges';
  if (text === 'أهلية الخروج (Gate-Out)') return 'Gate-Out Readiness';
  if (text === 'ملاحظة المفتش الجمركي') return 'Inspector Note';
  if (text === 'الموقع والرصيف') return 'Berth / Location';
  if (text === 'ميناء القدوم') return 'Origin Port';
  if (text === 'السعة / الغاطس') return 'Capacity / Draft';
  if (text === 'الحاويات المسجلة عليها') return 'Tracked Containers Aboard';
  if (text === 'الإجمالي التقديري') return 'Estimated Total';
  if (text === 'رسوم المناولة والأمن (THC + ISPS)') return 'THC + ISPS Security';
  if (text === 'أرضيات التخزين والكهرباء') return 'Demurrage & Reefer Power';
  if (text === 'الأرصفة المشغولة / المتاحة') return 'Occupied / Available Berths';
  if (text === 'أقرب رقم مطابق') return 'Closest Match';
  if (text === 'أقرب سفينة مطابقة') return 'Closest Vessel';
  if (text === 'البيانات المتاحة للاستعلام الفوري') return 'Live Data Available';
  if (text === 'إجمالي الحاويات المسجلة') return 'Total Registered Containers';
  if (text === 'السفن الراسية (Berthed)') return 'Berthed Vessels';
  if (text === 'السفن القادمة (At Sea)') return 'Inbound Vessels (At Sea)';
  if (text === 'منطقة المخطاف (Anchorage)') return 'At Anchorage';
  if (text === 'مثال: حاوية 40ft جافة (10 أيام + X-Ray)')
    return 'Sample: 40ft Dry (10 days + X-Ray)';
  if (text === 'مثال: حاوية 40ft مبردة (6 أيام + كهرباء)')
    return 'Sample: 40ft Reefer (6 days + Power)';

  // 10. Dynamic server audit log details
  const mBerthAlloc = text.match(
    /^تخصيص (.+?) للسفينة (.+?) مع المعدات \((.+?)\)$/
  );
  if (mBerthAlloc) {
    const cranes = mBerthAlloc[3] === 'القياسية' ? 'Standard' : mBerthAlloc[3];
    return `Allocated ${translateDomainText(mBerthAlloc[1], 'en')} to ${mBerthAlloc[2]} with equipment (${cranes})`;
  }
  const mTugDispatch = text.match(
    /^توجيه (.+?) والمرشد (.+?) لمهمة "(.+?)" للسفينة (.+?)$/
  );
  if (mTugDispatch) {
    return `Dispatched ${translateDomainText(mTugDispatch[1], 'en')} & Pilot ${translateDomainText(mTugDispatch[2], 'en')} for "${translateDomainText(mTugDispatch[3], 'en')}" on ${mTugDispatch[4]}`;
  }
  const mXrayAudit = text.match(
    /^إحالة الحاوية ([A-Z0-9]+) \((.+?)\) للفحص بالأشعة — (.+)$/
  );
  if (mXrayAudit) {
    return `Flagged container ${mXrayAudit[1]} (HS ${mXrayAudit[2]}) for X-Ray scan — ${translateDomainText(mXrayAudit[3], 'en')}`;
  }
  const mPhysAudit = text.match(
    /^إحالة الحاوية ([A-Z0-9]+) \((.+?)\) للمعاينة الفعلية — (.+)$/
  );
  if (mPhysAudit) {
    return `Flagged container ${mPhysAudit[1]} (HS ${mPhysAudit[2]}) for physical inspection — ${translateDomainText(mPhysAudit[3], 'en')}`;
  }
  const mNoteAudit = text.match(
    /^توثيق ملاحظة المفتش على الحاوية ([A-Z0-9]+): (.+)$/
  );
  if (mNoteAudit) {
    return `Recorded inspector note on container ${mNoteAudit[1]}: ${translateDomainText(mNoteAudit[2], 'en')}`;
  }
  const mClearedAudit = text.match(
    /^اعتماد البيان الجمركي (.+?) للحاوية ([A-Z0-9]+) \(المستورد: (.+?)\)(?: — ملاحظة المفتش: (.+))?$/
  );
  if (mClearedAudit) {
    const base = `Approved customs declaration ${mClearedAudit[1]} for container ${mClearedAudit[2]} (Importer: ${translateDomainText(mClearedAudit[3], 'en')})`;
    return mClearedAudit[4]
      ? `${base} — Inspector Note: ${translateDomainText(mClearedAudit[4], 'en')}`
      : base;
  }
  const mGateAudit = text.match(
    /^إصدار تصريح الخروج الإلكتروني (.+?) للحاوية ([A-Z0-9]+) \(المستورد: (.+?)\)(?: بعد استيفاء الفسح الجمركي وسداد الرسوم)?$/
  );
  if (mGateAudit) {
    return `Issued digital Gate-Out permit ${mGateAudit[1]} for container ${mGateAudit[2]} (Importer: ${translateDomainText(mGateAudit[3], 'en')})`;
  }
  const mGateScanAudit = text.match(
    /^فحص الرمز \((.+?)\) عند بوابة الخروج: (مقبول — مسموح بالخروج|مرفوض — غير مسدد|مرفوض — قيد الفحص الجمركي|رمز غير صالح أو منتهٍ) — (.+)$/
  );
  if (mGateScanAudit) {
    const scanned = mGateScanAudit[1] === 'فارغ' ? 'Empty' : mGateScanAudit[1];
    return `Gate scan (${scanned}): ${translateDomainText(mGateScanAudit[2], 'en')} — ${translateDomainText(mGateScanAudit[3], 'en')}`;
  }
  const mGateBlockedErr = text.match(
    /^لا يمكن إصدار تصريح الخروج للحاوية ([A-Z0-9]+): (.+?)\.?$/
  );
  if (mGateBlockedErr) {
    return `Cannot issue Gate-Out permit for ${mGateBlockedErr[1]}: ${translateDomainText(mGateBlockedErr[2], 'en')}.`;
  }
  const mGateVerifiedOk = text.match(
    /^تم التحقق بنجاح: الحاوية ([A-Z0-9]+) مفسوحة جمركياً ومسددة الرسوم \((.+?)\) بموجب تصريح البوابة (.+?)\.?$/
  );
  if (mGateVerifiedOk) {
    const rcpt = mGateVerifiedOk[2] === 'مُسدد' ? 'Settled' : mGateVerifiedOk[2];
    return `Verified: Container ${mGateVerifiedOk[1]} is customs cleared and fees settled (${rcpt}) under Gate-Out Permit ${mGateVerifiedOk[3]}.`;
  }
  const mGateBlockedExit = text.match(
    /^توقف خروج الحاوية ([A-Z0-9]+): (.+?)\.?$/
  );
  if (mGateBlockedExit) {
    return `Exit blocked for container ${mGateBlockedExit[1]}: ${translateDomainText(mGateBlockedExit[2], 'en')}.`;
  }
  const mGateUnpaidExit = text.match(
    /^الحاوية ([A-Z0-9]+) مفسوحة جمركياً ولكن لم يتم سداد الرسوم المينائية بعد \((.+?)\)\.?$/
  );
  if (mGateUnpaidExit) {
    return `Container ${mGateUnpaidExit[1]} is customs cleared, but port fees remain unpaid (${translateDomainText(mGateUnpaidExit[2], 'en')}).`;
  }
  const mGateNotReg = text.match(
    /^الرمز "(.+?)" غير مسجل في منظومة تصاريح ميناء عدن أو منتهي الصلاحية\.?$/
  );
  if (mGateNotReg) {
    return `Code "${mGateNotReg[1]}" is not registered in the Port of Aden pass registry or has expired.`;
  }
  if (text.startsWith('عدم تطابق بيانات رمز QR')) {
    return 'QR payload mismatch with official container or customs declaration records — suspected tampering.';
  }
  if (text.startsWith('تنسيق رمز QR غير مطابق')) {
    return 'QR payload format does not match the Port of Aden (YEADE) standard or appears tampered.';
  }

  return null;
}

/**
 * Translates any Arabic domain string (from datasets, calculators, simulation, or server)
 * into natural maritime English when `lang === 'en'`, preserving exact codes (IMO, ISO, HS, B/L, GPS).
 */
export function translateDomainText(
  text: string | undefined | null,
  lang: AppLang
): string {
  if (!text) return '';
  if (lang === 'ar') return text;

  const trimmed = text.trim();
  if (!trimmed) return text;

  // Fast path: exact match
  if (EXACT_AR_TO_EN[trimmed]) {
    return EXACT_AR_TO_EN[trimmed];
  }

  // No Arabic characters -> return verbatim (codes, English names, numbers)
  if (!/[\u0600-\u06FF]/.test(trimmed)) {
    return text;
  }

  // Structured dynamic pattern match
  const patternHit = translateCompoundPatterns(trimmed);
  if (patternHit) {
    return patternHit;
  }

  // Try splitting on " · " to translate each segment cleanly
  if (trimmed.includes(' · ')) {
    return trimmed
      .split(' · ')
      .map((part) => translateDomainText(part, 'en'))
      .join(' · ');
  }

  // Fallback: replace known exact phrases & maritime glossary fragments
  let result = translateMonthShort(trimmed);
  for (const [arKey, enVal] of Object.entries(EXACT_AR_TO_EN)) {
    if (arKey.length >= 6 && result.includes(arKey)) {
      result = result.split(arKey).join(enVal);
    }
  }
  for (const [regex, replacement] of PHRASE_REPLACEMENTS) {
    result = result.replace(regex, replacement);
  }
  return result.replace(/\s{2,}/g, ' ').trim();
}
