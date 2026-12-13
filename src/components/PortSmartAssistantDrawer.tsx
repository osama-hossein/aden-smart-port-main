import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bot,
  Calculator,
  Compass,
  HelpCircle,
  PackageSearch,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  BerthSlot,
  RoleProjectedContainer,
  UserAccount,
  Vessel,
} from '../types/port';
import {
  answerPortAssistantQuery,
  AssistantReply,
  AssistantSuggestionChip,
} from '../utils/portAssistantLogic';
import { ActiveAppView } from './TopBar';

interface PortSmartAssistantDrawerProps {
  isOpen: boolean;
  vessels: Vessel[];
  containers: RoleProjectedContainer[];
  berths: BerthSlot[];
  currentUser?: UserAccount | null;
  onOpen?: () => void;
  onClose: () => void;
  onNavigateView: (view: ActiveAppView) => void;
  onTrackContainer: (containerNo: string) => void;
  onCalculateTariff?: (params: {
    size: '20ft' | '40ft';
    cargoType: 'dry' | 'reefer';
    storageDays: number;
  }) => void;
}

interface ChatItem {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestampIso: string;
  isWelcome?: boolean;
  reply?: AssistantReply;
}

const STARTER_PROMPTS_AR = [
  'فين وصلت باخرة ميرسك؟',
  'حاوية MSKU9043215 جاهزة للخروج؟',
  'كم رسوم حاوية 40 مبردة؟',
  'ايش البضائع الممنوعة في ميناء عدن؟',
  'حالة إشغال أرصفة كالتكس والمعلا',
  'مراقبة الحاويات المبردة Reefer',
];

const STARTER_PROMPTS_EN = [
  'Where is vessel MAERSK SHAMSAN?',
  'Is container MSKU9043215 ready for Gate-Out?',
  'Calculate tariff for a 40ft reefer container',
  'What goods are prohibited at Aden Port?',
  "Check berth occupancy at ACT and Ma'alla",
  'Monitor refrigerated Reefer containers',
];

function formatChatTime(iso: string, isAr: boolean): string {
  try {
    return new Date(iso).toLocaleTimeString(isAr ? 'ar-YE' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function PortSmartAssistantDrawer({
  isOpen,
  vessels,
  containers,
  berths,
  currentUser,
  onOpen,
  onClose,
  onNavigateView,
  onTrackContainer,
  onCalculateTariff,
}: PortSmartAssistantDrawerProps) {
  const { t, isAr, formatRole } = useLanguage();
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<ChatItem[]>(() => [
    {
      id: 'welcome',
      sender: 'assistant',
      isWelcome: true,
      text: '',
      timestampIso: new Date().toISOString(),
    },
  ]);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop =
        scrollContainerRef.current.scrollHeight;
    }
  }, [isOpen, messages.length, isTyping]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current !== null) {
        window.clearTimeout(typingTimerRef.current);
      }
    };
  }, []);

  const DirectionArrow = isAr ? ArrowLeft : ArrowRight;
  const starterPrompts = isAr ? STARTER_PROMPTS_AR : STARTER_PROMPTS_EN;

  const submitQuery = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
    }

    const nowIso = new Date().toISOString();
    const userMsgId = `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    setMessages((prev) => [
      ...prev,
      {
        id: userMsgId,
        sender: 'user',
        text: trimmed,
        timestampIso: nowIso,
      },
    ]);
    setInput('');
    setIsTyping(true);

    // Local deterministic computation with crisp typing feedback (zero external API calls)
    typingTimerRef.current = window.setTimeout(() => {
      const reply = answerPortAssistantQuery(trimmed, {
        vessels,
        containers,
        berths,
        currentUser,
      });
      const replyIso = new Date().toISOString();
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sender: 'assistant',
          text: isAr ? reply.answerAr : reply.answerEn,
          timestampIso: replyIso,
          reply,
        },
      ]);
      setIsTyping(false);
      typingTimerRef.current = null;
    }, 240);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitQuery(input);
  };

  const handleResetChat = () => {
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setIsTyping(false);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'assistant',
        isWelcome: true,
        text: '',
        timestampIso: new Date().toISOString(),
      },
    ]);
  };

  const handleChipClick = (chip: AssistantSuggestionChip) => {
    if (chip.kind === 'track_container' && chip.containerNo) {
      onTrackContainer(chip.containerNo);
      onClose();
      return;
    }
    if (chip.kind === 'calculate_tariff' && chip.tariffParams) {
      if (onCalculateTariff) {
        onCalculateTariff(chip.tariffParams);
        onClose();
        return;
      }
      onNavigateView('portal');
      onClose();
      return;
    }
    if (chip.kind === 'navigate_view' && chip.view) {
      onNavigateView(chip.view);
      onClose();
      return;
    }
    const qText = isAr
      ? chip.queryAr ?? chip.labelAr
      : chip.queryEn ?? chip.labelEn;
    submitQuery(qText);
  };

  // Floating Launcher Button when drawer is closed
  if (!isOpen) {
    if (!onOpen) return null;
    return (
      <button
        type="button"
        onClick={onOpen}
        data-testid="floating-assistant-btn"
        aria-label={t(
          'فتح المساعد الذكي لبوابة عدن البحرية',
          'Open Aden Maritime Smart Assistant'
        )}
        className="fixed bottom-5 end-5 z-40 print-hide group flex items-center gap-2.5 ps-3.5 pe-4 py-2.5 rounded-full bg-[#0A192F] dark:bg-[#112240] text-white border border-[#D4AF37]/50 shadow-xl hover:border-[#D4AF37] hover:bg-[#112240] dark:hover:bg-[#162C4F] transition-all duration-200 cursor-pointer"
      >
        <span className="relative flex items-center justify-center w-8 h-8 rounded-full bg-[#D4AF37] text-[#061121] shrink-0">
          <Bot className="w-4.5 h-4.5" />
          <span
            className="absolute -top-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0A192F]"
            aria-hidden="true"
          />
        </span>
        <span className="hidden sm:flex flex-col text-start leading-tight">
          <span className="font-display text-xs font-bold text-white">
            {t('المساعد البحري الذكي', 'Smart Port Assistant')}
          </span>
          <span className="text-[10px] text-[#5EEAD4]">
            {t('استعلام حي فوري', 'Live Local Query')}
          </span>
        </span>
      </button>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#061121]/72 flex justify-end print-hide"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t(
          'المساعد الذكي لبوابة عدن البحرية',
          'Smart Maritime Assistant for Port of Aden'
        )}
        data-testid="port-assistant-drawer"
        className="w-full max-w-md bg-white dark:bg-[#0A192F] h-full border-s border-slate-200 dark:border-[#64FFDA]/18 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0A192F] dark:bg-[#061121] text-white px-4 sm:px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-lg bg-[#112240] border border-[#14B8A6]/45 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5 text-[#14B8A6]" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-display text-sm font-bold truncate">
                  {t(
                    'المساعد الذكي — ميناء عدن',
                    'Smart Port Assistant — Aden'
                  )}
                </h2>
              </div>
              <p className="text-[11px] text-slate-300 flex items-center gap-1.5 truncate">
                <ShieldCheck className="w-3 h-3 text-[#5EEAD4] shrink-0" />
                <span className="truncate">
                  {currentUser
                    ? t(
                        `نطاق الصلاحية: ${formatRole(currentUser.role)}`,
                        `Role Scope: ${formatRole(currentUser.role)}`
                      )
                    : t(
                        'بيانات حية محلية · وضع الزائر العام',
                        'Live Local Data · Public Visitor Scope'
                      )}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleResetChat}
              data-testid="assistant-reset-btn"
              title={t('بدء محادثة جديدة', 'Start a new conversation')}
              aria-label={t('بدء محادثة جديدة', 'Start a new conversation')}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              data-testid="assistant-close-btn"
              aria-label={t('إغلاق المساعد الذكي', 'Close smart assistant')}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quick Starter Prompts Strip */}
        <div
          data-testid="assistant-starter-prompts"
          className="px-4 py-2.5 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0D1E38]"
        >
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1.5">
            <Sparkles className="w-3 h-3 text-[#D4AF37]" />
            <span>
              {t('أسئلة سريعة (فصحى / عامية / إنجليزي)', 'Quick Starter Prompts')}
            </span>
          </div>
          <div
            className={
              messages.length > 1
                ? 'flex items-center gap-1.5 overflow-x-auto pb-1'
                : 'flex flex-wrap gap-1.5'
            }
          >
            {starterPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => submitQuery(prompt)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold bg-white dark:bg-[#112240] border border-slate-200 dark:border-[#64FFDA]/20 text-slate-700 dark:text-slate-200 hover:border-[#D4AF37] hover:text-[#0A192F] dark:hover:text-white transition-colors cursor-pointer text-start ${
                  messages.length > 1 ? 'shrink-0 whitespace-nowrap' : ''
                }`}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Conversation Stream */}
        <div
          ref={scrollContainerRef}
          data-testid="assistant-messages-list"
          className="flex-1 overflow-y-auto p-4 space-y-4"
        >
          {messages.map((msg) => {
            const bodyText = msg.isWelcome
              ? t(
                  'مرحباً بك في المساعد الذكي لبوابة عدن البحرية. أستعلم لحظياً وبشكل محلي من السجلات الحية للسفن، الحاويات (ISO 6346)، جاهزية الخروج الجمركي، الأرصفة، سلسلة التبريد، حاسبة التعرفة، ودليل البضائع المحظورة — وأفهم اللهجة اليومية والأخطاء الإملائية.',
                  'Welcome to the Aden Maritime Gateway Smart Assistant. I query live port records locally for vessels, ISO 6346 containers, Gate-Out readiness, berth occupancy, cold-chain reefers, tariffs, and prohibited goods — with typo-tolerant understanding.'
                )
              : msg.sender === 'assistant' && msg.reply
                ? isAr
                  ? msg.reply.answerAr
                  : msg.reply.answerEn
                : msg.text;

            const isNotFound = msg.reply?.status === 'not_found';
            const isDidYouMean = msg.reply?.status === 'did_you_mean';

            return (
              <div
                key={msg.id}
                data-testid={
                  msg.sender === 'assistant'
                    ? 'assistant-msg-bubble'
                    : 'user-msg-bubble'
                }
                data-status={msg.reply?.status ?? (msg.isWelcome ? 'welcome' : 'user')}
                className={`flex flex-col ${
                  msg.sender === 'user' ? 'items-start' : 'items-end'
                }`}
              >
                <div
                  className={`max-w-[94%] rounded-xl p-3.5 text-xs sm:text-sm leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-[#D4AF37] text-[#061121] font-semibold shadow-xs'
                      : isNotFound
                        ? 'bg-amber-50/90 dark:bg-amber-950/35 border border-amber-300/80 dark:border-amber-500/35 text-slate-900 dark:text-amber-50'
                        : isDidYouMean
                          ? 'bg-teal-50/90 dark:bg-teal-950/35 border border-teal-300/80 dark:border-teal-400/35 text-slate-900 dark:text-teal-50'
                          : 'bg-slate-100 dark:bg-[#112240] border border-slate-200 dark:border-[#64FFDA]/16 text-[#0F172A] dark:text-slate-100'
                  }`}
                >
                  {/* Honest Status Tag for Not Found / Did You Mean */}
                  {(isNotFound || isDidYouMean) && (
                    <div
                      className={`inline-flex items-center gap-1.5 text-[11px] font-bold mb-1.5 ${
                        isNotFound
                          ? 'text-amber-800 dark:text-amber-300'
                          : 'text-[#0F766E] dark:text-[#5EEAD4]'
                      }`}
                    >
                      {isNotFound ? (
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>
                        {isNotFound
                          ? t(
                              'غير موجود في السجلات الحالية',
                              'Not Found in Current Records'
                            )
                          : t('اقتراح تصحيح ذكي', 'Smart Suggestion')}
                      </span>
                    </div>
                  )}

                  <p>{bodyText}</p>

                  {/* Grounded Live Data Highlights */}
                  {msg.reply && msg.reply.highlights.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-white/10 space-y-1.5 text-xs">
                      {msg.reply.highlights.map((h, i) => {
                        const displayVal = isAr ? h.valueAr : h.valueEn;
                        const hasArabic = /[\u0600-\u06FF]/.test(displayVal);
                        return (
                          <div
                            key={i}
                            className="flex items-start justify-between gap-3"
                          >
                            <span className="text-slate-500 dark:text-slate-400 shrink-0">
                              {isAr ? h.labelAr : h.labelEn}
                            </span>
                            <span
                              className={`${
                                hasArabic ? 'tabular-nums' : 'font-mono-num'
                              } font-bold text-[#0F766E] dark:text-[#DFB55B] text-end`}
                            >
                              {displayVal}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Smart Follow-Up & Actionable Suggestion Chips */}
                  {msg.reply && msg.reply.suggestions.length > 0 && (
                    <div
                      data-testid="assistant-suggestions-group"
                      className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-white/10"
                    >
                      <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                        {isDidYouMean
                          ? t('اختر التطابق الصحيح:', 'Select closest match:')
                          : isNotFound
                            ? t(
                                'جرّب أحد الاستعلامات المتاحة:',
                                'Try an available live query:'
                              )
                            : t('إجراءات ومتابعات مقترحة:', 'Suggested next steps:')}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.reply.suggestions.map((chip) => {
                          const isAction = chip.kind !== 'query';
                          return (
                            <button
                              key={chip.id}
                              type="button"
                              data-testid="assistant-suggestion-chip"
                              data-chip-kind={chip.kind}
                              onClick={() => handleChipClick(chip)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer text-start ${
                                isAction
                                  ? 'bg-[#0A192F] dark:bg-[#D4AF37] text-white dark:text-[#061121] hover:bg-[#112240] dark:hover:bg-[#E0BE52]'
                                  : 'bg-white dark:bg-[#0A192F] border border-slate-300 dark:border-[#64FFDA]/25 text-[#0F766E] dark:text-[#5EEAD4] hover:border-[#D4AF37] hover:text-[#0A192F] dark:hover:text-white'
                              }`}
                            >
                              {chip.kind === 'calculate_tariff' && (
                                <Calculator className="w-3 h-3 shrink-0" />
                              )}
                              {chip.kind === 'track_container' && (
                                <PackageSearch className="w-3 h-3 shrink-0" />
                              )}
                              {chip.kind === 'navigate_view' && (
                                <Compass className="w-3 h-3 shrink-0" />
                              )}
                              <span>{isAr ? chip.labelAr : chip.labelEn}</span>
                              {isAction && (
                                <DirectionArrow className="w-3 h-3 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Timestamp */}
                <span className="mt-1 px-1 text-[10px] tabular-nums text-slate-400 dark:text-slate-500">
                  {formatChatTime(msg.timestampIso, isAr)}
                </span>
              </div>
            );
          })}

          {/* Typing Indicator Animation */}
          {isTyping && (
            <div
              data-testid="assistant-typing-indicator"
              aria-live="polite"
              className="flex flex-col items-end"
            >
              <div className="rounded-xl px-4 py-3 bg-slate-100 dark:bg-[#112240] border border-slate-200 dark:border-[#64FFDA]/16 inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-300">
                <span>
                  {t(
                    'جاري الفحص في سجلات ميناء عدن...',
                    'Querying live Aden Port records...'
                  )}
                </span>
                <span className="inline-flex items-center gap-1" aria-hidden="true">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#14B8A6] animate-bounce [animation-delay:-0.25s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#14B8A6] animate-bounce [animation-delay:-0.12s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#14B8A6] animate-bounce" />
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="p-3.5 border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#061121] flex items-center gap-2"
        >
          <label htmlFor="assistant-query-input" className="sr-only">
            {t(
              'اكتب استفسارك عن ميناء عدن',
              'Enter your Port of Aden operational query'
            )}
          </label>
          <input
            ref={inputRef}
            id="assistant-query-input"
            data-testid="assistant-query-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t(
              'اسأل بالعامية أو الفصحى عن سفينة، حاوية، رسوم، أو بضائع...',
              'Ask about any vessel, container, tariff, or prohibited goods...'
            )}
            className="flex-1 h-10 px-3 rounded-lg border border-slate-300 dark:border-[#64FFDA]/20 bg-slate-50 dark:bg-[#112240] text-xs sm:text-sm text-[#0F172A] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#14B8A6]"
          />
          <button
            type="submit"
            data-testid="assistant-send-btn"
            disabled={!input.trim() || isTyping}
            aria-label={t('إرسال السؤال', 'Send query')}
            className="h-10 px-4 rounded-lg bg-[#D4AF37] hover:bg-[#C99A3B] text-[#061121] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </aside>
    </div>
  );
}
