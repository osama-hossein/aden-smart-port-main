import {
  Anchor,
  Bot,
  Calculator,
  Compass,
  FileWarning,
  KeyRound,
  LayoutDashboard,
  PackageSearch,
  Ship,
  Snowflake,
  X,
} from 'lucide-react';
import { UserAccount } from '../types/port';
import { useLanguage } from '../i18n/LanguageContext';
import { ActiveAppView, AppLang } from './TopBar';

interface SidebarNavProps {
  activeView: ActiveAppView;
  currentUser: UserAccount | null;
  collapsed: boolean;
  mobileOpen: boolean;
  lang: AppLang;
  onCloseMobile: () => void;
  onNavigateView: (view: ActiveAppView, anchorId?: string) => void;
  onOpenAssistant: () => void;
}

export function SidebarNav({
  activeView,
  currentUser,
  collapsed,
  mobileOpen,
  lang,
  onCloseMobile,
  onNavigateView,
  onOpenAssistant,
}: SidebarNavProps) {
  const { tx, formatRole } = useLanguage();
  const isAr = lang === 'ar';

  const primaryLinks: {
    id: string;
    labelAr: string;
    labelEn: string;
    view: ActiveAppView;
    anchorId?: string;
    icon: typeof Ship;
    active: boolean;
  }[] = [
    {
      id: 'dashboard',
      labelAr: currentUser ? 'لوحة صلاحياتي' : 'بوابة الأدوار (RBAC)',
      labelEn: currentUser ? 'Role Dashboard' : 'RBAC Gate',
      view: currentUser ? 'dashboard' : 'auth',
      icon: LayoutDashboard,
      active: activeView === 'dashboard' || activeView === 'auth',
    },
    {
      id: 'portal',
      labelAr: 'البوابة البحرية العامة',
      labelEn: 'Public Maritime Portal',
      view: 'portal',
      icon: Anchor,
      active: activeView === 'portal',
    },
    {
      id: 'sea_map',
      labelAr: 'الخريطة البحرية الحية',
      labelEn: 'Live Sea Tracking Map',
      view: 'sea_map',
      icon: Compass,
      active: activeView === 'sea_map',
    },
    {
      id: 'berths',
      labelAr: 'الأرصفة والمعدات',
      labelEn: 'Berths & Equipment',
      view: 'berths',
      icon: Ship,
      active: activeView === 'berths',
    },
  ];

  const portalToolLinks: {
    id: string;
    labelAr: string;
    labelEn: string;
    anchorId: string;
    icon: typeof Ship;
  }[] = [
    {
      id: 'vessels',
      labelAr: 'جدول حركة السفن',
      labelEn: 'Vessel Schedule',
      anchorId: 'vessels',
      icon: Ship,
    },
    {
      id: 'tracker',
      labelAr: 'تتبع الحاويات ISO',
      labelEn: 'Container Tracker',
      anchorId: 'tracker',
      icon: PackageSearch,
    },
    {
      id: 'tariff',
      labelAr: 'حاسبة التعرفة USD/YER',
      labelEn: 'Tariff Calculator',
      anchorId: 'tariff',
      icon: Calculator,
    },
    {
      id: 'reefer-compliance',
      labelAr: 'سلسلة التبريد والمحظورات',
      labelEn: 'Reefer & Compliance',
      anchorId: 'reefer-compliance',
      icon: Snowflake,
    },
    {
      id: 'announcements',
      labelAr: 'التعاميم والطوارئ VTS',
      labelEn: 'Circulars & VTS',
      anchorId: 'announcements',
      icon: FileWarning,
    },
  ];

  const handleSelect = (view: ActiveAppView, anchorId?: string) => {
    onCloseMobile();
    onNavigateView(view, anchorId);
  };

  const renderNavBody = (isCompact: boolean) => (
    <div className="flex flex-col h-full justify-between py-4 px-2.5">
      <div className="space-y-6">
        {/* Primary Operational Views */}
        <div>
          {!isCompact && (
            <div className="px-3 mb-2 text-[11px] font-bold text-slate-400 dark:text-slate-400">
              {isAr ? 'العمليات الرئيسية' : 'Core Operations'}
            </div>
          )}
          <nav aria-label={isAr ? 'التنقل التشغيلي' : 'Operations navigation'} className="space-y-1">
            {primaryLinks.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={isAr ? item.labelAr : item.labelEn}
                  onClick={() => handleSelect(item.view, item.anchorId)}
                  aria-current={item.active ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
                    isCompact ? 'justify-center' : 'justify-start'
                  } ${
                    item.active
                      ? 'bg-[#D4AF37]/15 text-[#0A192F] dark:text-[#DFB55B] border border-[#D4AF37]/40'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-[#0A192F] dark:hover:text-white border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      item.active ? 'text-[#B48320] dark:text-[#D4AF37]' : 'text-teal-600 dark:text-teal-400'
                    }`}
                  />
                  {!isCompact && (
                    <span className="truncate">
                      {isAr ? item.labelAr : item.labelEn}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Portal Modules */}
        <div className="pt-4 border-t border-slate-200 dark:border-[#64FFDA]/10">
          {!isCompact && (
            <div className="px-3 mb-2 text-[11px] font-bold text-slate-400 dark:text-slate-400">
              {isAr ? 'أدوات الميناء والجمارك' : 'Port & Customs Tools'}
            </div>
          )}
          <nav aria-label={isAr ? 'أدوات البوابة' : 'Portal tools'} className="space-y-1">
            {portalToolLinks.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={isAr ? item.labelAr : item.labelEn}
                  onClick={() => handleSelect('portal', item.anchorId)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-[#0A192F] dark:hover:text-white transition-colors cursor-pointer ${
                    isCompact ? 'justify-center' : 'justify-start'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 text-slate-400 dark:text-sky-400/80" />
                  {!isCompact && (
                    <span className="truncate">
                      {isAr ? item.labelAr : item.labelEn}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Bottom Utilities: Smart Assistant + Gate */}
      <div className="space-y-2 pt-4 border-t border-slate-200 dark:border-[#64FFDA]/10">
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenAssistant();
          }}
          data-testid="open-port-assistant-btn"
          title={isAr ? 'المساعد البحري الذكي' : 'Smart Port Assistant'}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-[#0D9488]/12 hover:bg-[#0D9488]/20 border border-[#14B8A6]/30 text-[#0F766E] dark:text-[#5EEAD4] text-xs font-bold transition-colors cursor-pointer ${
            isCompact ? 'justify-center' : 'justify-start'
          }`}
        >
          <Bot className="w-4 h-4 shrink-0" />
          {!isCompact && (
            <span className="truncate">
              {isAr ? 'المساعد البحري الذكي' : 'Smart Port Assistant'}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleSelect('auth')}
          title={isAr ? 'بوابة الدخول والتسجيل' : 'Authentication Gate'}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 text-xs font-semibold transition-colors cursor-pointer ${
            isCompact ? 'justify-center' : 'justify-start'
          }`}
        >
          <KeyRound className="w-4 h-4 shrink-0 text-[#D4AF37]" />
          {!isCompact && (
            <span className="truncate">
              {isAr ? 'بوابة الدخول والتسجيل' : 'Auth & Accounts Gate'}
            </span>
          )}
        </button>

        {!isCompact && currentUser && (
          <div className="mt-2 p-3 rounded-lg bg-slate-100 dark:bg-[#061121] border border-slate-200 dark:border-[#64FFDA]/14 text-xs">
            <div className="font-bold text-[#0A192F] dark:text-[#DFB55B] truncate">
              {formatRole(currentUser.role)}
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
              {tx(currentUser.fullNameAr)}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {tx(currentUser.organizationAr)}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Collapsible Sidebar */}
      <aside
        aria-label={isAr ? 'القائمة الجانبية' : 'Sidebar'}
        className={`hidden lg:block shrink-0 sticky top-16 h-[calc(100vh-4rem)] bg-white dark:bg-[#0A192F] border-e border-slate-200 dark:border-[#64FFDA]/14 transition-all duration-200 overflow-y-auto print-hide ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderNavBody(collapsed)}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#061121]/60 backdrop-blur-xs flex print-hide"
          onClick={onCloseMobile}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={isAr ? 'قائمة التنقل' : 'Navigation drawer'}
            className="w-72 max-w-[85vw] h-full bg-white dark:bg-[#0A192F] border-e border-slate-200 dark:border-[#64FFDA]/14 flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-4 border-b border-slate-200 dark:border-[#64FFDA]/14 flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-[#0A192F] dark:text-white">
                <Anchor className="w-4 h-4 text-[#D4AF37]" />
                <span>{isAr ? 'بوابة عدن البحرية' : 'Aden Port TOS'}</span>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label={isAr ? 'إغلاق القائمة' : 'Close menu'}
                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderNavBody(false)}</div>
          </aside>
        </div>
      )}
    </>
  );
}
