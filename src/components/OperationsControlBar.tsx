import {
  Building2,
  Eye,
  FastForward,
  Pause,
  Play,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Ship,
  UserCheck,
} from 'lucide-react';
import { UserAccount, UserRole } from '../types/port';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLang } from './TopBar';

interface OperationsControlBarProps {
  currentUser: UserAccount;
  lang: AppLang;
  switchingRole: UserRole | null;
  simRunning: boolean;
  simSpeed: 1 | 2 | 5;
  lastSimEventAr: string | null;
  systemBannerAr?: string | null;
  onQuickRoleSwitch: (role: UserRole) => void;
  onToggleSim: () => void;
  onChangeSimSpeed: (speed: 1 | 2 | 5) => void;
  onStepSimOnce: () => void;
  onOpenGateScanner: () => void;
  onRequestResetDemo: () => void;
}

const QUICK_ROLES: {
  role: UserRole;
  labelAr: string;
  labelEn: string;
  icon: typeof ShieldCheck;
}[] = [
  { role: 'port_admin', labelAr: 'مدير الميناء', labelEn: 'Port Admin', icon: ShieldCheck },
  { role: 'customs_officer', labelAr: 'موظف الجمارك', labelEn: 'Customs', icon: UserCheck },
  { role: 'shipping_agent', labelAr: 'وكيل ملاحي', labelEn: 'Agent', icon: Ship },
  { role: 'importer', labelAr: 'تاجر / مستورد', labelEn: 'Importer', icon: Building2 },
  { role: 'visitor', labelAr: 'زائر', labelEn: 'Public Visitor', icon: Eye },
];

export function OperationsControlBar({
  currentUser,
  lang,
  switchingRole,
  simRunning,
  simSpeed,
  lastSimEventAr,
  systemBannerAr,
  onQuickRoleSwitch,
  onToggleSim,
  onChangeSimSpeed,
  onStepSimOnce,
  onOpenGateScanner,
  onRequestResetDemo,
}: OperationsControlBarProps) {
  const { tx, formatRole } = useLanguage();
  const isAr = lang === 'ar';
  const isPortAdmin = currentUser.role === 'port_admin';
  const isVisitor = currentUser.role === 'visitor';

  const activeRoleBadgeText = isVisitor
    ? isAr
      ? 'زائر — صلاحيات اطلاع عامة'
      : 'Visitor — Public Read-Only'
    : `${formatRole(currentUser.role)} (${tx(currentUser.fullNameAr)})`;

  return (
    <div
      data-testid="operations-control-bar"
      className="bg-slate-100/95 dark:bg-[#0D1E38] border-b border-slate-200 dark:border-[#64FFDA]/14 px-4 sm:px-6 py-2.5 transition-colors duration-200 print-hide"
    >
      <div className="max-w-[1360px] mx-auto flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-2.5">
        {/* Instant 1-Click 5-Role Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="text-xs font-bold text-[#0F766E] dark:text-[#5EEAD4] whitespace-nowrap">
            {isAr ? 'تبديل الدور السريع:' : 'Instant Role Switch:'}
          </div>

          <div
            role="group"
            aria-label={isAr ? 'التبديل الفوري بين الأدوار' : 'Instant role switcher'}
            className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#061121] border border-slate-200 dark:border-[#64FFDA]/14"
          >
            {QUICK_ROLES.map((item) => {
              const Icon = item.icon;
              const isActive = currentUser.role === item.role;
              const isBusy = switchingRole === item.role;
              return (
                <button
                  key={item.role}
                  type="button"
                  disabled={switchingRole !== null}
                  onClick={() => onQuickRoleSwitch(item.role)}
                  data-testid={`quick-role-${item.role}`}
                  aria-pressed={isActive}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 transition-all duration-150 whitespace-nowrap cursor-pointer disabled:opacity-60 ${
                    isActive
                      ? 'bg-[#D4AF37] text-[#061121]'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-[#0A192F] dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isBusy
                      ? isAr
                        ? 'جاري التبديل...'
                        : 'Switching...'
                      : isAr
                        ? item.labelAr
                        : item.labelEn}
                  </span>
                </button>
              );
            })}
          </div>

          <span
            data-testid="active-role-badge"
            className={`text-xs font-bold px-2.5 py-1 rounded-md border whitespace-nowrap ${
              isVisitor
                ? 'bg-sky-500/10 border-sky-400/30 text-sky-700 dark:text-sky-300'
                : 'bg-slate-200/70 dark:bg-[#112240] border-slate-300/70 dark:border-[#64FFDA]/15 text-slate-600 dark:text-slate-300'
            }`}
          >
            {activeRoleBadgeText}
          </span>
        </div>

        {/* Right/End Utilities: Hidden/Restricted for Visitor, Full for Authorized Roles */}
        {!isVisitor && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenGateScanner}
              data-testid="open-gate-scanner-btn"
              className="px-3 py-1.5 rounded-lg border border-teal-500/35 bg-white dark:bg-[#112240] hover:border-[#D4AF37] text-xs font-bold text-[#0F766E] dark:text-[#5EEAD4] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <QrCode className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'محاكي البوابة' : 'Gate Scanner'}</span>
            </button>

            <button
              type="button"
              onClick={onRequestResetDemo}
              data-testid="open-reset-demo-btn"
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-red-400/25 bg-white dark:bg-[#112240] hover:border-red-400 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-red-700 dark:hover:text-red-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isAr ? 'إعادة ضبط بيانات العرض' : 'Reset Demo Data'}
              </span>
            </button>

            {isPortAdmin && (
              <>
                <span
                  className="hidden sm:inline text-slate-300 dark:text-slate-600"
                  aria-hidden="true"
                >
                  |
                </span>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                  {isAr ? 'محاكاة السفن:' : 'Vessel Sim:'}
                </span>

                <button
                  type="button"
                  onClick={onToggleSim}
                  data-testid="sim-toggle-btn"
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    simRunning
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-[#0A192F] dark:bg-[#112240] hover:bg-[#112240] dark:hover:bg-[#1D3557] text-white border border-slate-700 dark:border-[#64FFDA]/25'
                  }`}
                >
                  {simRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>{isAr ? 'إيقاف المحاكاة' : 'Pause'}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>{isAr ? 'تشغيل المحاكاة' : 'Start Live Sim'}</span>
                    </>
                  )}
                </button>

                <div
                  role="group"
                  aria-label={isAr ? 'سرعة المحاكاة' : 'Simulation speed'}
                  className="inline-flex items-center p-0.5 rounded-lg bg-white dark:bg-[#061121] border border-slate-200 dark:border-[#64FFDA]/14"
                >
                  {([1, 2, 5] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => onChangeSimSpeed(spd)}
                      aria-pressed={simSpeed === spd}
                      className={`px-2 py-1 rounded-md font-mono-num text-[11px] font-bold transition-colors cursor-pointer ${
                        simSpeed === spd
                          ? 'bg-[#0D9488] text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-[#0A192F] dark:hover:text-white'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onStepSimOnce}
                  data-testid="sim-step-btn"
                  title={
                    isAr
                      ? 'تقديم حركة السفن خطوة واحدة الآن'
                      : 'Advance vessels one tick'
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-[#64FFDA]/20 bg-white dark:bg-[#112240] hover:border-[#D4AF37] text-xs font-bold text-[#0A192F] dark:text-slate-200 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FastForward className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#14B8A6]" />
                  <span>{isAr ? 'تقديم خطوة' : 'Step'}</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {(systemBannerAr || (isPortAdmin && lastSimEventAr)) && (
        <div
          role="status"
          data-testid="sim-event-banner"
          className="max-w-[1360px] mx-auto mt-2 pt-2 border-t border-slate-200/80 dark:border-[#64FFDA]/10 text-[11px] font-semibold text-[#0F766E] dark:text-[#5EEAD4] truncate"
        >
          {tx(systemBannerAr ?? lastSimEventAr)}
        </div>
      )}
    </div>
  );
}