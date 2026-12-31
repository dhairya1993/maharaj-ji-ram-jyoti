'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Eye, EyeOff, KeyRound, LogOut, Mail, ShieldCheck, UserRound, X } from 'lucide-react';
import {
  beginGoogleSignIn, getTurnstileSiteKey, isEmailAuthEnabled, isGoogleOAuthEnabled, isSoftLaunchMode, isSupabaseConfigured, requestPasswordReset, signInWithEmail, signOut, signUpWithEmail, updateAccountPassword,
  type RamJyotiSession,
} from '@/lib/supabase-browser';
import { validateAuthCredentials, validateRecoveryPassword } from '@/lib/auth-recovery.js';
import { toSafeUserError } from '@/lib/error-safety.js';

export function isAuthFlagEnabled(value: string | undefined): boolean {
  return typeof value === 'string' && value.trim() === 'true';
}

export function resolveAuthFlags(
  googleOAuthValue: string | undefined = process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH,
  emailAuthValue: string | undefined = process.env.NEXT_PUBLIC_ENABLE_EMAIL_AUTH,
) {
  return {
    googleOAuthEnabled: isAuthFlagEnabled(googleOAuthValue),
    emailAuthEnabled: isAuthFlagEnabled(emailAuthValue),
  };
}

export async function attemptGoogleSignIn(
  googleOAuthEnabled: boolean,
  triggerOAuth: () => Promise<void> = beginGoogleSignIn,
) {
  if (!googleOAuthEnabled) {
    throw new Error('Google sign-in is disabled in this environment.');
  }
  await triggerOAuth();
}

export async function attemptEmailAuth<T>(
  emailAuthEnabled: boolean,
  triggerEmailAuth: () => Promise<T>,
): Promise<T> {
  if (!emailAuthEnabled) {
    throw new Error('Email sign-in is disabled in this environment.');
  }
  return triggerEmailAuth();
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: 'light' | 'dark' | 'auto';
          callback: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        },
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

const TURNSTILE_SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let turnstileScriptPromise: Promise<void> | null = null;

function ensureTurnstileScriptLoaded(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Window unavailable'));
  if (window.turnstile) return Promise.resolve();
  if (!turnstileScriptPromise) {
    turnstileScriptPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SCRIPT_URL}"]`);
      if (existing) {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('Turnstile failed to load')), { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = TURNSTILE_SCRIPT_URL;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        turnstileScriptPromise = null;
        reject(new Error('Turnstile failed to load'));
      };
      document.head.appendChild(script);
    });
  }
  return turnstileScriptPromise;
}

type RecoveryState = 'none' | 'ready' | 'invalid';

type Props = {
  session: RamJyotiSession | null;
  guestCloudActive?: boolean;
  onBeforeAuthSwitch?: () => Promise<void> | void;
  onAuthenticated: (session: RamJyotiSession) => Promise<void> | void;
  onSignedOut: () => void;
  language: 'en' | 'hi' | 'gu';
  recoveryState?: RecoveryState;
  recoveryError?: string;
  onClearRecovery?: () => void;
  authError?: string;
  onClearAuthError?: () => void;
  initialOpen?: boolean;
};

const labels = {
  en: {
    account: 'Account', signIn: 'Sign in', create: 'Create account', email: 'Email address', password: 'Password',
    emailPlaceholder: 'you@example.com', passwordPlaceholder: 'At least 8 characters',
    emailRequired: 'Please enter your email address.', emailInvalid: 'Please enter a valid email address.',
    showPassword: 'Show', hidePassword: 'Hide',
    google: 'Continue with Google', submitIn: 'Sign in', submitUp: 'Create account',
    switchIn: 'Already have an account? Sign in', switchUp: 'New here? Create an account',
    forgotLink: 'Forgot password?', forgotTitle: 'Reset password',
    forgotDesc: 'Enter your email address and we will send a secure password reset link.',
    forgotSubmit: 'Send reset link',
    forgotSent: 'If an account matches that email, a password reset link has been sent. Open the email link to set a new password.',
    backToSignIn: 'Back to sign in',
    recoveryTitle: 'Set a new password',
    recoveryDesc: 'Enter a new password of at least 8 characters for your account.',
    newPassword: 'New password', confirmPassword: 'Confirm new password',
    recoverySubmit: 'Update password',
    recoveryDone: 'Your password has been updated. Your account stays signed in.',
    recoveryTooShort: 'Password must be at least 8 characters.',
    recoveryMismatch: 'Both password fields must match.',
    recoveryInvalid: 'This password reset link is invalid or has expired. Request a new reset link below.',
    close: 'Close', logout: 'Sign out', guest: 'You are using guest mode.',
    signedFooter: 'Signed in · Cloud sync is active for this account.',
    note: 'Your account is optional. Guest Jaap remains available.',
    setup: 'Account services are not configured yet. Guest Jaap is ready to use.',
    softLaunchSetup: 'Devotional soft launch: Cloud accounts and sign-in are paused until staging verification completes. Guest Ram Naam Jaap on this device is active.',
    confirm: 'Check your email for the confirmation link, then return here to sign in.',
    error: 'Please check your details and try again.', working: 'Please wait…',
    signed: 'Your Jaap history is linked to this account.',
    captchaLabel: 'Security verification',
    captchaRequired: 'Please complete the security check before continuing.',
    captchaLoadError: 'Security check could not load. Please reload or check your connection.',
    disabledNotice: 'Account sign-in is currently unavailable in this environment. Guest Jaap remains available.',
    emailDisabledNote: 'Email sign-in and password registration are currently disabled. Guest Ram Naam Jaap remains active on this device.',
    guestCloudNotice: 'Temporary guest cloud session is active for this browser. Guest data may not be recoverable if browser data or session storage is cleared. Create an account or sign in to preserve progress across devices.',
  },
  hi: {
    account: 'खाता', signIn: 'लॉग इन', create: 'खाता बनाएँ', email: 'ईमेल पता', password: 'पासवर्ड',
    emailPlaceholder: 'naam@example.com', passwordPlaceholder: 'कम से कम 8 अक्षर',
    emailRequired: 'कृपया अपना ईमेल पता दर्ज करें।', emailInvalid: 'कृपया एक मान्य ईमेल पता दर्ज करें।',
    showPassword: 'दिखाएँ', hidePassword: 'छिपाएँ',
    google: 'Google से जारी रखें', submitIn: 'लॉग इन', submitUp: 'खाता बनाएँ',
    switchIn: 'पहले से खाता है? लॉग इन करें', switchUp: 'नए हैं? खाता बनाएँ',
    forgotLink: 'पासवर्ड भूल गए?', forgotTitle: 'पासवर्ड रीसेट करें',
    forgotDesc: 'अपना ईमेल पता दर्ज करें; हम पासवर्ड रीसेट करने का सुरक्षित लिंक भेजेंगे।',
    forgotSubmit: 'रीसेट लिंक भेजें',
    forgotSent: 'यदि इस ईमेल से कोई खाता जुड़ा है, तो पासवर्ड रीसेट लिंक भेज दिया गया है। नया पासवर्ड सेट करने के लिए ईमेल का लिंक खोलें।',
    backToSignIn: 'लॉग इन पर वापस जाएँ',
    recoveryTitle: 'नया पासवर्ड सेट करें',
    recoveryDesc: 'अपने खाते के लिए कम से कम 8 अक्षरों का नया पासवर्ड चुनें।',
    newPassword: 'नया पासवर्ड', confirmPassword: 'नया पासवर्ड दोहराएँ',
    recoverySubmit: 'पासवर्ड अपडेट करें',
    recoveryDone: 'आपका पासवर्ड अपडेट हो गया है। आपका खाता साइन इन है।',
    recoveryTooShort: 'पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।',
    recoveryMismatch: 'दोनों पासवर्ड एक जैसे होने चाहिए।',
    recoveryInvalid: 'यह पासवर्ड रीसेट लिंक अमान्य है या समाप्त हो चुका है। नीचे से नया रीसेट लिंक मँगवाएँ।',
    close: 'बंद करें', logout: 'लॉग आउट', guest: 'आप अतिथि मोड में हैं।',
    signedFooter: 'साइन इन · इस खाते के लिए क्लाउड सिंक सक्रिय है।',
    note: 'खाता वैकल्पिक है। अतिथि जाप हमेशा उपलब्ध है।',
    setup: 'खाता सेवा अभी सेट नहीं है। अतिथि जाप उपलब्ध है।',
    softLaunchSetup: 'भक्तिमय सॉफ्ट लॉन्च: परीक्षण पूर्ण होने तक क्लाउड खाता और लॉग इन अस्थायी रूप से बंद हैं। इस डिवाइस पर अतिथि राम नाम जाप उपलब्ध है।',
    confirm: 'पुष्टि लिंक के लिए अपना ईमेल देखें, फिर यहाँ लॉग इन करें।',
    error: 'कृपया जानकारी जाँचकर फिर प्रयास करें।', working: 'कृपया प्रतीक्षा करें…',
    signed: 'आपका जाप इतिहास इस खाते से जुड़ा है।',
    captchaLabel: 'सुरक्षा सत्यापन',
    captchaRequired: 'आगे बढ़ने से पहले कृपया सुरक्षा जांच पूरी करें।',
    captchaLoadError: 'सुरक्षा जांच लोड नहीं हो सकी। कृपया पृष्ठ रीलोड करें या नेटवर्क जांचें।',
    disabledNotice: 'इस वातावरण में अभी खाता साइन-इन उपलब्ध नहीं है। अतिथि जाप हमेशा उपलब्ध है।',
    emailDisabledNote: 'ईमेल लॉग इन और नया खाता पंजीकरण अभी बंद हैं। इस डिवाइस पर अतिथि राम नाम जाप सक्रिय है।',
    guestCloudNotice: 'इस ब्राउज़र के लिए अस्थायी अतिथि क्लाउड सत्र सक्रिय है। ब्राउज़र डेटा या सत्र हटने पर अतिथि डेटा पुनर्प्राप्त नहीं हो सकेगा। सभी डिवाइस पर सुरक्षित रखने के लिए खाता बनाएँ या लॉग इन करें।',
  },
  gu: {
    account: 'એકાઉન્ટ', signIn: 'લૉગિન', create: 'એકાઉન્ટ બનાવો', email: 'ઈમેલ સરનામું', password: 'પાસવર્ડ',
    emailPlaceholder: 'naam@example.com', passwordPlaceholder: 'ઓછામાં ઓછા 8 અક્ષરો',
    emailRequired: 'કૃપા કરીને તમારું ઈમેલ સરનામું લખો.', emailInvalid: 'કૃપા કરીને માન્ય ઈમેલ સરનામું લખો.',
    showPassword: 'બતાવો', hidePassword: 'છુપાવો',
    google: 'Google દ્વારા આગળ વધો', submitIn: 'લૉગિન કરો', submitUp: 'એકાઉન્ટ બનાવો',
    switchIn: 'પહેલેથી એકાઉન્ટ છે? લૉગિન કરો', switchUp: 'નવા છો? એકાઉન્ટ બનાવો',
    forgotLink: 'પાસવર્ડ ભૂલી ગયા છો?', forgotTitle: 'પાસવર્ડ રીસેટ કરો',
    forgotDesc: 'તમારું ઈમેલ સરનામું દાખલ કરો; અમે પાસવર્ડ રીસેટ કરવાની સુરક્ષિત લિંક મોકલીશું.',
    forgotSubmit: 'રીસેટ લિંક મોકલો',
    forgotSent: 'જો આ ઈમેલ સાથે કોઈ એકાઉન્ટ જોડાયેલું હશે, તો પાસવર્ડ રીસેટ લિંક મોકલવામાં આવી છે. નવો પાસવર્ડ સેટ કરવા ઈમેલમાંની લિંક ખોલો.',
    backToSignIn: 'લૉગિન પર પાછા જાઓ',
    recoveryTitle: 'નવો પાસવર્ડ સેટ કરો',
    recoveryDesc: 'તમારા એકાઉન્ટ માટે ઓછામાં ઓછા 8 અક્ષરોનો નવો પાસવર્ડ પસંદ કરો.',
    newPassword: 'નવો પાસવર્ડ', confirmPassword: 'નવો પાસવર્ડ ફરી લખો',
    recoverySubmit: 'પાસવર્ડ અપડેટ કરો',
    recoveryDone: 'તમારો પાસવર્ડ અપડેટ થઈ ગયો છે. તમારું એકાઉન્ટ લૉગિન છે.',
    recoveryTooShort: 'પાસવર્ડ ઓછામાં ઓછા 8 અક્ષરોનો હોવો જોઈએ.',
    recoveryMismatch: 'બંને પાસવર્ડ સરખા હોવા જોઈએ.',
    recoveryInvalid: 'આ પાસવર્ડ રીસેટ લિંક અમાન્ય છે અથવા તેની સમયમર્યાદા પૂરી થઈ ગઈ છે. નીચેથી નવી લિંક મંગાવો.',
    close: 'બંધ કરો', logout: 'લૉગઆઉટ', guest: 'તમે ગેસ્ટ મોડમાં છો.',
    signedFooter: 'લૉગિન · આ એકાઉન્ટ માટે ક્લાઉડ સિંક સક્રિય છે.',
    note: 'એકાઉન્ટ વૈકલ્પિક છે. ગેસ્ટ જાપ હંમેશાં ઉપલબ્ધ છે.',
    setup: 'એકાઉન્ટ સેવા હજી સેટ નથી. ગેસ્ટ જાપ ચાલુ છે.',
    softLaunchSetup: 'ભક્તિમય સૉફ્ટ લૉન્ચ: ચકાસણી પૂર્ણ થાય ત્યાં સુધી ક્લાઉડ એકાઉન્ટ અને લૉગિન બંધ છે. આ ડિવાઇસ પર ગેસ્ટ રામ નામ જાપ ઉપલબ્ધ છે.',
    confirm: 'કન્ફર્મેશન લિંક માટે ઈમેલ તપાસો, પછી અહીં લૉગિન કરો.',
    error: 'માહિતી તપાસીને ફરી પ્રયાસ કરો.', working: 'કૃપા કરીને રાહ જુઓ…',
    signed: 'તમારો જાપ ઇતિહાસ આ એકાઉન્ટ સાથે જોડાયેલો છે.',
    captchaLabel: 'સુરક્ષા ચકાસણી',
    captchaRequired: 'આગળ વધતાં પહેલાં કૃપા કરીને સુરક્ષા ચકાસણી પૂર્ણ કરો.',
    captchaLoadError: 'સુરક્ષા ચકાસણી લોડ થઈ શકી નથી. કૃપા કરીને પેજ રિલોડ કરો અથવા નેટવર્ક તપાસો.',
    disabledNotice: 'આ વાતાવરણમાં હાલ એકાઉન્ટ સાઇન-ઇન ઉપલબ્ધ નથી. ગેસ્ટ જાપ હંમેશાં ઉપલબ્ધ છે.',
    emailDisabledNote: 'ઈમેલ લૉગિન અને નવું એકાઉન્ટ નોંધણી હાલ બંધ છે. આ ડિવાઇસ પર ગેસ્ટ રામ નામ જાપ સક્રિય છે.',
    guestCloudNotice: 'આ બ્રાઉઝર માટે હંગામી ગેસ્ટ ક્લાઉડ સેશન સક્રિય છે. બ્રાઉઝર ડેટા અથવા સેશન ભૂંસાય તો ગેસ્ટ ડેટા પાછો મેળવી શકાશે નહીં. બધા ડિવાઇસ પર સુરક્ષિત રાખવા એકાઉન્ટ બનાવો અથવા લૉગિન કરો.',
  },
};

type PasswordFieldProps = {
  id: string;
  name: string;
  label: string;
  value: string;
  autoComplete: string;
  placeholder: string;
  visible: boolean;
  showLabel: string;
  hideLabel: string;
  invalid?: boolean;
  describedBy?: string;
  onChange: (value: string) => void;
  onToggle: () => void;
};

function PasswordField({
  id,
  name,
  label,
  value,
  autoComplete,
  placeholder,
  visible,
  showLabel,
  hideLabel,
  invalid = false,
  describedBy,
  onChange,
  onToggle,
}: PasswordFieldProps) {
  const toggleLabel = `${visible ? hideLabel : showLabel} ${label}`;
  return (
    <div className="auth-field">
      <label htmlFor={id}>
        <span>{label}</span>
      </label>
      <div className="auth-password-wrap">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          minLength={8}
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? describedBy : undefined}
        />
        <button
          type="button"
          className="auth-password-toggle"
          onClick={onToggle}
          aria-label={toggleLabel}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

function focusModalControl(dialog: HTMLElement | null, preferredId?: string) {
  if (!dialog) return;
  const preferred = preferredId ? dialog.querySelector<HTMLElement>(`#${preferredId}:not(:disabled)`) : null;
  const fallback =
    preferred ??
    dialog.querySelector<HTMLElement>('input:not(:disabled)') ??
    dialog.querySelector<HTMLElement>('button.auth-google:not(:disabled)') ??
    dialog.querySelector<HTMLElement>('button.auth-submit:not(:disabled)') ??
    dialog.querySelector<HTMLElement>('button.auth-close:not(:disabled)');
  fallback?.focus();
}

export default function AccountControl({
  session,
  guestCloudActive = false,
  onBeforeAuthSwitch,
  onAuthenticated,
  onSignedOut,
  language,
  recoveryState = 'none',
  recoveryError = '',
  onClearRecovery,
  authError = '',
  onClearAuthError,
  initialOpen = false,
}: Props) {
  const t = labels[language];
  const [open, setOpen] = useState(initialOpen);
  const [mode, setMode] = useState<'in' | 'up' | 'forgot'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [invalidFields, setInvalidFields] = useState<{
    email?: boolean;
    password?: boolean;
    newPassword?: boolean;
    confirmPassword?: boolean;
  }>({});

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);
  const captchaContainerRef = useRef<HTMLDivElement | null>(null);
  const captchaWidgetIdRef = useRef<string | null>(null);

  const softLaunch = isSoftLaunchMode();
  const googleOAuthEnabled = isGoogleOAuthEnabled();
  const emailAuthEnabled = isEmailAuthEnabled();
  const turnstileSiteKey = !softLaunch && isSupabaseConfigured() ? getTurnstileSiteKey() : null;
  const isRecoveryReady = !softLaunch && recoveryState === 'ready' && Boolean(session);
  const isRecoveryInvalid = !softLaunch && recoveryState === 'invalid';
  const hasAuthError = !softLaunch && Boolean(authError) && !session && !isRecoveryInvalid;
  const isOpen = open || isRecoveryReady || isRecoveryInvalid || hasAuthError;
  const activeMode = emailAuthEnabled && isRecoveryInvalid ? 'forgot' : mode;
  const emailHandle = session?.user.email?.split('@')[0] || t.account;
  const triggerAriaLabel = session ? `${t.account}: ${emailHandle}` : t.account;
  const visibleMessage = message || (isRecoveryInvalid ? (recoveryError || t.recoveryInvalid) : hasAuthError ? authError : '');
  const isErrorBanner = error || (isRecoveryInvalid && !message) || (hasAuthError && !message);
  const errorMessageId = isErrorBanner && visibleMessage ? 'auth-error-message' : undefined;

  const resetCaptchaState = useCallback(() => {
    setCaptchaToken('');
    if (captchaWidgetIdRef.current && typeof window !== 'undefined' && window.turnstile) {
      try {
        window.turnstile.reset(captchaWidgetIdRef.current);
      } catch {
        /* Ignore Turnstile reset errors after unmount. */
      }
    }
  }, []);

  const resetSensitiveFields = useCallback(() => {
    setPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    resetCaptchaState();
  }, [resetCaptchaState]);

  function closeModal() {
    setOpen(false);
    resetSensitiveFields();
    setInvalidFields({});
    if (recoveryState !== 'none') onClearRecovery?.();
    if (authError) onClearAuthError?.();
    requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
  }

  function switchAuthMode(nextMode: 'in' | 'up' | 'forgot') {
    if (recoveryState !== 'none') {
      // Preserve modal visibility when transitioning out of invalid recovery auto-open state.
      setOpen(true);
      onClearRecovery?.();
    }
    if (authError) onClearAuthError?.();
    setMode(nextMode);
    setPassword('');
    setShowPassword(false);
    setMessage('');
    setError(false);
    setInvalidFields({});
    resetCaptchaState();
    requestAnimationFrame(() => {
      focusModalControl(dialogRef.current, 'auth-email');
    });
  }

  useEffect(() => {
    const showTurnstile = Boolean(isOpen && turnstileSiteKey && emailAuthEnabled && !session && !isRecoveryReady);
    if (!showTurnstile || !turnstileSiteKey) return;
    let active = true;
    const container = captchaContainerRef.current;
    if (!container) return;

    void ensureTurnstileScriptLoaded()
      .then(() => {
        if (!active || !container || !window.turnstile) return;
        container.innerHTML = '';
        captchaWidgetIdRef.current = window.turnstile.render(container, {
          sitekey: turnstileSiteKey,
          theme: 'light',
          callback: (token: string) => {
            if (!active) return;
            setCaptchaToken(token);
          },
          'expired-callback': () => {
            if (!active) return;
            setCaptchaToken('');
          },
          'error-callback': () => {
            if (!active) return;
            setCaptchaToken('');
          },
        });
      })
      .catch(() => {
        if (!active) return;
        setError(true);
        setMessage(t.captchaLoadError);
      });

    return () => {
      active = false;
      if (captchaWidgetIdRef.current && typeof window !== 'undefined' && window.turnstile) {
        try {
          window.turnstile.remove(captchaWidgetIdRef.current);
        } catch {
          /* Ignore Turnstile cleanup failure. */
        }
      }
      captchaWidgetIdRef.current = null;
    };
  }, [isOpen, turnstileSiteKey, emailAuthEnabled, session, isRecoveryReady, activeMode, t.captchaLoadError]);

  useEffect(() => {
    if (!isOpen) return;
    const preferredId = isRecoveryReady ? 'auth-new-password' : 'auth-email';
    const focusTimer = requestAnimationFrame(() => {
      focusModalControl(dialogRef.current, preferredId);
    });
    return () => cancelAnimationFrame(focusTimer);
  }, [isOpen, isRecoveryReady]);

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined' || typeof window === 'undefined') return;
    const savedScrollY = window.scrollY;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;
    const previousBodyPosition = document.body.style.position;
    const previousBodyTop = document.body.style.top;
    const previousBodyLeft = document.body.style.left;
    const previousBodyRight = document.body.style.right;
    const previousBodyWidth = document.body.style.width;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${savedScrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';

    return () => {
      const previousScrollBehavior = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = 'auto';
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBodyOverflow;
      document.body.style.position = previousBodyPosition;
      document.body.style.top = previousBodyTop;
      document.body.style.left = previousBodyLeft;
      document.body.style.right = previousBodyRight;
      document.body.style.width = previousBodyWidth;
      void document.documentElement.offsetHeight;
      window.scrollTo(0, savedScrollY);
      document.documentElement.style.scrollBehavior = previousScrollBehavior;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        resetSensitiveFields();
        setInvalidFields({});
        if (recoveryState !== 'none') onClearRecovery?.();
        if (authError) onClearAuthError?.();
        requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, recoveryState, onClearRecovery, authError, onClearAuthError, resetSensitiveFields]);

  async function submit() {
    if (busy) return;
    if (!emailAuthEnabled) return;
    const check = validateAuthCredentials({ email, password, mode: activeMode });
    if (!check.valid) {
      setError(true);
      setInvalidFields(
        check.reason === 'password_too_short' ? { password: true } : { email: true },
      );
      setMessage(
        check.reason === 'email_required'
          ? t.emailRequired
          : check.reason === 'email_invalid'
            ? t.emailInvalid
            : t.recoveryTooShort,
      );
      return;
    }
    if (turnstileSiteKey && !captchaToken.trim()) {
      setError(true);
      setMessage(t.captchaRequired);
      return;
    }
    setBusy(true); setMessage(''); setError(false); setInvalidFields({});
    const submittedCaptcha = turnstileSiteKey ? captchaToken : undefined;
    try {
      await attemptEmailAuth(emailAuthEnabled, async () => {
        if (activeMode === 'forgot') {
          await requestPasswordReset(email.trim(), submittedCaptcha);
          setMessage(t.forgotSent);
          if (recoveryState !== 'none') {
            setOpen(true);
            onClearRecovery?.();
          }
        } else if (activeMode === 'in') {
          await onBeforeAuthSwitch?.();
          const next = await signInWithEmail(email.trim(), password, submittedCaptcha);
          await onAuthenticated(next);
          resetSensitiveFields();
          setOpen(false);
          requestAnimationFrame(() => triggerRef.current?.focus());
        } else {
          await onBeforeAuthSwitch?.();
          const result = await signUpWithEmail(email.trim(), password, submittedCaptcha);
          if (result.session) {
            await onAuthenticated(result.session);
            resetSensitiveFields();
            setOpen(false);
            requestAnimationFrame(() => triggerRef.current?.focus());
          } else {
            resetSensitiveFields();
            setMessage(t.confirm);
          }
        }
      });
    } catch (e) {
      setError(true);
      setInvalidFields({ email: true, password: activeMode !== 'forgot' });
      setMessage(toSafeUserError(e, t.error));
    } finally {
      if (turnstileSiteKey) resetCaptchaState();
      setBusy(false);
    }
  }

  async function submitRecoveryPassword() {
    if (busy) return;
    const check = validateRecoveryPassword(newPassword, confirmPassword);
    if (!check.valid) {
      setError(true);
      setInvalidFields(
        check.reason === 'mismatch'
          ? { newPassword: true, confirmPassword: true }
          : { newPassword: true },
      );
      setMessage(check.reason === 'mismatch' ? t.recoveryMismatch : t.recoveryTooShort);
      return;
    }
    setBusy(true); setMessage(''); setError(false); setInvalidFields({});
    try {
      await updateAccountPassword(newPassword);
      resetSensitiveFields();
      onClearRecovery?.();
      setOpen(true);
      setMessage(t.recoveryDone);
    } catch (e) {
      setError(true);
      setInvalidFields({ newPassword: true, confirmPassword: true });
      setMessage(toSafeUserError(e, t.recoveryInvalid));
    } finally { setBusy(false); }
  }

  async function logout() {
    if (busy) return;
    setBusy(true); setMessage(''); setError(false);
    try {
      await signOut();
      onSignedOut();
      closeModal();
    }
    catch (e) { setError(true); setMessage(toSafeUserError(e, t.error)); }
    finally { setBusy(false); }
  }

  const modalMarkup = isOpen ? <div className="auth-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}>
      <section ref={dialogRef} className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button type="button" className="auth-close" onClick={closeModal} aria-label={t.close}><X size={18} aria-hidden="true" /></button>
        <div className="auth-symbol" aria-hidden="true">{isRecoveryReady || activeMode === 'forgot' ? <KeyRound size={24} /> : <ShieldCheck size={25} />}</div>
        <span className="section-kicker">MAHARAJ JI RAM JYOTI</span>
        <h2 id="auth-title">
          {isRecoveryReady ? t.recoveryTitle : session ? t.account : (!googleOAuthEnabled && !emailAuthEnabled) ? t.account : activeMode === 'forgot' ? t.forgotTitle : !emailAuthEnabled ? t.signIn : mode === 'in' ? t.signIn : t.create}
        </h2>
        {isRecoveryReady && session ? <>
          <p className="auth-description">{t.recoveryDesc}</p>
          <div className="auth-user"><UserRound size={17} aria-hidden="true" /><span>{session.user.email}</span></div>
          <form className="auth-form" onSubmit={(event) => { event.preventDefault(); void submitRecoveryPassword(); }} noValidate>
            <PasswordField
              id="auth-new-password"
              name="new-password"
              label={t.newPassword}
              value={newPassword}
              autoComplete="new-password"
              placeholder={t.passwordPlaceholder}
              visible={showNewPassword}
              showLabel={t.showPassword}
              hideLabel={t.hidePassword}
              invalid={Boolean(invalidFields.newPassword)}
              describedBy={errorMessageId}
              onChange={(val) => {
                setNewPassword(val);
                if (invalidFields.newPassword) setInvalidFields((prev) => ({ ...prev, newPassword: false }));
              }}
              onToggle={() => setShowNewPassword((prev) => !prev)}
            />
            <PasswordField
              id="auth-confirm-password"
              name="confirm-password"
              label={t.confirmPassword}
              value={confirmPassword}
              autoComplete="new-password"
              placeholder={t.passwordPlaceholder}
              visible={showConfirmPassword}
              showLabel={t.showPassword}
              hideLabel={t.hidePassword}
              invalid={Boolean(invalidFields.confirmPassword)}
              describedBy={errorMessageId}
              onChange={(val) => {
                setConfirmPassword(val);
                if (invalidFields.confirmPassword) setInvalidFields((prev) => ({ ...prev, confirmPassword: false }));
              }}
              onToggle={() => setShowConfirmPassword((prev) => !prev)}
            />
            <button
              type="submit"
              className="button button-primary auth-submit"
              disabled={busy}
            >
              <KeyRound size={15} aria-hidden="true" />{busy ? t.working : t.recoverySubmit}
            </button>
          </form>
        </> : session ? <>
          <p className="auth-description">{t.signed}</p>
          <div className="auth-user"><UserRound size={17} aria-hidden="true" /><span>{session.user.email || (typeof session.user.user_metadata?.full_name === 'string' && session.user.user_metadata.full_name) || t.signed}</span></div>
          <button type="button" className="button button-primary auth-submit" disabled={busy} onClick={logout}><LogOut size={16} aria-hidden="true" />{busy ? t.working : t.logout}</button>
        </> : <>
          <p className="auth-description">{activeMode === 'forgot' ? t.forgotDesc : t.note}</p>
          {guestCloudActive && activeMode !== 'forgot' && (
            <div className="auth-guest-cloud-note"><ShieldCheck size={16} aria-hidden="true" /><p>{t.guestCloudNotice}</p></div>
          )}
          {!isSupabaseConfigured() ? <div className="auth-setup"><ShieldCheck size={17} aria-hidden="true" /><p>{softLaunch ? t.softLaunchSetup : t.setup}</p></div> : <>
            {googleOAuthEnabled && activeMode !== 'forgot' && <>
              <button type="button" className="button auth-google" disabled={busy} onClick={async () => { if (busy) return; try { setBusy(true); await attemptGoogleSignIn(googleOAuthEnabled, async () => { await onBeforeAuthSwitch?.(); await beginGoogleSignIn(); }); } catch (e) { setBusy(false); setError(true); setMessage(toSafeUserError(e, t.error)); } }}><span className="google-g">G</span>{t.google}</button>
              {emailAuthEnabled && <div className="auth-divider"><span />OR<span /></div>}
            </>}
            {emailAuthEnabled ? <>
              <form className="auth-form" onSubmit={(event) => { event.preventDefault(); void submit(); }} noValidate>
                <div className="auth-field">
                  <label htmlFor="auth-email">
                    <span>{t.email}</span>
                  </label>
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (invalidFields.email) setInvalidFields((prev) => ({ ...prev, email: false }));
                    }}
                    placeholder={t.emailPlaceholder}
                    aria-invalid={invalidFields.email || undefined}
                    aria-describedby={invalidFields.email ? errorMessageId : undefined}
                  />
                </div>
                {activeMode !== 'forgot' && (
                  <PasswordField
                    id="auth-password"
                    name="password"
                    label={t.password}
                    value={password}
                    autoComplete={activeMode === 'in' ? 'current-password' : 'new-password'}
                    placeholder={t.passwordPlaceholder}
                    visible={showPassword}
                    showLabel={t.showPassword}
                    hideLabel={t.hidePassword}
                    invalid={Boolean(invalidFields.password)}
                    describedBy={errorMessageId}
                    onChange={(val) => {
                      setPassword(val);
                      if (invalidFields.password) setInvalidFields((prev) => ({ ...prev, password: false }));
                    }}
                    onToggle={() => setShowPassword((prev) => !prev)}
                  />
                )}
                {turnstileSiteKey && (
                  <div ref={captchaContainerRef} className="auth-captcha" aria-label={t.captchaLabel} />
                )}
                <button
                  type="submit"
                  className="button button-primary auth-submit"
                  disabled={busy}
                >
                  <Mail size={15} aria-hidden="true" />{busy ? t.working : activeMode === 'forgot' ? t.forgotSubmit : activeMode === 'in' ? t.submitIn : t.submitUp}
                </button>
              </form>
              {activeMode === 'in' && (
                <button type="button" className="auth-switch" onClick={() => switchAuthMode('forgot')}>{t.forgotLink}</button>
              )}
              <button
                type="button"
                className="auth-switch"
                onClick={() => switchAuthMode(activeMode === 'in' ? 'up' : 'in')}
              >
                {activeMode === 'forgot' ? t.backToSignIn : activeMode === 'in' ? t.switchUp : t.switchIn}
              </button>
            </> : !googleOAuthEnabled && (
              <div className="auth-setup"><ShieldCheck size={17} aria-hidden="true" /><p>{t.disabledNotice}</p></div>
            )}
          </>}
        </>}
        {visibleMessage && <p id="auth-error-message" className={`auth-message ${isErrorBanner ? 'is-error' : ''}`} role="status" aria-live="polite">{visibleMessage}</p>}
        <p className="auth-footnote">{session ? t.signedFooter : t.guest}</p>
      </section>
    </div> : null;

  return <>
    <button
      ref={triggerRef}
      type="button"
      className={`account-trigger ${session ? 'is-signed-in' : ''}`}
      aria-label={triggerAriaLabel}
      onClick={() => { setOpen(true); setMessage(''); setError(false); setInvalidFields({}); if (authError) onClearAuthError?.(); }}
    >
      <UserRound size={15} aria-hidden="true" /> <span>{emailHandle}</span>
    </button>
    {modalMarkup && (typeof document !== 'undefined' ? createPortal(modalMarkup, document.body) : modalMarkup)}
  </>;
}
