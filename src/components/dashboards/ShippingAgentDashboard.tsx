import { FormEvent, useState } from 'react';
import { Download, Lock, PackagePlus, PlusCircle, Ship } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  ContainerRecord,
  ContainerSpecType,
  SeaRouteCorridor,
  TerminalId,
  UserAccount,
  Vessel,
} from '../../types/port';

interface ShippingAgentDashboardProps {
  currentUser: UserAccount;
  vessels: Vessel[];
  containers: ContainerRecord[];
  onSubmitVessel: (payload: {
    name: string;
    imo: string;
    shippingLine: string;
    originPortAr: string;
    terminalId: TerminalId;
    routeCorridor: SeaRouteCorridor;
    etaHours: number;
    speedKnots: number;
    draftMeters: number;
    cargoSummaryAr: string;
  }) => Promise<void>;
  onUploadManifest: (payload: {
    vesselId: string;
    containerNo: string;
    billOfLading: string;
    specType: ContainerSpecType;
    temperatureC?: number;
    grossWeightKg: number;
    hsCode: string;
    importerId: string;
    importerNameAr: string;
    cargoManifestAr: string;
    customsValueUsd: number;
  }) => Promise<void>;
  onExportVesselsCsv?: () => void;
  onExportManifestsCsv?: () => void;
}

const KNOWN_IMPORTERS = [
  { id: 'IMP-HSA-001', name: 'مجموعة هائل سعيد أنعم وشركاه للتجارة' },
  { id: 'IMP-RUW-002', name: 'شركة الرويشان للاستيراد والتبريد الغذائي' },
  { id: 'IMP-YPH-003', name: 'الشركة اليمنية للأدوية والمستلزمات الطبية (عدن)' },
  { id: 'IMP-AISI-004', name: 'مؤسسة العيسي للتجارة والمقاولات الكهربائية' },
];

export function ShippingAgentDashboard({
  currentUser,
  vessels,
  containers,
  onSubmitVessel,
  onUploadManifest,
  onExportVesselsCsv,
  onExportManifestsCsv,
}: ShippingAgentDashboardProps) {
  const { t, tx, isAr } = useLanguage();
  const [activeTab, setActiveTab] = useState<'fleet' | 'new_vessel' | 'new_manifest'>('fleet');

  // New Vessel Form State
  const [vName, setVName] = useState('');
  const [vImo, setVImo] = useState('');
  const [vLine, setVLine] = useState('Maersk Line');
  const [vOrigin, setVOrigin] = useState(
    isAr ? 'جبل علي - الإمارات' : 'Jebel Ali - UAE'
  );
  const [vTerminal, setVTerminal] = useState<TerminalId>('act');
  const [vCorridor, setVCorridor] = useState<SeaRouteCorridor>('uae_gulf');
  const [vEtaHours, setVEtaHours] = useState(18);
  const [vSpeed, setVSpeed] = useState(15.2);
  const [vDraft, setVDraft] = useState(12.5);
  const [vCargo, setVCargo] = useState(
    isAr
      ? 'حاويات استيراد تجارية ومبردة'
      : 'Commercial & Reefer Import Containers'
  );
  const [vesselMsg, setVesselMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // New Manifest Form State
  const [mVesselId, setMVesselId] = useState(vessels[0]?.id ?? '');
  const [mContainerNo, setMContainerNo] = useState('');
  const [mBl, setMBl] = useState('');
  const [mSpec, setMSpec] = useState<ContainerSpecType>("40' High Cube");
  const [mTemp, setMTemp] = useState(-18);
  const [mWeight, setMWeight] = useState(24500);
  const [mHsCode, setMHsCode] = useState('8504.40');
  const [mImporterId, setMImporterId] = useState(KNOWN_IMPORTERS[0].id);
  const [mDesc, setMDesc] = useState('');
  const [mValue, setMValue] = useState(95000);
  const [manifestMsg, setManifestMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const inputCls =
    'w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-teal-300/20 bg-slate-50 dark:bg-[#061121] text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-[#0A192F] focus:outline-none focus:border-[#14B8A6]';

  const handleVesselSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setVesselMsg(null);
    try {
      await onSubmitVessel({
        name: vName,
        imo: vImo,
        shippingLine: vLine,
        originPortAr: vOrigin,
        terminalId: vTerminal,
        routeCorridor: vCorridor,
        etaHours: vEtaHours,
        speedKnots: vSpeed,
        draftMeters: vDraft,
        cargoSummaryAr: vCargo,
      });
      setVesselMsg({
        type: 'ok',
        text: t(
          `تم إدراج السفينة ${vName.toUpperCase()} في جدول الملاحة والخريطة البحرية الحية بنجاح.`,
          `Vessel ${vName.toUpperCase()} registered in the sailing schedule and live sea map.`
        ),
      });
      setVName('');
      setVImo('');
    } catch (err) {
      setVesselMsg({
        type: 'err',
        text:
          err instanceof Error
            ? tx(err.message)
            : t('تعذر تسجيل السفينة.', 'Unable to submit vessel schedule.'),
      });
    }
  };

  const handleManifestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setManifestMsg(null);
    const chosenVessel = mVesselId || vessels[0]?.id;
    const importerObj =
      KNOWN_IMPORTERS.find((i) => i.id === mImporterId) ?? KNOWN_IMPORTERS[0];
    try {
      await onUploadManifest({
        vesselId: chosenVessel,
        containerNo: mContainerNo,
        billOfLading: mBl,
        specType: mSpec,
        temperatureC: mSpec === "40' Reefer" ? mTemp : undefined,
        grossWeightKg: mWeight,
        hsCode: mHsCode,
        importerId: importerObj.id,
        importerNameAr: importerObj.name,
        cargoManifestAr: mDesc,
        customsValueUsd: mValue,
      });
      setManifestMsg({
        type: 'ok',
        text: t(
          `تم رفع مانيفست الحاوية ${mContainerNo.toUpperCase()} وإرساله للجمارك والمستورد بنجاح.`,
          `Manifest for container ${mContainerNo.toUpperCase()} uploaded and transmitted to Customs and the Importer.`
        ),
      });
      setMContainerNo('');
      setMBl('');
      setMDesc('');
    } catch (err) {
      setManifestMsg({
        type: 'err',
        text:
          err instanceof Error
            ? tx(err.message)
            : t('تعذر رفع المانيفست.', 'Unable to upload container manifest.'),
      });
    }
  };

  return (
    <div className="bg-[#F8FAFC] dark:bg-[#061121] min-h-[75vh]">
      <div className="bg-[#0A192F] text-white border-b border-teal-300/15">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#DFB55B] mb-1.5">
                <Lock className="w-4 h-4" />
                <span>
                  {t(
                    'بوابة الوكيل الملاحي المعزولة · معرف الوكالة:',
                    'Isolated Shipping Agent Portal · Agency ID:'
                  )}{' '}
                  <span className="font-mono-num">{currentUser.agencyId}</span>
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">
                {tx(currentUser.organizationAr)}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {t(
                  'تُعرض هنا فقط السفن والحاويات المسجلة ضمن وكالتك الملاحية — يمكنك تقديم جداول السفن القادمة ورفع المانيفست قبل الوصول.',
                  'Only vessels and containers assigned to your agency are displayed here — submit inbound vessel schedules and upload pre-arrival manifests.'
                )}
              </p>
            </div>

            <div className="flex flex-col items-start lg:items-end gap-4">
              <div className="flex items-center gap-6 text-xs">
                <div>
                  <div className="text-slate-400">
                    {t('سفن وكالتك النشطة', 'Active Agency Vessels')}
                  </div>
                  <div
                    data-testid="agent-vessel-count"
                    className="font-mono-num text-2xl font-bold text-[#DFB55B]"
                  >
                    {vessels.length}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">
                    {t('الحاويات المسجلة', 'Registered Containers')}
                  </div>
                  <div className="font-mono-num text-2xl font-bold text-teal-300">
                    {containers.length}
                  </div>
                </div>
              </div>

              {(onExportVesselsCsv || onExportManifestsCsv) && (
                <div className="flex flex-wrap items-center gap-2">
                  {onExportVesselsCsv && (
                    <button
                      type="button"
                      onClick={onExportVesselsCsv}
                      data-testid="export-vessels-csv-btn"
                      className="px-3 py-1.5 rounded-lg border border-teal-300/25 bg-[#112240] hover:border-[#DFB55B] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#DFB55B]" />
                      <span>
                        {t('تصدير سفن الوكالة CSV', 'Export Agency Vessels CSV')}
                      </span>
                    </button>
                  )}
                  {onExportManifestsCsv && (
                    <button
                      type="button"
                      onClick={onExportManifestsCsv}
                      data-testid="export-manifests-csv-btn"
                      className="px-3 py-1.5 rounded-lg border border-teal-300/25 bg-[#112240] hover:border-[#DFB55B] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-teal-300" />
                      <span>
                        {t('تصدير المانيفست CSV', 'Export Manifests CSV')}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div
            role="tablist"
            aria-label={t(
              'أقسام بوابة الوكيل الملاحي',
              'Shipping Agent Portal Sections'
            )}
            className="mt-6 flex items-center gap-2 overflow-x-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'fleet'}
              onClick={() => setActiveTab('fleet')}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg whitespace-nowrap cursor-pointer ${
                activeTab === 'fleet'
                  ? 'bg-[#D4AF37] text-[#061121]'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              {t(
                `سفن وحاويات الوكالة (${vessels.length})`,
                `Agency Fleet & Containers (${vessels.length})`
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'new_vessel'}
              onClick={() => setActiveTab('new_vessel')}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                activeTab === 'new_vessel'
                  ? 'bg-[#D4AF37] text-[#061121]'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>
                {t('تقديم جدول سفينة قادمة', 'Submit Inbound Vessel')}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'new_manifest'}
              onClick={() => setActiveTab('new_manifest')}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                activeTab === 'new_manifest'
                  ? 'bg-[#D4AF37] text-[#061121]'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              <PackagePlus className="w-4 h-4" />
              <span>
                {t('رفع مانيفست حاوية مسبق', 'Upload Pre-Arrival Manifest')}
              </span>
            </button>
          </div>
        </div>
      </div>

      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'fleet' && (
          <div className="space-y-8">
            <div className="maritime-card rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-teal-300/15 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#0A192F] dark:text-slate-100 flex items-center gap-2">
                  <Ship className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
                  <span>
                    {t(
                      `السفن الموكلة لشركتك فقط (${vessels.length})`,
                      `Vessels Assigned to Your Agency (${vessels.length})`
                    )}
                  </span>
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-start border-collapse min-w-[780px] text-sm">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-[#061121]/80 border-b border-slate-200 dark:border-teal-300/15 text-xs font-bold text-slate-600 dark:text-slate-300">
                      <th className="py-3 px-4">
                        {t('السفينة / IMO', 'Vessel / IMO')}
                      </th>
                      <th className="py-3 px-4">
                        {t('الخط الملاحي', 'Shipping Line')}
                      </th>
                      <th className="py-3 px-4">
                        {t('ميناء القدوم', 'Port of Origin')}
                      </th>
                      <th className="py-3 px-4">
                        {t('المحطة / الرصيف', 'Terminal / Berth')}
                      </th>
                      <th className="py-3 px-4">
                        {t('الموقع والحالة', 'Position & Status')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-teal-300/10">
                    {vessels.map((v) => (
                      <tr
                        key={v.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03]"
                      >
                        <td className="py-3 px-4">
                          <div className="font-display font-bold text-[#0A192F] dark:text-slate-100">
                            {v.name}
                          </div>
                          <div className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                            {v.imo}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                          {v.shippingLine}
                        </td>
                        <td className="py-3 px-4 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                          {tx(v.originPortAr)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                          {tx(v.berthLabelAr)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                          {tx(v.currentLocationAr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="maritime-card rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-teal-300/15">
                <h2 className="font-display text-base font-bold text-[#0A192F] dark:text-slate-100">
                  {t(
                    `مانيفست الحاويات التابعة لسفن وكالتك (${containers.length})`,
                    `Container Manifests for Agency Vessels (${containers.length})`
                  )}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-start border-collapse min-w-[820px] text-sm">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-[#061121]/80 border-b border-slate-200 dark:border-teal-300/15 text-xs font-bold text-slate-600 dark:text-slate-300">
                      <th className="py-3 px-4">
                        {t('رقم الحاوية / B/L', 'Container No. / B/L')}
                      </th>
                      <th className="py-3 px-4">{t('السفينة', 'Vessel')}</th>
                      <th className="py-3 px-4">{t('المستورد', 'Importer')}</th>
                      <th className="py-3 px-4">
                        {t('HS Code والبضاعة', 'HS Code & Cargo')}
                      </th>
                      <th className="py-3 px-4">{t('النوع', 'Type')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-teal-300/10">
                    {containers.map((c) => (
                      <tr
                        key={c.containerNo}
                        className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03]"
                      >
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-mono-num font-bold text-[#0A192F] dark:text-slate-100">
                            {c.containerNo}
                          </div>
                          <div className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                            {c.billOfLading}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {c.vesselName}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                          {tx(c.importerNameAr)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 max-w-sm">
                          <span className="font-mono-num font-bold text-[#0F766E] dark:text-[#14B8A6] me-1.5">
                            {c.hsCode}
                          </span>
                          {tx(c.cargoManifestAr)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {c.specType}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'new_vessel' && (
          <form
            onSubmit={handleVesselSubmit}
            className="maritime-card rounded-xl p-6 max-w-3xl space-y-5"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-[#0A192F] dark:text-slate-100">
                {t(
                  'تقديم إشعار وصول وجدول سفينة قادمة جديدة',
                  'Submit Pre-Arrival Notice & Inbound Vessel Schedule'
                )}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t(
                  `تُسجل السفينة تلقائياً باسم وكالتك (${currentUser.organizationAr}) وتظهر مباشرة على خريطة التتبع البحري الحي.`,
                  `The vessel is automatically registered under your agency (${tx(currentUser.organizationAr)}) and appears immediately on the Live Sea Map.`
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="ag-v-name"
                  className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                >
                  {t('اسم السفينة (بالإنجليزية)', 'Vessel Name (English)')}
                </label>
                <input
                  id="ag-v-name"
                  type="text"
                  required
                  value={vName}
                  onChange={(e) => setVName(e.target.value)}
                  placeholder="MAERSK CRATER"
                  className={inputCls}
                />
              </div>
              <div>
                <label
                  htmlFor="ag-v-imo"
                  className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                >
                  {t('رقم IMO الدولي', 'International IMO Number')}
                </label>
                <input
                  id="ag-v-imo"
                  type="text"
                  required
                  value={vImo}
                  onChange={(e) => setVImo(e.target.value)}
                  placeholder="IMO 9821445"
                  className={`${inputCls} font-mono-num`}
                />
              </div>
              <div>
                <label
                  htmlFor="ag-v-line"
                  className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                >
                  {t('الخط الملاحي', 'Shipping Line')}
                </label>
                <input
                  id="ag-v-line"
                  type="text"
                  required
                  value={vLine}
                  onChange={(e) => setVLine(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label
                  htmlFor="ag-v-origin"
                  className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                >
                  {t('ميناء القدوم', 'Port of Origin')}
                </label>
                <input
                  id="ag-v-origin"
                  type="text"
                  required
                  value={vOrigin}
                  onChange={(e) => setVOrigin(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label
                  htmlFor="ag-v-terminal"
                  className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                >
                  {t('المحطة المستهدفة في عدن', 'Destination Terminal in Aden')}
                </label>
                <select
                  id="ag-v-terminal"
                  value={vTerminal}
                  onChange={(e) => setVTerminal(e.target.value as TerminalId)}
                  className={inputCls}
                >
                  <option value="act">
                    {t(
                      'محطة عدن للحاويات (ACT)',
                      'Aden Container Terminal (ACT)'
                    )}
                  </option>
                  <option value="maalla">
                    {t(
                      'ميناء المعلا (الرصيف التجاري)',
                      "Ma'alla Terminal (Commercial Quay)"
                    )}
                  </option>
                  <option value="oil_harbor">
                    {t('ميناء الزيت (البريقة)', 'Oil Harbor (Al-Buraikah)')}
                  </option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="ag-v-corridor"
                  className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                >
                  {t('المسار الملاحي البحري', 'Maritime Route Corridor')}
                </label>
                <select
                  id="ag-v-corridor"
                  value={vCorridor}
                  onChange={(e) => setVCorridor(e.target.value as SeaRouteCorridor)}
                  className={inputCls}
                >
                  <option value="uae_gulf">
                    {t(
                      'خط الخليج العربي (الإمارات / عُمان)',
                      'Arabian Gulf Corridor (UAE / Oman)'
                    )}
                  </option>
                  <option value="china_india">
                    {t(
                      'خط الشرق الأقصى والهند (شنغهاي / مومباي)',
                      'Far East & India Corridor (Shanghai / Mumbai)'
                    )}
                  </option>
                  <option value="red_sea_jeddah">
                    {t(
                      'خط البحر الأحمر وباب المندب (جدة / جيبوتي)',
                      'Red Sea & Bab al-Mandab Corridor (Jeddah / Djibouti)'
                    )}
                  </option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="ag-v-eta"
                  className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                >
                  {t('الوقت المتبقي للوصول (ساعات)', 'Remaining ETA (Hours)')}
                </label>
                <input
                  id="ag-v-eta"
                  type="number"
                  min={2}
                  max={240}
                  value={vEtaHours}
                  onChange={(e) => setVEtaHours(Number(e.target.value))}
                  className={`${inputCls} font-mono-num`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="ag-v-speed"
                    className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                  >
                    {t('السرعة (عقدة)', 'Speed (Knots)')}
                  </label>
                  <input
                    id="ag-v-speed"
                    type="number"
                    step="0.1"
                    value={vSpeed}
                    onChange={(e) => setVSpeed(Number(e.target.value))}
                    className={`${inputCls} font-mono-num`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="ag-v-draft"
                    className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                  >
                    {t('الغاطس (متر)', 'Draft (Meters)')}
                  </label>
                  <input
                    id="ag-v-draft"
                    type="number"
                    step="0.1"
                    value={vDraft}
                    onChange={(e) => setVDraft(Number(e.target.value))}
                    className={`${inputCls} font-mono-num`}
                  />
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="ag-v-cargo"
                className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
              >
                {t('ملخص الشحنة', 'Cargo Summary')}
              </label>
              <input
                id="ag-v-cargo"
                type="text"
                value={vCargo}
                onChange={(e) => setVCargo(e.target.value)}
                className={inputCls}
              />
            </div>

            {vesselMsg && (
              <div
                role="status"
                className={`p-3 rounded-lg text-xs font-semibold ${
                  vesselMsg.type === 'ok'
                    ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-900 dark:text-teal-200 border border-teal-200 dark:border-teal-500/30'
                    : 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-500/30'
                }`}
              >
                {tx(vesselMsg.text)}
              </div>
            )}

            <button
              type="submit"
              className="px-6 h-11 rounded-lg bg-[#0A192F] dark:bg-[#D4AF37] hover:bg-[#112240] dark:hover:bg-[#DFB55B] text-white dark:text-[#061121] font-display text-sm font-bold cursor-pointer"
            >
              {t('إرسال جدول السفينة للميناء', 'Submit Vessel Schedule to Port')}
            </button>
          </form>
        )}

        {activeTab === 'new_manifest' && (
          <form
            onSubmit={handleManifestSubmit}
            className="maritime-card rounded-xl p-6 max-w-3xl space-y-5"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-[#0A192F] dark:text-slate-100">
                {t(
                  'رفع مانيفست حاوية مسبق قبل وصول السفينة',
                  'Upload Pre-Arrival Container Manifest'
                )}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t(
                  'يُتاح الرفع للسفن الموكلة لشركتك فقط ويُحال تلقائياً لجمارك ميناء عدن وحساب المستورد.',
                  'Submissions are restricted to vessels assigned to your agency and routed automatically to Aden Port Customs and the Importer account.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="ag-m-vessel"
                  className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                >
                  {t('السفينة (ضمن وكالتك)', 'Vessel (Your Agency)')}
                </label>
                <select
                  id="ag-m-vessel"
                  value={mVesselId || vessels[0]?.id || ''}
                  onChange={(e) => setMVesselId(e.target.value)}
                  className={inputCls}
                >
                  {vessels.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.imo})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="ag-m-iso"
                  className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                >
                  {t('رقم الحاوية (ISO 6346)', 'Container Number (ISO 6346)')}
                </label>
                <input
                  id="ag-m-iso"
                  type="text"
                  required
                  value={mContainerNo}
                  onChange={(e) => setMContainerNo(e.target.value)}
                  placeholder="MSKU7654321"
                  className={`${inputCls} font-mono-num`}
                />
              </div>
              <div>
                <label
                  htmlFor="ag-m-bl"
                  className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                >
                  {t('رقم بوليصة الشحن (B/L)', 'Bill of Lading (B/L)')}
                </label>
                <input
                  id="ag-m-bl"
                  type="text"
                  required
                  value={mBl}
                  onChange={(e) => setMBl(e.target.value)}
                  placeholder="BL-DXB-2026-7654"
                  className={`${inputCls} font-mono-num`}
                />
              </div>
              <div>
                <label
                  htmlFor="ag-m-importer"
                  className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                >
                  {t('الحساب التجاري للمستورد', 'Importer Commercial Account')}
                </label>
                <select
                  id="ag-m-importer"
                  value={mImporterId}
                  onChange={(e) => setMImporterId(e.target.value)}
                  className={inputCls}
                >
                  {KNOWN_IMPORTERS.map((imp) => (
                    <option key={imp.id} value={imp.id}>
                      {tx(imp.name)} ({imp.id})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="ag-m-spec"
                  className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                >
                  {t('نوع ومقاس الحاوية', 'Container Type & Size')}
                </label>
                <select
                  id="ag-m-spec"
                  value={mSpec}
                  onChange={(e) => setMSpec(e.target.value as ContainerSpecType)}
                  className={inputCls}
                >
                  <option value="20' Dry">20' Dry</option>
                  <option value="40' High Cube">40' High Cube</option>
                  <option value="40' Reefer">
                    {t("40' Reefer (مبردة)", "40' Reefer (Refrigerated)")}
                  </option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="ag-m-hs"
                    className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                  >
                    {t('البند الجمركي HS', 'HS Code')}
                  </label>
                  <input
                    id="ag-m-hs"
                    type="text"
                    required
                    value={mHsCode}
                    onChange={(e) => setMHsCode(e.target.value)}
                    className={`${inputCls} font-mono-num`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="ag-m-weight"
                    className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                  >
                    {t('الوزن (كجم)', 'Gross Weight (kg)')}
                  </label>
                  <input
                    id="ag-m-weight"
                    type="number"
                    value={mWeight}
                    onChange={(e) => setMWeight(Number(e.target.value))}
                    className={`${inputCls} font-mono-num`}
                  />
                </div>
              </div>
              {mSpec === "40' Reefer" && (
                <div>
                  <label
                    htmlFor="ag-m-temp"
                    className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                  >
                    {t('درجة التبريد (°C)', 'Reefer Setpoint (°C)')}
                  </label>
                  <input
                    id="ag-m-temp"
                    type="number"
                    value={mTemp}
                    onChange={(e) => setMTemp(Number(e.target.value))}
                    className={`${inputCls} font-mono-num`}
                  />
                </div>
              )}
              <div>
                <label
                  htmlFor="ag-m-val"
                  className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
                >
                  {t('القيمة الجمركية (USD)', 'Customs Value (USD)')}
                </label>
                <input
                  id="ag-m-val"
                  type="number"
                  value={mValue}
                  onChange={(e) => setMValue(Number(e.target.value))}
                  className={`${inputCls} font-mono-num`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="ag-m-desc"
                className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1"
              >
                {t(
                  'وصف البضاعة التفصيلي (Cargo Manifest)',
                  'Detailed Cargo Manifest Description'
                )}
              </label>
              <textarea
                id="ag-m-desc"
                rows={2}
                required
                value={mDesc}
                onChange={(e) => setMDesc(e.target.value)}
                placeholder={t(
                  'مثال: ألواح طاقة شمسية ومحولات كهربائية معبأة في 320 طرداً',
                  'Example: Solar PV panels and electrical inverters packed in 320 cartons'
                )}
                className="w-full p-3 rounded-lg border border-slate-300 dark:border-teal-300/20 bg-slate-50 dark:bg-[#061121] text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-[#0A192F] focus:outline-none focus:border-[#14B8A6]"
              />
            </div>

            {manifestMsg && (
              <div
                role="status"
                className={`p-3 rounded-lg text-xs font-semibold ${
                  manifestMsg.type === 'ok'
                    ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-900 dark:text-teal-200 border border-teal-200 dark:border-teal-500/30'
                    : 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-500/30'
                }`}
              >
                {tx(manifestMsg.text)}
              </div>
            )}

            <button
              type="submit"
              className="px-6 h-11 rounded-lg bg-[#0A192F] dark:bg-[#D4AF37] hover:bg-[#112240] dark:hover:bg-[#DFB55B] text-white dark:text-[#061121] font-display text-sm font-bold cursor-pointer"
            >
              {t(
                'رفع المانيفست المسبق وإرساله للجمارك',
                'Upload Pre-Arrival Manifest to Customs'
              )}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
