import {
  Anchor,
  Bell,
  Bot,
  Compass,
  Globe,
  LogIn,
  LogOut,
  Menu,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  ShieldCheck,
  Sun,
  UserCircle2,
  Waves,
  Wind,
} from 'lucide-react';
import { MarineWeather, UserAccount, UserRole } from '../types/port';
import { AppLang, useLanguage } from '../i18n/LanguageContext';

export type ActiveAppView = 'portal' | 'sea_map' | 'berths' | 'dashboard' | 'auth';
export type { AppLang };
export type AppTheme = 'dark' | 'light';

interface TopBarProps {
  activeView: ActiveAppView;
  currentUser: UserAccount | null;
  weather: MarineWeather;
  theme: AppTheme;
  lang: AppLang;
  sidebarCollapsed: boolean;
  unreadNotificationsCount: number;
  switchingRole: UserRole | null;
  bgMotionPaused?: boolean;
  onToggleBgMotion?: () => void;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onToggleSidebarCollapsed: () => void;
  onOpenMobileSidebar: () => void;
  onOpenNotifications: () => void;
  onOpenAssistant: () => void;
  onQuickRoleSwitch: (role: UserRole) => void;
  onNavigateView: (view: ActiveAppView, anchorId?: string) => void;
  onLogout: () => void;
}

const ROLE_OPTIONS: { role: UserRole; ar: string; en: string }[] = [
  { role: 'port_admin', ar: 'مدير الميناء والعمليات', en: 'Port Admin' },
  { role: 'customs_officer', ar: 'موظف الجمارك', en: 'Customs Officer' },
  { role: 'shipping_agent', ar: 'وكيل ملاحي', en: 'Shipping Agent' },
  { role: 'importer', ar: 'تاجر / مستورد', en: 'Importer' },
  { role: 'visitor', ar: 'زائر — صلاحيات اطلاع عامة', en: 'Visitor — Public Read-Only' },
];

export function TopBar({
  currentUser,
  weather,
  theme,
  lang,
  sidebarCollapsed,
  unreadNotificationsCount,
  switchingRole,
  bgMotionPaused = false,
  onToggleBgMotion,
  onToggleTheme,
  onToggleLang,
  onToggleSidebarCollapsed,
  onOpenMobileSidebar,
  onOpenNotifications,
  onOpenAssistant,
  onQuickRoleSwitch,
  onNavigateView,
  onLogout,
}: TopBarProps) {
  const { tx, formatRole } = useLanguage();
  const isAr = lang === 'ar';
  const isVisitor = currentUser?.role === 'visitor';

  const badgeRoleLabel = !currentUser
    ? ''
    : isVisitor
      ? isAr
        ? 'زائر — صلاحيات اطلاع عامة'
        : 'Visitor — Public Read-Only'
      : formatRole(currentUser.role);

  return (
    <header className="sticky top-0 z-40 h-16 bg-white/90 dark:bg-[#0A192F]/90 backdrop-blur-md border-b border-slate-200 dark:border-[#64FFDA]/14 text-[#0A192F] dark:text-white transition-colors duration-200 print-hide">
      <div className="h-full px-2.5 sm:px-5 flex items-center justify-between gap-2 sm:gap-3 min-w-0">
        {/* Right Zone (RTL start): Sidebar Toggle + Aden Port Identity */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label={isAr ? 'فتح القائمة الجانبية' : 'Open sidebar menu'}
            className="lg:hidden p-1.5 sm:p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onToggleSidebarCollapsed}
            aria-label={
              sidebarCollapsed
                ? isAr
                  ? 'توسيع الشريط الجانبي'
                  : 'Expand sidebar'
                : isAr
                  ? 'طي الشريط الجانبي'
                  : 'Collapse sidebar'
            }
            className="hidden lg:inline-flex p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            {sidebarCollapsed ? (
              <PanelRightOpen className="w-4 h-4" />
            ) : (
              <PanelRightClose className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigateView('portal')}
            className="flex items-center gap-2 text-start min-w-0 cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
          >
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#0A192F] dark:bg-[#112240] border border-[#D4AF37]/40 flex items-center justify-center shrink-0">
              <Anchor className="w-4 h-4 text-[#D4AF37]" />
            </span>
            <span className="font-display text-xs sm:text-base font-extrabold tracking-tight text-[#0A192F] dark:text-white group-hover:text-[#0F766E] dark:group-hover:text-[#DFB55B] transition-colors truncate">
              {isAr ? 'بوابة عدن البحرية' : 'Aden Maritime Gateway'}
            </span>
          </button>
        </div>

        {/* Center Zone: Live Gulf of Aden Weather & Navigation Status */}
        <div
          aria-label={isAr ? 'حالة الملاحة والأرصاد في خليج عدن' : 'Gulf of Aden marine telemetry'}
          className="hidden xl:flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300 px-3.5 py-1.5 rounded-lg bg-slate-100/80 dark:bg-[#112240]/90 border border-slate-200/80 dark:border-[#64FFDA]/14 whitespace-nowrap"
        >
          <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>{tx(weather?.navigationStatusAr)}</span>
          </span>
          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
            |
          </span>
          <span className="inline-flex items-center gap-1">
            <Wind className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span className="font-mono-num font-semibold text-[#0A192F] dark:text-white">
              {weather?.windSpeedKnots ?? 0} kn
            </span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Waves className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span className="font-mono-num font-semibold text-[#0A192F] dark:text-white">
              {(weather?.waveHeightMeters ?? 0).toFixed(1)}m
            </span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Compass className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
              YEADE
            </span>
          </span>
        </div>

        {/* Left Zone (RTL end): Quick Role Selector, Assistant, Notifications, Motion, Theme, Lang, Auth/Logout */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {currentUser && (
            <div
              data-testid="topbar-user-badge"
              className="hidden 2xl:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-100/90 dark:bg-[#112240] border border-slate-200 dark:border-[#64FFDA]/16 text-xs"
            >
              <UserCircle2 className="w-4 h-4 text-[#0F766E] dark:text-[#DFB55B] shrink-0" />
              <div className="leading-tight">
                <div className="font-bold text-[#0A192F] dark:text-white whitespace-nowrap">
                  {tx(currentUser.fullNameAr)}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {badgeRoleLabel}
                </div>
              </div>
            </div>
          )}

          <div className="hidden md:flex items-center">
            <label htmlFor="topbar-role-switcher" className="sr-only">
              {isAr ? 'تبديل الدور السريع' : 'Quick Role Switcher'}
            </label>
            <select
              id="topbar-role-switcher"
              value={currentUser?.role ?? ''}
              disabled={switchingRole !== null}
              onChange={(e) => {
                const val = e.target.value as UserRole;
                if (val) onQuickRoleSwitch(val);
              }}
              className="h-9 px-2.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-[#112240] border border-slate-200 dark:border-[#64FFDA]/20 text-[#0A192F] dark:text-[#DFB55B] focus:outline-none focus:border-[#D4AF37] cursor-pointer"
            >
              {!currentUser && (
                <option value="">
                  {isAr ? 'تبديل الدور السريع...' : 'Quick Role Switch...'}
                </option>
              )}
              {ROLE_OPTIONS.map((opt) => (
                <option
                  key={opt.role}
                  value={opt.role}
                  className="bg-white dark:bg-[#0A192F] text-[#0A192F] dark:text-white"
                >
                  {isAr ? opt.ar : opt.en}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onOpenAssistant}
            aria-label={isAr ? 'المساعد المينائي الذكي' : 'Smart Port Assistant'}
            title={isAr ? 'المساعد المينائي الذكي' : 'Smart Port Assistant'}
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg border border-slate-200 dark:border-[#64FFDA]/16 bg-slate-50 dark:bg-[#112240] hover:border-[#D4AF37] flex items-center justify-center text-[#0F766E] dark:text-[#14B8A6] transition-colors cursor-pointer"
          >
            <Bot className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={
              isAr
                ? `مركز الإشعارات (${unreadNotificationsCount} غير مقروءة)`
                : `Notifications (${unreadNotificationsCount} unread)`
            }
            data-testid="notifications-bell-btn"
            className="relative h-8 w-8 sm:h-9 sm:w-9 rounded-lg border border-slate-200 dark:border-[#64FFDA]/16 bg-slate-50 dark:bg-[#112240] hover:border-[#D4AF37] flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -left-1 min-w-[17px] h-[17px] px-1 rounded-full bg-red-600 text-white font-mono-num text-[10px] font-bold flex items-center justify-center">
                {unreadNotificationsCount}
              </span>
            )}
          </button>

          {onToggleBgMotion && (
            <button
              type="button"
              onClick={onToggleBgMotion}
              aria-label={
                bgMotionPaused
                  ? isAr
                    ? 'تشغيل حركة الخلفية'
                    : 'Resume background motion'
                  : isAr
                    ? 'إيقاف حركة الخلفية'
                    : 'Pause background motion'
              }
              title={
                bgMotionPaused
                  ? isAr
                    ? 'تشغيل حركة الخلفية'
                    : 'Resume background motion'
                  : isAr
                    ? 'إيقاف حركة الخلفية'
                    : 'Pause background motion'
              }
              data-testid="bg-motion-toggle-btn"
              className="h-8 px-2 sm:h-9 sm:px-2.5 rounded-lg border border-slate-200 dark:border-[#64FFDA]/16 bg-slate-50 dark:bg-[#112240] hover:border-[#D4AF37] flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              {bgMotionPaused ? (
                <Play className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <Pause className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              )}
              <span className="hidden lg:inline">
                {isAr ? 'حركة الخلفية' : 'BG Motion'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark'
                ? isAr
                  ? 'التبديل إلى الوضع النهاري الفاتح'
                  : 'Switch to Light Mode'
                : isAr
                  ? 'التبديل إلى الوضع البحري الداكن'
                  : 'Switch to Dark Mode'
            }
            data-testid="theme-toggle-btn"
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg border border-slate-200 dark:border-[#64FFDA]/16 bg-slate-50 dark:bg-[#112240] hover:border-[#D4AF37] flex items-center justify-center text-slate-700 dark:text-[#DFB55B] transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            aria-label={isAr ? 'تبديل اللغة إلى الإنجليزية' : 'Switch language to Arabic'}
            data-testid="lang-toggle-btn"
            className="h-8 px-2 sm:h-9 sm:px-2.5 rounded-lg border border-slate-200 dark:border-[#64FFDA]/16 bg-slate-50 dark:bg-[#112240] hover:border-[#D4AF37] flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 hidden sm:inline" />
            <span className="font-mono-num">{isAr ? 'EN' : 'AR'}</span>
          </button>

          {currentUser ? (
            <button
              type="button"
              onClick={onLogout}
              title={badgeRoleLabel}
              aria-label={isAr ? 'تسجيل الخروج' : 'Logout'}
              className="h-8 px-2.5 sm:h-9 sm:px-3.5 rounded-lg bg-[#D4AF37] hover:bg-[#C99A3B] text-[#061121] font-display text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {isAr ? 'تسجيل الخروج' : 'Logout'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateView('auth')}
              aria-label={isAr ? 'تسجيل الدخول' : 'Sign In'}
              className="h-8 px-2.5 sm:h-9 sm:px-3.5 rounded-lg bg-[#D4AF37] hover:bg-[#C99A3B] text-[#061121] font-display text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {isAr ? 'تسجيل الدخول' : 'Sign In'}
              </span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}