import { AlertTriangle, RotateCcw, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface ResetDemoConfirmModalProps {
  isOpen: boolean;
  resetting: boolean;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function ResetDemoConfirmModal({
  isOpen,
  resetting,
  onConfirm,
  onClose,
}: ResetDemoConfirmModalProps) {
  const { t } = useLanguage();

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-demo-modal-title"
      className="fixed inset-0 z-50 bg-[#06101F]/75 backdrop-blur-xs flex items-center justify-center p-4 print-hide"
      onClick={() => {
        if (!resetting) onClose();
      }}
    >
      <div
        data-testid="reset-demo-modal"
        className="bg-white dark:bg-[#0B1B33] text-[#0F172A] dark:text-slate-100 rounded-xl max-w-md w-full border border-slate-200 dark:border-teal-300/20 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0A192F] text-white px-5 py-4 flex items-center justify-between gap-3 border-b border-teal-300/15">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[#DFB55B] shrink-0" />
            <h2
              id="reset-demo-modal-title"
              className="font-display text-base sm:text-lg font-bold"
            >
              {t('إعادة ضبط بيانات العرض', 'Reset Demo Data')}
            </h2>
          </div>
          <button
            type="button"
            disabled={resetting}
            onClick={onClose}
            aria-label={t('إغلاق نافذة التأكيد', 'Close confirmation dialog')}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs sm:text-sm">
          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
            {t(
              'سيقوم هذا الإجراء باستعادة كافة بيانات ميناء عدن إلى حالتها المبدئية المعتمدة، بما يشمل:',
              'This action will cleanly restore all Port of Aden datasets back to their initial pre-loaded state, including:'
            )}
          </p>

          <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 ps-4 list-disc">
            <li>
              {t(
                'مواقع السفن القادمة والمغادرة وتخصيص الأرصفة والقاطرات',
                'Inbound/outbound vessel positions, berth allocations, and tug logs'
              )}
            </li>
            <li>
              {t(
                'حالات الفحص الجمركي (الأشعة، المعاينة الفعلية، وملاحظات المفتشين)',
                'Customs inspection stages (X-Ray, physical inspection, and inspector notes)'
              )}
            </li>
            <li>
              {t(
                'عمليات السداد الإلكتروني وتصاريح الخروج وطلبات الحسابات المعلقة',
                'Electronic fee settlements, Gate-Out passes, and pending account requests'
              )}
            </li>
            <li>
              {t(
                'قيود سجل الرقابة والتدقيق ومحاولات فحص بوابة الخروج',
                'Immutable audit log entries and gate verification records'
              )}
            </li>
          </ul>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-teal-300/15">
            <button
              type="button"
              disabled={resetting}
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-teal-300/20 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer disabled:opacity-50"
            >
              {t('إلغاء', 'Cancel')}
            </button>
            <button
              type="button"
              data-testid="confirm-reset-demo-btn"
              disabled={resetting}
              onClick={() => void onConfirm()}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-4 h-4" />
              <span>
                {resetting
                  ? t('جارٍ إعادة الضبط...', 'Resetting...')
                  : t('تأكيد إعادة الضبط', 'Confirm Reset')}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
