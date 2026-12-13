import { useState } from 'react';
import { ArrowLeft, ArrowRight, Compass, MapPin } from 'lucide-react';
import { TerminalId, TerminalInfo, Vessel } from '../types/port';
import { useLanguage } from '../i18n/LanguageContext';

interface TerminalsSectionProps {
  terminals: TerminalInfo[];
  vessels: Vessel[];
  activeTerminalFilter: TerminalId | 'all';
  onSelectTerminal: (terminalId: TerminalId) => void;
}

function TerminalImage({
  src,
  alt,
  code,
}: {
  src: string;
  alt: string;
  code: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0A192F]">
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0A192F] to-[#1D3557] text-slate-300 p-4">
          <Compass className="w-8 h-8 text-[#DFB55B] mb-2" />
          <span className="font-mono-num text-xs">{code}</span>
        </div>
      )}
      <div
        className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#06101F]/90 via-[#06101F]/40 to-transparent"
        aria-hidden="true"
      />
      <div className="absolute bottom-3 right-3 left-3 flex items-center justify-between text-xs text-white">
        <span className="font-mono-num font-medium tracking-wide text-[#DFB55B]">
          {code}
        </span>
      </div>
    </div>
  );
}

export function TerminalsSection({
  terminals,
  vessels,
  activeTerminalFilter,
  onSelectTerminal,
}: TerminalsSectionProps) {
  const { t, tx, isAr } = useLanguage();

  return (
    <section
      id="terminals"
      className="scroll-mt-20 py-14 lg:py-16 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] mb-1.5">
            {t(
              'التقسيم الجغرافي والتشغيلي — خليج عدن',
              'Geographic & Operational Divisions — Gulf of Aden'
            )}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A192F] dark:text-white text-balance">
            {t(
              'المحطات والأرصفة التشغيلية لميناء عدن',
              'Operational Terminals & Berths of Aden Port'
            )}
          </h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl">
          {t(
            'تُدار العمليات الملاحية عبر أربعة قطاعات رئيسية متخصصة في حاويات المياه العميقة، البضائع العامة والحبوب، المشتقات النفطية، ومنطقة الانتظار البحري.',
            'Port operations are organized across four specialized maritime zones: deep-water containers, general cargo & bulk grain, petroleum tankers, and offshore anchorage.'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {terminals.map((terminal) => {
          const vesselCount = vessels.filter(
            (v) => v.terminalId === terminal.id && v.status !== 'departed'
          ).length;
          const isSelected = activeTerminalFilter === terminal.id;
          const terminalName = tx(terminal.nameAr);

          return (
            <article
              key={terminal.id}
              className={`group maritime-card rounded-xl overflow-hidden transition-all duration-200 flex flex-col ${
                isSelected
                  ? 'ring-2 ring-[#14B8A6]/40 border-[#14B8A6]'
                  : 'hover:border-[#D4AF37]/50'
              }`}
            >
              <TerminalImage
                src={terminal.imageUrl}
                alt={terminalName}
                code={tx(terminal.code)}
              />

              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0A192F] dark:text-white leading-snug mb-1">
                    {terminalName}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mb-3">
                    <MapPin className="w-3.5 h-3.5 text-[#14B8A6] shrink-0" />
                    <span>{tx(terminal.locationAr)}</span>
                  </p>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                    {tx(terminal.descriptionAr)}
                  </p>

                  {/* Clean unboxed technical metrics */}
                  <div className="pt-3 border-t border-slate-100 dark:border-white/10 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                      <span>{t('أقصى غاطس مسموح', 'Max Permitted Draft')}</span>
                      <span className="font-mono-num font-semibold text-[#0A192F] dark:text-white">
                        {terminal.maxDraftMeters.toFixed(1)} m
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                      <span>{t('إشغال الأرصفة / القطاعات', 'Berth / Zone Occupancy')}</span>
                      <span className="font-mono-num font-semibold text-[#0A192F] dark:text-[#DFB55B]">
                        {terminal.berthsOccupied} / {terminal.berthsTotal}
                      </span>
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 pt-1 leading-relaxed">
                      {tx(terminal.equipmentSummaryAr)}
                    </div>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 dark:border-white/10 flex items-center justify-between">
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {t('السفن النشطة:', 'Active Vessels:')}{' '}
                    <strong className="text-[#0A192F] dark:text-white font-semibold">
                      {vesselCount}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectTerminal(terminal.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F766E] dark:text-[#5EEAD4] hover:text-[#0A192F] dark:hover:text-[#DFB55B] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14B8A6]"
                  >
                    <span>{t('عرض حركة المحطة', 'View Terminal Traffic')}</span>
                    {isAr ? (
                      <ArrowLeft className="w-3.5 h-3.5" />
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
