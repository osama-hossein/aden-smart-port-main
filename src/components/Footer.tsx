import { useLanguage } from '../i18n/LanguageContext';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="print-hide bg-[#061121] text-slate-300 border-t border-teal-300/15">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="font-display text-base font-bold text-white">
            {t(
              'مؤسسة موانئ خليج عدن اليمنية — بوابة عدن البحرية ونظام إدارة الميناء الذكي',
              'Yemen Gulf of Aden Ports Corporation — Aden Smart Port & Maritime Gateway'
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {t(
              'التواهي، عدن — الجمهورية اليمنية · الرمز البحري الدولي UN/LOCODE: YEADE',
              'Al-Tawahi, Aden — Republic of Yemen · International UN/LOCODE: YEADE'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
          <a href="#terminals" className="hover:text-[#DFB55B] transition-colors">
            {t('المحطات والأرصفة', 'Terminals & Berths')}
          </a>
          <a href="#vessels" className="hover:text-[#DFB55B] transition-colors">
            {t('جدول السفن', 'Vessel Schedule')}
          </a>
          <a href="#tracker" className="hover:text-[#DFB55B] transition-colors">
            {t('تتبع الحاويات', 'Container Tracker')}
          </a>
          <a href="#reefer-compliance" className="hover:text-[#DFB55B] transition-colors">
            {t('سلسلة التبريد والمقيدات', 'Reefer & Compliance')}
          </a>
          <a href="#tariff" className="hover:text-[#DFB55B] transition-colors">
            {t('حاسبة التعرفة', 'Tariff Calculator')}
          </a>
          <a href="#announcements" className="hover:text-[#DFB55B] transition-colors">
            {t('التعاميم والجمارك', 'Circulars & Customs')}
          </a>
        </div>
      </div>
    </footer>
  );
}
