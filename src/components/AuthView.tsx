import { FormEvent, useEffect, useState } from 'react';
import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Ship,
  Smartphone,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { UserAccount, UserRole } from '../types/port';
import {
  demoLogin,
  loginWithCredentials,
  registerCommercialAccount,
  requestMobileOtp,
  requestPasswordReset,
  verifyMobileOtp,
} from '../services/portApi';
import { useLanguage } from '../i18n/LanguageContext';

interface AuthViewProps {
  onAuthSuccess: (token: string, user: UserAccount, isDemoSwitch?: boolean) => void;
  onBrowsePublicPortal: () => void;
}

const DEMO_ROLES: {
  role: UserRole;
  titleAr: string;
  titleEn: string;
  actorAr: string;
  actorEn: string;
  scopeAr: string;
  scopeEn: string;
  icon: typeof ShieldCheck;
}[] = [
  {
    role: 'port_admin',
    titleAr: 'مدير الميناء والعمليات',
    titleEn: 'Port Admin & Operations',
    actorAr: 'م. طارق السقاف · admin@portofaden.ye',
    actorEn: 'Eng. Tariq Al-Saqqaf · admin@portofaden.ye',
    scopeAr: 'جميع المحطات (ACT، المعلا، الزيت)، الأرصفة، اعتماد الحسابات، وسجل التدقيق',
    scopeEn: 'All terminals (ACT, Ma\'alla, Oil Harbor), berth dispatch, account approvals, and audit log',
    icon: ShieldCheck,
  },
  {
    role: 'customs_officer',
    titleAr: 'موظف الجمارك',
    titleEn: 'Customs Officer',
    actorAr: 'أ. نادية باوزير · customs@portofaden.ye',
    actorEn: 'Ms. Nadia Bawazir · customs@portofaden.ye',
    scopeAr: 'المانيفست التفصيلي، رموز HS، الفحص بالأشعة X-Ray، وتصاريح الخروج',
    scopeEn: 'Detailed manifests, HS Codes, X-Ray inspection flags, clearance, and Gate-Out permits',
    icon: UserCheck,
  },
  {
    role: 'shipping_agent',
    titleAr: 'وكيل ملاحي',
    titleEn: 'Shipping Agent',
    actorAr: 'شركة عدن للتوكيلات الملاحية · ops@adenshipping.ye',
    actorEn: 'Aden Shipping Agencies Co. · ops@adenshipping.ye',
    scopeAr: 'سفن الوكالة المعزولة فقط، تقديم الجداول، ورفع المانيفست المسبق',
    scopeEn: 'Agency-scoped vessels only, schedule submissions, and pre-arrival manifest uploads',
    icon: Ship,
  },
  {
    role: 'importer',
    titleAr: 'تاجر / مستورد',
    titleEn: 'Importer / Trader',
    actorAr: 'مجموعة هائل سعيد أنعم · logistics@hsa-yemen.com',
    actorEn: 'Hayel Saeed Anam Group · logistics@hsa-yemen.com',
    scopeAr: 'حاويات الحساب التجاري فقط، تفصيل الرسوم، السداد الإلكتروني، وتصاريح الخروج',
    scopeEn: 'Commercial-account containers only, fee breakdown, e-payment, and printable passes',
    icon: Building2,
  },
];

export function AuthView({
  onAuthSuccess,
  onBrowsePublicPortal,
}: AuthViewProps) {
  const { t, tx, isAr } = useLanguage();
  const [activeTab, setActiveTab] = useState<'email' | 'otp' | 'register'>('email');
  const [loadingRole, setLoadingRole] = useState<UserRole | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Email & Password Login + Forgot Password state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  // Mobile Phone SMS OTP verification state
  const [otpPhone, setOtpPhone] = useState('+967 771234567');
  const [otpRole, setOtpRole] = useState<UserRole>('importer');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCodeInput, setOtpCodeInput] = useState('');
  const [otpPreviewCode, setOtpPreviewCode] = useState<string | null>(null);
  const [otpCountdownSec, setOtpCountdownSec] = useState(0);
  const [otpStatusMsg, setOtpStatusMsg] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);

  // Commercial Account Registration (defaults to status: pending)
  const [regName, setRegName] = useState('');
  const [regOrg, setRegOrg] = useState('');
  const [regCommercialNo, setRegCommercialNo] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<'importer' | 'shipping_agent'>('importer');
  const [regError, setRegError] = useState<string | null>(null);
  const [regSuccessMsg, setRegSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (otpCountdownSec <= 0) return;
    const timer = window.setInterval(() => {
      setOtpCountdownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpCountdownSec]);

  const handleDemoLogin = async (role: UserRole) => {
    setLoginError(null);
    setOtpError(null);
    setLoadingRole(role);
    try {
      const res = await demoLogin(role);
      onAuthSuccess(res.token, res.user, true);
    } catch (err) {
      setLoginError(
        err instanceof Error
          ? err.message
          : 'تعذر تسجيل الدخول السريع.'
      );
    } finally {
      setLoadingRole(null);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!email.trim() || !password) {
      setLoginError('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await loginWithCredentials(email.trim(), password);
      onAuthSuccess(res.token, res.user, false);
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'فشل التحقق من بيانات الدخول.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setResetMessage(null);
    setSubmitting(true);
    try {
      const res = await requestPasswordReset(resetEmail.trim());
      setResetMessage(res.messageAr);
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'تعذر إرسال طلب استعادة كلمة المرور.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestOtp = async (e: FormEvent) => {
    e.preventDefault();
    setOtpError(null);
    setOtpStatusMsg(null);
    setSubmitting(true);
    try {
      const res = await requestMobileOtp(otpPhone, otpRole);
      setOtpSent(true);
      setOtpCountdownSec(res.expiresInSeconds);
      setOtpPreviewCode(res.previewOtpCode);
      setOtpStatusMsg(res.messageAr);
    } catch (err) {
      setOtpError(
        err instanceof Error ? err.message : 'تعذر إرسال رمز التحقق SMS.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setOtpError(null);
    setSubmitting(true);
    try {
      const res = await verifyMobileOtp(otpPhone, otpCodeInput.trim());
      onAuthSuccess(res.token, res.user, false);
    } catch (err) {
      setOtpError(
        err instanceof Error ? err.message : 'فشل التحقق من رمز SMS.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setRegError(null);
    setRegSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await registerCommercialAccount({
        fullNameAr: regName,
        organizationAr: regOrg,
        commercialRegNo: regCommercialNo,
        email: regEmail,
        password: regPassword,
        requestedRole: regRole,
      });
      setRegSuccessMsg(res.messageAr);
      setRegName('');
      setRegOrg('');
      setRegCommercialNo('');
      setRegEmail('');
      setRegPassword('');
    } catch (err) {
      setRegError(
        err instanceof Error ? err.message : 'تعذر إرسال طلب الحساب التجاري.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-[#64FFDA]/20 bg-slate-50 dark:bg-[#061121] text-sm text-[#0F172A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#0A192F] focus:outline-none focus:border-[#14B8A6] transition-colors';

  return (
    <section className="py-8 lg:py-12 max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8">
      {/* Official Aden Port Entry Gate Header */}
      <div className="mb-7 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] mb-1.5">
            {t(
              'مؤسسة موانئ خليج عدن اليمنية · بوابة الدخول الرسمية والتحكم بالصلاحيات (RBAC)',
              'Yemen Gulf of Aden Ports Corporation · Official RBAC Access & Security Gate'
            )}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0A192F] dark:text-white text-balance">
            {t(
              'بوابة عدن البحرية ونظام إدارة الميناء الذكي',
              'Aden Smart Port & Maritime Gateway'
            )}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
            {t(
              'سجّل الدخول عبر البريد الإلكتروني أو رمز التحقق SMS، قدّم طلب فتح حساب تجاري جديد، أو استخدم أزرار الوصول السريع للمعاينة أدناه لاختبار جميع الأدوار التشغيلية فوراً.',
              'Sign in via official email or SMS OTP, submit a new commercial account application, or use the one-click preview buttons below to test all four operational roles immediately.'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={onBrowsePublicPortal}
          className="px-4 py-2.5 text-xs font-bold text-[#0A192F] dark:text-[#DFB55B] border border-slate-300 dark:border-[#D4AF37]/40 rounded-lg bg-white dark:bg-[#112240] hover:border-[#0A192F] dark:hover:border-[#D4AF37] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>
            {t(
              'تصفح البوابة العامة للزوار (دون دخول)',
              'Browse Public Visitor Portal (No Sign-In)'
            )}
          </span>
          {isAr ? (
            <ArrowLeft className="w-3.5 h-3.5" />
          ) : (
            <ArrowRight className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Formal Authentication Gate Card */}
      <div className="maritime-card rounded-xl overflow-hidden mb-8">
        {/* Auth Mode Tabs */}
        <div
          role="tablist"
          aria-label={t('طرق الدخول والتسجيل', 'Sign-in and registration methods')}
          className="border-b border-slate-200 dark:border-[#64FFDA]/14 bg-slate-50 dark:bg-[#0A192F] px-4 sm:px-6 pt-3 flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'email'}
            onClick={() => {
              setActiveTab('email');
              setShowForgotPassword(false);
              setLoginError(null);
            }}
            className={`px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'email'
                ? 'border-[#D4AF37] text-[#0A192F] dark:text-[#DFB55B] bg-white dark:bg-[#112240] rounded-t-lg'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-[#0A192F] dark:hover:text-white'
            }`}
          >
            <KeyRound className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
            <span>{t('البريد الإلكتروني وكلمة المرور', 'Email & Password')}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'otp'}
            onClick={() => {
              setActiveTab('otp');
              setOtpError(null);
            }}
            className={`px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'otp'
                ? 'border-[#D4AF37] text-[#0A192F] dark:text-[#DFB55B] bg-white dark:bg-[#112240] rounded-t-lg'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-[#0A192F] dark:hover:text-white'
            }`}
          >
            <Smartphone className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
            <span>{t('التحقق عبر الجوال (SMS OTP)', 'Mobile SMS OTP')}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'register'}
            onClick={() => {
              setActiveTab('register');
              setRegError(null);
            }}
            className={`px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'register'
                ? 'border-[#D4AF37] text-[#0A192F] dark:text-[#DFB55B] bg-white dark:bg-[#112240] rounded-t-lg'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-[#0A192F] dark:hover:text-white'
            }`}
          >
            <UserPlus className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
            <span>{t('طلب حساب تجاري جديد', 'Request Commercial Account')}</span>
          </button>
        </div>

        <div className="p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Primary Form Column (7 cols) */}
          <div className="lg:col-span-7">
            {activeTab === 'email' && !showForgotPassword && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0A192F] dark:text-white">
                    {t(
                      'تسجيل الدخول الرسمي بالحساب المعتمد',
                      'Official Verified Account Sign-In'
                    )}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t(
                      'أدخل بريدك الإلكتروني الرسمي وكلمة المرور للوصول إلى لوحة صلاحياتك.',
                      'Enter your official email address and password to access your role workspace.'
                    )}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1.5"
                  >
                    {t('البريد الإلكتروني الرسمي', 'Official Email Address')}
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.ye"
                    className={inputClass}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-bold text-[#0A192F] dark:text-slate-200"
                    >
                      {t('كلمة المرور', 'Password')}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowForgotPassword(true);
                        setResetEmail(email);
                        setResetMessage(null);
                        setLoginError(null);
                      }}
                      className="text-xs font-semibold text-[#0F766E] dark:text-[#5EEAD4] hover:underline cursor-pointer"
                    >
                      {t('نسيت كلمة المرور؟', 'Forgot Password?')}
                    </button>
                  </div>
                  <input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={inputClass}
                  />
                </div>

                {loginError && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-500/30 text-xs font-semibold text-red-800 dark:text-red-300 leading-relaxed"
                  >
                    {tx(loginError)}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-8 h-11 rounded-lg bg-[#D4AF37] hover:bg-[#C99A3B] text-[#061121] font-display text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? t('جاري التحقق...', 'Verifying...')
                    : t('تسجيل الدخول', 'Sign In')}
                </button>
              </form>
            )}

            {activeTab === 'email' && showForgotPassword && (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0A192F] dark:text-white flex items-center gap-2">
                      <Mail className="w-5 h-5 text-[#14B8A6]" />
                      <span>{t('استعادة كلمة المرور', 'Reset Password')}</span>
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {t(
                        'أدخل البريد الإلكتروني المسجل لإرسال رابط إعادة تعيين آمن.',
                        'Enter your registered email address to receive a secure reset link.'
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotPassword(false);
                      setLoginError(null);
                      setResetMessage(null);
                    }}
                    className="text-xs font-bold text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                  >
                    {t('العودة لتسجيل الدخول', 'Back to Sign In')}
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="forgot-email"
                    className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1.5"
                  >
                    {t('البريد الإلكتروني المسجل', 'Registered Email')}
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="logistics@hsa-yemen.com"
                    className={inputClass}
                  />
                </div>

                {loginError && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-500/30 text-xs font-semibold text-red-800 dark:text-red-300"
                  >
                    {tx(loginError)}
                  </div>
                )}

                {resetMessage && (
                  <div
                    role="status"
                    className="p-3.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-500/30 text-xs font-semibold text-teal-900 dark:text-teal-200 flex items-start gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />
                    <span>{tx(resetMessage)}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 h-11 rounded-lg bg-[#D4AF37] hover:bg-[#C99A3B] text-[#061121] font-display text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? t('جاري الإرسال...', 'Sending...')
                    : t('إرسال رابط الاستعادة', 'Send Reset Link')}
                </button>
              </form>
            )}

            {activeTab === 'otp' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0A192F] dark:text-white">
                    {t(
                      'التحقق الثنائي السريع عبر رسالة نصية (SMS OTP)',
                      'Fast Two-Factor Verification via SMS OTP'
                    )}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t(
                      'أدخل رقم جوالك اليمني لاستلام رمز تحقق من 6 أرقام صالح لمرة واحدة (5 دقائق).',
                      'Enter your Yemeni mobile number to receive a one-time 6-digit verification code (valid for 5 minutes).'
                    )}
                  </p>
                </div>

                <form onSubmit={handleRequestOtp} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="otp-phone"
                        className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1.5"
                      >
                        {t('رقم الجوال اليمني (+967)', 'Yemeni Mobile Number (+967)')}
                      </label>
                      <input
                        id="otp-phone"
                        type="tel"
                        dir="ltr"
                        value={otpPhone}
                        onChange={(e) => setOtpPhone(e.target.value)}
                        placeholder="+967 771234567"
                        className={`${inputClass} text-left font-mono`}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="otp-role"
                        className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1.5"
                      >
                        {t('فئة الحساب المرتبطة بالرقم', 'Linked Account Role')}
                      </label>
                      <select
                        id="otp-role"
                        value={otpRole}
                        onChange={(e) => setOtpRole(e.target.value as UserRole)}
                        className={inputClass}
                      >
                        <option value="importer">
                          {t(
                            'تاجر / مستورد (مجموعة هائل سعيد)',
                            'Importer / Trader (Hayel Saeed Anam)'
                          )}
                        </option>
                        <option value="shipping_agent">
                          {t(
                            'وكيل ملاحي (عدن للتوكيلات)',
                            'Shipping Agent (Aden Shipping Agencies)'
                          )}
                        </option>
                        <option value="customs_officer">
                          {t('موظف الجمارك', 'Customs Officer')}
                        </option>
                        <option value="port_admin">
                          {t('مدير الميناء والعمليات', 'Port Admin & Operations')}
                        </option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 h-10 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {otpSent
                      ? t('إعادة إرسال رمز SMS', 'Resend SMS Code')
                      : t('إرسال رمز التحقق SMS', 'Send SMS Verification Code')}
                  </button>
                </form>

                {otpStatusMsg && (
                  <div
                    role="status"
                    className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#061121] border border-slate-200 dark:border-[#64FFDA]/20 text-xs text-slate-700 dark:text-slate-200 space-y-1.5"
                  >
                    <div className="font-semibold text-[#0F766E] dark:text-[#5EEAD4]">
                      {tx(otpStatusMsg)}
                    </div>
                    {otpPreviewCode && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-white/10">
                        <span>
                          {t(
                            'رمز المعاينة الصادر من بوابة SMS (للاختبار):',
                            'SMS Gateway Preview Code (for testing):'
                          )}{' '}
                          <strong className="font-mono-num text-sm text-[#0A192F] dark:text-[#DFB55B]">
                            {otpPreviewCode}
                          </strong>
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t('الصلاحية:', 'Expires in:')}{' '}
                          <span className="font-mono-num">
                            {Math.floor(otpCountdownSec / 60)}:
                            {String(otpCountdownSec % 60).padStart(2, '0')}
                          </span>
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {otpSent && (
                  <form
                    onSubmit={handleVerifyOtp}
                    className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
                  >
                    <div className="flex-1">
                      <label
                        htmlFor="otp-code-input"
                        className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1.5"
                      >
                        {t('أدخل رمز التحقق (6 أرقام)', 'Enter 6-Digit Verification Code')}
                      </label>
                      <input
                        id="otp-code-input"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        dir="ltr"
                        value={otpCodeInput}
                        onChange={(e) =>
                          setOtpCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                        placeholder="000000"
                        className={`${inputClass} text-center font-mono text-base tracking-[0.35em]`}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting || otpCodeInput.length !== 6}
                      className="h-11 px-6 rounded-lg bg-[#D4AF37] hover:bg-[#C99A3B] text-[#061121] font-display text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {t('تأكيد الرمز والدخول', 'Verify & Sign In')}
                    </button>
                  </form>
                )}

                {otpError && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-500/30 text-xs font-semibold text-red-800 dark:text-red-300"
                  >
                    {tx(otpError)}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'register' && (
              <div>
                <h2 className="font-display text-lg font-bold text-[#0A192F] dark:text-white mb-1">
                  {t('نموذج طلب فتح حساب تجاري جديد', 'New Commercial Account Application')}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mb-5">
                  {t('يُنشأ الحساب بحالة', 'New accounts are created in')}{' '}
                  <strong className="text-[#B48320] dark:text-[#DFB55B]">
                    {t('قيد المراجعة (Pending)', 'Pending Review')}
                  </strong>{' '}
                  {t(
                    'ولا يُسمح بالتسجيل الذاتي بصلاحيات مدير الميناء أو موظف الجمارك.',
                    'status; self-registration for Port Admin or Customs Officer roles is prohibited.'
                  )}
                </p>

                {regSuccessMsg && (
                  <div
                    role="status"
                    data-testid="registration-success-banner"
                    className="mb-5 p-4 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-500/30 text-teal-900 dark:text-teal-100 space-y-2"
                  >
                    <div className="flex items-center gap-2 font-display text-sm font-bold">
                      <CheckCircle2 className="w-5 h-5 text-[#14B8A6]" />
                      <span>
                        {t(
                          'تم تسجيل الطلب بنجاح — الحالة: قيد المراجعة (Pending)',
                          'Application Submitted — Status: Pending Review'
                        )}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed">{tx(regSuccessMsg)}</p>
                    <button
                      type="button"
                      onClick={() => handleDemoLogin('port_admin')}
                      className="mt-1 px-3.5 py-2 text-xs font-bold rounded-lg bg-[#D4AF37] text-[#061121] hover:bg-[#C99A3B] cursor-pointer"
                    >
                      {t(
                        'معاينة الطلب واعتماده في لوحة مدير الميناء',
                        'Review & Approve in Port Admin Dashboard'
                      )}
                    </button>
                  </div>
                )}

                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="reg-fullname"
                        className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1.5"
                      >
                        {t('الاسم الكامل لمفوض الشركة', 'Authorized Representative Full Name')}
                      </label>
                      <input
                        id="reg-fullname"
                        type="text"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder={t('مثال: عبدالله أحمد باعبيد', 'e.g. Abdullah Ahmed Ba-Obaid')}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-org"
                        className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1.5"
                      >
                        {t('اسم الشركة / المؤسسة التجارية', 'Company / Commercial Entity Name')}
                      </label>
                      <input
                        id="reg-org"
                        type="text"
                        value={regOrg}
                        onChange={(e) => setRegOrg(e.target.value)}
                        placeholder={t('مثال: مؤسسة باعبيد للاستيراد', 'e.g. Ba-Obaid Trading Est.')}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="reg-crno"
                        className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1.5"
                      >
                        {t('رقم السجل التجاري المعتمد', 'Verified Commercial Registration No.')}
                      </label>
                      <input
                        id="reg-crno"
                        type="text"
                        value={regCommercialNo}
                        onChange={(e) => setRegCommercialNo(e.target.value)}
                        placeholder="CR-ADN-77412"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-role"
                        className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1.5"
                      >
                        {t(
                          'نوع النشاط التجاري (الأدوار الخارجية فقط)',
                          'Business Activity Type (External Roles Only)'
                        )}
                      </label>
                      <select
                        id="reg-role"
                        value={regRole}
                        onChange={(e) =>
                          setRegRole(e.target.value as 'importer' | 'shipping_agent')
                        }
                        className={inputClass}
                      >
                        <option value="importer">
                          {t(
                            'تاجر / مستورد / مخلص جمركي',
                            'Importer / Trader / Customs Broker'
                          )}
                        </option>
                        <option value="shipping_agent">
                          {t('وكيل ملاحي (Shipping Agent)', 'Shipping Agent')}
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1.5"
                      >
                        {t('البريد الإلكتروني التجاري', 'Business Email Address')}
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="trade@company.ye"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-password"
                        className="block text-xs font-bold text-[#0A192F] dark:text-slate-200 mb-1.5"
                      >
                        {t('كلمة المرور (8 أحرف على الأقل)', 'Password (min. 8 characters)')}
                      </label>
                      <input
                        id="reg-password"
                        type="password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="••••••••"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {regError && (
                    <div
                      role="alert"
                      className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-500/30 text-xs font-semibold text-red-800 dark:text-red-300"
                    >
                      {tx(regError)}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 h-11 rounded-lg bg-[#D4AF37] hover:bg-[#C99A3B] text-[#061121] font-display text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {submitting
                      ? t('جاري إرسال الطلب...', 'Submitting Application...')
                      : t('إرسال طلب فتح الحساب للمراجعة', 'Submit Account Request for Review')}
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Anti-Fraud Policy Sidebar (5 cols) */}
          <aside className="lg:col-span-5 bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-[#64FFDA]/14 rounded-xl p-5 space-y-3.5 text-xs text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-2 font-display text-sm font-bold text-[#0A192F] dark:text-white">
              <Lock className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
              <span>
                {t(
                  'ضوابط الأمن وعزل الصلاحيات في ميناء عدن',
                  'Aden Port Security & Role Isolation Controls'
                )}
              </span>
            </div>
            <ul className="space-y-3 leading-relaxed">
              <li className="pb-2.5 border-b border-slate-200 dark:border-white/10">
                <strong className="text-[#0A192F] dark:text-[#DFB55B] block mb-0.5">
                  {t(
                    '1. التحقق الصارم من الحسابات التجارية',
                    '1. Strict Commercial Account Vetting'
                  )}
                </strong>
                {t(
                  'تُنشأ الطلبات الخارجية بحالة قيد المراجعة (Pending) وتخضع لاعتماد مدير الميناء قبل تفعيلها، مع منع التسجيل الذاتي للأدوار الإدارية والجمركية.',
                  'External registrations start in Pending status and require Port Admin approval before activation; self-registration for Port Admin or Customs roles is strictly blocked.'
                )}
              </li>
              <li className="pb-2.5 border-b border-slate-200 dark:border-white/10">
                <strong className="text-[#0A192F] dark:text-[#DFB55B] block mb-0.5">
                  {t(
                    '2. عزل البيانات من الخادم لكل دور',
                    '2. Server-Enforced Data Isolation per Role'
                  )}
                </strong>
                {t(
                  'يرى التاجر حاويات حسابه فقط (importer_id)، ويرى الوكيل الملاحي سفن وكالته فقط (agent_id)، وتبقى تفاصيل المانيفست محجوبة عن الزوار.',
                  'Importers view only their assigned containers (importer_id), shipping agents view only their agency vessels (agent_id), and sensitive manifest fields stay redacted from public visitors.'
                )}
              </li>
              <li>
                <strong className="text-[#0A192F] dark:text-[#DFB55B] block mb-0.5">
                  {t(
                    '3. سجل تدقيق غير قابل للتعديل',
                    '3. Immutable Governance Audit Log'
                  )}
                </strong>
                {t(
                  'تُسجّل جميع إجراءات الاعتماد، الأرصفة، الفحص بالأشعة، السداد الإلكتروني، وتصاريح الخروج في سجل الرقابة الإدارية.',
                  'All account approvals, berth allocations, X-Ray inspections, e-payments, and Gate-Out passes are permanently recorded in the administrative audit log.'
                )}
              </li>
            </ul>
          </aside>
        </div>
      </div>

      {/* Directly Below Formal Login Form: One-Click Demo Access Section */}
      <div className="bg-[#0A192F] dark:bg-[#112240] text-white rounded-xl p-6 sm:p-7 space-y-5 border border-slate-800 dark:border-[#64FFDA]/20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 text-[#DFB55B] text-xs font-semibold mb-1">
              <Anchor className="w-4 h-4" />
              <span>
                {t(
                  'وصول سريع للمعاينة (حسابات تجريبية)',
                  'Quick Preview Access (Demo Accounts)'
                )}
              </span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold">
              {t(
                'دخول فوري بنقرة واحدة لتجربة الفئات الأربع',
                'One-Click Instant Access to All 4 Operational Roles'
              )}
            </h2>
          </div>
          <p className="text-xs text-slate-300 max-w-md">
            {t(
              'بعد الدخول، يمكنك التبديل الفوري بين جميع الأدوار من الشريط العلوي دون الحاجة لتسجيل الخروج أو إعادة إدخال كلمة المرور أو رمز OTP.',
              'Once signed in, switch instantly between all 4 roles from the top bar without logging out or re-entering credentials or OTP.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {DEMO_ROLES.map((item) => {
            const Icon = item.icon;
            const isLoading = loadingRole === item.role;
            return (
              <button
                key={item.role}
                type="button"
                disabled={loadingRole !== null}
                onClick={() => handleDemoLogin(item.role)}
                data-testid={`demo-login-${item.role}`}
                className="text-start p-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 hover:border-[#D4AF37] transition-all duration-200 flex flex-col justify-between gap-3 cursor-pointer disabled:opacity-60"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <Icon className="w-5 h-5 text-[#D4AF37]" />
                    <span className="text-[11px] font-semibold text-teal-300">
                      {isLoading
                        ? t('جاري الدخول...', 'Signing in...')
                        : t('دخول بنقرة واحدة', 'One-Click Sign In')}
                    </span>
                  </div>
                  <div className="font-display text-base font-bold text-white">
                    {isAr ? item.titleAr : item.titleEn}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-1">
                    {isAr ? item.actorAr : item.actorEn}
                  </div>
                </div>
                <p className="text-xs text-slate-300/90 leading-relaxed pt-2.5 border-t border-white/10">
                  {isAr ? item.scopeAr : item.scopeEn}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
