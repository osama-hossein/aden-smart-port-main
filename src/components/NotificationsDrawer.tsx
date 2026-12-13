import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Navigation,
  ShieldCheck,
  Snowflake,
  UserPlus,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { PortNotification } from '../types/port';

interface NotificationsDrawerProps {
  isOpen: boolean;
  notifications: PortNotification[];
  readIds: Set<string>;
  onMarkAllRead: () => void;
  onSelectNotification: (notif: PortNotification) => void;
  onClose: () => void;
}

export function NotificationsDrawer({
  isOpen,
  notifications,
  readIds,
  onMarkAllRead,
  onSelectNotification,
  onClose,
}: NotificationsDrawerProps) {
  const { t, tx } = useLanguage();

  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !readIds.has(n.id)).length;

  const getIcon = (cat: PortNotification['category']) => {
    switch (cat) {
      case 'reefer':
        return Snowflake;
      case 'vessel':
        return Navigation;
      case 'account':
        return UserPlus;
      default:
        return ShieldCheck;
    }
  };

  const getSeverityLabel = (sev: PortNotification['severity']) => {
    if (sev === 'critical') return t('تنبيه عاجل', 'Critical Alert');
    if (sev === 'warning') return t('متابعة مطلوبة', 'Action Required');
    return t('إشعار تشغيلي', 'Operational Notice');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#06101F]/40 flex justify-end print-hide"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t(
          'مركز التنبيهات والإشعارات الحية',
          'Live Maritime Alerts & Notifications Center'
        )}
        data-testid="notifications-drawer"
        className="w-full max-w-md bg-white dark:bg-[#0A192F] h-full border-s border-slate-200 dark:border-[#64FFDA]/16 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0A192F] dark:bg-[#061121] text-white px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#DFB55B]" />
            <div>
              <h2 className="font-display text-sm font-bold">
                {t(
                  'مركز الإشعارات والتنبيهات البحرية',
                  'Maritime Alerts & Notifications Center'
                )}
              </h2>
              <p className="text-[11px] text-slate-300">
                {unreadCount > 0
                  ? t(
                      `${unreadCount} تنبيهات غير مقروءة`,
                      `${unreadCount} unread alert${unreadCount === 1 ? '' : 's'}`
                    )
                  : t('تمت مراجعة جميع التنبيهات', 'All alerts reviewed')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5 text-[#DFB55B]" />
                <span>{t('تحديد كمقروء', 'Mark all read')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t('إغلاق مركز الإشعارات', 'Close notifications drawer')}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-white/10">
          {notifications.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              {t(
                'لا توجد تنبيهات تشغيلية حالياً ضمن نطاق صلاحيتك.',
                'No operational alerts currently within your role scope.'
              )}
            </div>
          ) : (
            notifications.map((notif) => {
              const Icon = getIcon(notif.category);
              const isRead = readIds.has(notif.id);
              return (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => onSelectNotification(notif)}
                  className={`w-full text-start p-4 transition-colors hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer flex items-start gap-3 ${
                    isRead
                      ? 'bg-white dark:bg-[#0A192F]'
                      : 'bg-teal-50/40 dark:bg-[#112240]'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      notif.severity === 'critical'
                        ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                        : notif.severity === 'warning'
                          ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                          : 'bg-teal-500/15 text-[#0F766E] dark:text-[#5EEAD4]'
                    }`}
                  >
                    {notif.severity === 'critical' ? (
                      <AlertTriangle className="w-4 h-4" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                      <span
                        className={`font-bold ${
                          notif.severity === 'critical'
                            ? 'text-red-700 dark:text-red-300'
                            : notif.severity === 'warning'
                              ? 'text-amber-800 dark:text-amber-300'
                              : 'text-[#0F766E] dark:text-[#5EEAD4]'
                        }`}
                      >
                        {getSeverityLabel(notif.severity)}
                      </span>
                      {!isRead && (
                        <span className="text-[10px] font-bold text-[#0A192F] dark:text-[#DFB55B]">
                          {t('جديد', 'New')}
                        </span>
                      )}
                    </div>
                    <div className="font-display text-xs sm:text-sm font-bold text-[#0A192F] dark:text-white leading-snug">
                      {tx(notif.titleAr)}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {tx(notif.messageAr)}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
