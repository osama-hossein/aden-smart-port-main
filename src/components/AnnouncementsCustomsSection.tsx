import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FileCheck2,
  PhoneCall,
  Radio,
  ShieldAlert,
} from 'lucide-react';
import {
  CustomsDocument,
  PortAnnouncement,
  VtsContact,
} from '../types/port';
import { useLanguage } from '../i18n/LanguageContext';

interface AnnouncementsCustomsSectionProps {
  announcements: PortAnnouncement[];
  documents: CustomsDocument[];
  vtsContacts: VtsContact[];
}

export function AnnouncementsCustomsSection({
  announcements,
  documents,
  vtsContacts,
}: AnnouncementsCustomsSectionProps) {
  const { t, tx, isAr } = useLanguage();
  const [expandedId, setExpandedId] = useState<string>(announcements[0]?.id ?? '');
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({
    'doc-1': true,
    'doc-2': true,
  });

  const toggleDoc = (id: string) => {
    setCheckedDocs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const completedMandatoryCount = documents.filter(
    (d) => d.mandatory && checkedDocs[d.id]
  ).length;
  const totalMandatoryCount = documents.filter((d) => d.mandatory).length;

  return (
    <section
      id="announcements"
      className="scroll-mt-20 py-12 lg:py-14 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8"
    >
      <div className="mb-8">
        <p className="text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] mb-1.5">
          {t(
            'التعاميم الرسمية · إجراءات الجمارك · برج المراقبة البحرية',
            'Official Circulars · Customs Procedures · Marine VTS Control'
          )}
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A192F] dark:text-slate-100 text-balance">
          {t(
            'إعلانات ميناء عدن ودليل التخليص والطوارئ البحرية',
            'Aden Port Circulars, Clearance Checklist & VTS Emergency Contacts'
          )}
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Primary Column (7 cols): Official Circulars & Customs Documents */}
        <div className="lg:col-span-7 space-y-8">
          {/* Official Circulars */}
          <div>
            <h3 className="font-display text-lg font-bold text-[#0A192F] dark:text-slate-100 mb-4">
              {t('التعاميم والإعلانات الملاحية الصادرة', 'Issued Maritime Notices & Circulars')}
            </h3>
            <div className="maritime-card rounded-xl divide-y divide-slate-200 dark:divide-teal-300/10 overflow-hidden">
              {announcements.map((ann) => {
                const isOpen = expandedId === ann.id;
                return (
                  <article key={ann.id} className="p-5">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mb-2">
                      <span className="font-bold text-[#0F766E] dark:text-[#14B8A6]">
                        {tx(ann.circularNo)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{tx(ann.categoryAr)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tx(ann.dateAr)}</span>
                      {ann.priority === 'high' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#A97B22] dark:text-[#DFB55B]">
                            {t('تعميم عاجل', 'Urgent Notice')}
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? '' : ann.id)}
                      aria-expanded={isOpen}
                      className="w-full text-start flex items-start justify-between gap-4 cursor-pointer group"
                    >
                      <h4 className="font-display text-base font-bold text-[#0A192F] dark:text-slate-100 group-hover:text-[#0F766E] dark:group-hover:text-[#DFB55B] transition-colors leading-snug">
                        {tx(ann.titleAr)}
                      </h4>
                      <span className="text-slate-400 group-hover:text-[#0A192F] dark:group-hover:text-white shrink-0 mt-0.5">
                        {isOpen ? (
                          <ChevronUp className="w-5 h-5" />
                        ) : (
                          <ChevronDown className="w-5 h-5" />
                        )}
                      </span>
                    </button>

                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                      {tx(ann.summaryAr)}
                    </p>

                    {isOpen && (
                      <div className="mt-4 pt-4 border-t border-slate-100 dark:border-teal-300/10 space-y-2">
                        <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                          {tx(ann.bodyAr)}
                        </p>
                        <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                          {t('الجهة المصدرة:', 'Issuing Department:')}{' '}
                          <strong className="text-[#0A192F] dark:text-slate-200">
                            {tx(ann.issuingDeptAr)}
                          </strong>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>

          {/* Customs Clearance Documents Interactive Checklist */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="font-display text-lg font-bold text-[#0A192F] dark:text-slate-100 flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-[#0F766E] dark:text-[#14B8A6]" />
                <span>
                  {t(
                    'الوثائق المطلوبة للتخليص الجمركي في ميناء عدن',
                    'Required Documents for Customs Clearance at Aden Port'
                  )}
                </span>
              </h3>
              <span className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                {t('جاهزية الوثائق الإلزامية:', 'Mandatory Documents Ready:')}{' '}
                <strong className="text-[#0F766E] dark:text-[#14B8A6]">
                  {completedMandatoryCount} / {totalMandatoryCount}
                </strong>
              </span>
            </div>

            <div className="maritime-card rounded-xl divide-y divide-slate-100 dark:divide-teal-300/10 overflow-hidden">
              {documents.map((doc) => {
                const checked = Boolean(checkedDocs[doc.id]);
                return (
                  <label
                    key={doc.id}
                    className="p-4 flex items-start gap-3.5 hover:bg-slate-50/70 dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDoc(doc.id)}
                      className="mt-1 w-4 h-4 accent-[#14B8A6] rounded cursor-pointer shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-display text-sm font-bold text-[#0A192F] dark:text-slate-100">
                          {isAr ? doc.titleAr : doc.titleEn}
                        </span>
                        <span className="font-mono-num text-xs text-slate-400">
                          ({doc.code})
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          ·{' '}
                          {doc.mandatory
                            ? t('وثيقة إلزامية', 'Mandatory')
                            : t('حسب نوع البضاعة', 'Cargo-Dependent')}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {tx(doc.descriptionAr)}
                      </p>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        {t('جهة الإصدار:', 'Issued By:')} {tx(doc.issuedByAr)}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Secondary Column (5 cols): VTS Marine Control & Emergency Contacts */}
        <aside className="lg:col-span-5 bg-[#0A192F] dark:bg-[#061121] text-white border border-teal-300/20 rounded-xl p-6 space-y-6">
          <div className="pb-4 border-b border-white/10">
            <div className="flex items-center gap-2 text-[#DFB55B] text-xs font-semibold mb-1.5">
              <Radio className="w-4 h-4" />
              <span>
                {t(
                  'الاتصالات البحرية والإرشاد — خليج عدن',
                  'Maritime Communications & Pilotage — Gulf of Aden'
                )}
              </span>
            </div>
            <h3 className="font-display text-xl font-bold text-white">
              {t('برج المراقبة البحرية (VTS) والطوارئ', 'VTS Control Tower & Emergency Channels')}
            </h3>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
              {t(
                'قنوات الاتصال المعتمدة لربابنة السفن والوكلاء الملاحيين في حالات الدخول، طلب الإرشاد، المخطاف، والطوارئ البحرية على مدار 24 ساعة.',
                'Official 24/7 communication channels for vessel masters and shipping agents covering harbor approach, pilotage requests, anchorage, and maritime emergencies.'
              )}
            </p>
          </div>

          <div className="divide-y divide-white/10">
            {vtsContacts.map((contact) => {
              const Icon =
                contact.type === 'vhf'
                  ? Radio
                  : contact.type === 'emergency'
                    ? ShieldAlert
                    : PhoneCall;

              return (
                <div key={contact.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            contact.type === 'emergency'
                              ? 'text-red-400'
                              : contact.type === 'vhf'
                                ? 'text-[#DFB55B]'
                                : 'text-teal-400'
                          }`}
                        />
                        <span className="text-sm font-bold text-white">
                          {tx(contact.unitAr)}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400">
                        {tx(contact.secondaryInfo)}
                      </div>
                      <div className="text-[11px] text-teal-300/90">
                        {tx(contact.availabilityAr)}
                      </div>
                    </div>

                    <div
                      className={`font-mono-num text-sm font-bold shrink-0 ${
                        contact.type === 'emergency'
                          ? 'text-red-300'
                          : 'text-[#DFB55B]'
                      }`}
                    >
                      {contact.channelOrPhone}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-white/10 text-xs text-slate-300 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">
                {t('موقع برج الإرشاد (التواهي)', 'Pilot Tower Coordinates (Al-Tawahi)')}
              </span>
              <span className="font-mono-num text-white">12°47′18″N 044°58′54″E</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">
                {t('رمز الميناء الدولي (UN/LOCODE)', 'International Port Code (UN/LOCODE)')}
              </span>
              <span className="font-mono-num text-white">YEADE</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">
                {t('معدل عمق القناة الملاحية', 'Approach Channel Depth')}
              </span>
              <span className="font-mono-num text-white">16.0 Meters (CD)</span>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
