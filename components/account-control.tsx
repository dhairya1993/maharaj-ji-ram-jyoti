'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LogOut, Mail, ShieldCheck, UserRound, X } from 'lucide-react';
import {
  beginGoogleSignIn, isSupabaseConfigured, signInWithEmail, signOut, signUpWithEmail,
  type RamJyotiSession,
} from '@/lib/supabase-browser';

type Props = {
  session: RamJyotiSession | null;
  onAuthenticated: (session: RamJyotiSession) => Promise<void> | void;
  onSignedOut: () => void;
  language: 'en' | 'hi' | 'gu';
  initialOpen?: boolean;
};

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

const labels = {
  en: { account: 'Account', signIn: 'Sign in', create: 'Create account', email: 'Email address', password: 'Password', google: 'Continue with Google', submitIn: 'Sign in', submitUp: 'Create account', switchIn: 'Already have an account? Sign in', switchUp: 'New here? Create an account', close: 'Close', logout: 'Sign out', guest: 'You are using guest mode.', note: 'Your account is optional. Guest Jaap remains available.', setup: 'Account services are not configured yet. Guest Jaap is ready to use.', disabledNotice: 'Account sign-in is currently unavailable in this environment. Guest Jaap remains available.', methodDisabled: 'This sign-in method is currently disabled.', confirm: 'Check your email for the confirmation link, then return here to sign in.', error: 'Please check your details and try again.', working: 'Please wait…', signed: 'Your Jaap history is linked to this account.' },
  hi: { account: 'खाता', signIn: 'लॉग इन', create: 'खाता बनाएँ', email: 'ईमेल पता', password: 'पासवर्ड', google: 'Google से जारी रखें', submitIn: 'लॉग इन', submitUp: 'खाता बनाएँ', switchIn: 'पहले से खाता है? लॉग इन करें', switchUp: 'नए हैं? खाता बनाएँ', close: 'बंद करें', logout: 'लॉग आउट', guest: 'आप अतिथि मोड में हैं।', note: 'खाता वैकल्पिक है। अतिथि जाप हमेशा उपलब्ध है।', setup: 'खाता सेवा अभी सेट नहीं है। अतिथि जाप उपलब्ध है।', disabledNotice: 'इस वातावरण में अभी खाता साइन-इन उपलब्ध नहीं है। अतिथि जाप हमेशा उपलब्ध है।', methodDisabled: 'यह साइन-इन विकल्प अभी बंद है।', confirm: 'पुष्टि लिंक के लिए अपना ईमेल देखें, फिर यहाँ लॉग इन करें।', error: 'कृपया जानकारी जाँचकर फिर प्रयास करें।', working: 'कृपया प्रतीक्षा करें…', signed: 'आपका जाप इतिहास इस खाते से जुड़ा है।' },
  gu: { account: 'એકાઉન્ટ', signIn: 'લૉગિન', create: 'એકાઉન્ટ બનાવો', email: 'ઈમેલ સરનામું', password: 'પાસવર્ડ', google: 'Google દ્વારા આગળ વધો', submitIn: 'લૉગિન કરો', submitUp: 'એકાઉન્ટ બનાવો', switchIn: 'પહેલેથી એકાઉન્ટ છે? લૉગિન કરો', switchUp: 'નવા છો? એકાઉન્ટ બનાવો', close: 'બંધ કરો', logout: 'લૉગઆઉટ', guest: 'તમે ગેસ્ટ મોડમાં છો.', note: 'એકાઉન્ટ વૈકલ્પિક છે. ગેસ્ટ જાપ હંમેશાં ઉપલબ્ધ છે.', setup: 'એકાઉન્ટ સેવા હજી સેટ નથી. ગેસ્ટ જાપ ચાલુ છે.', disabledNotice: 'આ વાતાવરણમાં હાલ એકાઉન્ટ સાઇન-ઇન ઉપલબ્ધ નથી. ગેસ્ટ જાપ હંમેશાં ઉપલબ્ધ છે.', methodDisabled: 'આ સાઇન-ઇન વિકલ્પ હાલ બંધ છે.', confirm: 'કન્ફર્મેશન લિંક માટે ઈમેલ તપાસો, પછી અહીં લૉગિન કરો.', error: 'માહિતી તપાસીને ફરી પ્રયાસ કરો.', working: 'કૃપા કરીને રાહ જુઓ…', signed: 'તમારો જાપ ઇતિહાસ આ એકાઉન્ટ સાથે જોડાયેલો છે.' },
};

export default function AccountControl({ session, onAuthenticated, onSignedOut, language, initialOpen = false }: Props) {
  const t = labels[language];
  const { googleOAuthEnabled, emailAuthEnabled } = resolveAuthFlags(
    process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH,
    process.env.NEXT_PUBLIC_ENABLE_EMAIL_AUTH,
  );
  const [open, setOpen] = useState(initialOpen);
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const closeDialog = useCallback(() => {
    setOpen(false);
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
    }
  }, []);

  useEffect(() => {
    if (!open || typeof document === 'undefined' || typeof window === 'undefined') return;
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
    closeButtonRef.current?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDialog();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBodyOverflow;
      document.body.style.position = previousBodyPosition;
      document.body.style.top = previousBodyTop;
      document.body.style.left = previousBodyLeft;
      document.body.style.right = previousBodyRight;
      document.body.style.width = previousBodyWidth;
      window.scrollTo({ top: savedScrollY, behavior: 'instant' as ScrollBehavior });
    };
  }, [open, closeDialog]);

  async function startGoogleSignIn() {
    setBusy(true); setMessage(''); setError(false);
    try {
      await attemptGoogleSignIn(googleOAuthEnabled, beginGoogleSignIn);
    } catch (e) {
      setBusy(false);
      setError(true);
      setMessage(!googleOAuthEnabled ? t.methodDisabled : e instanceof Error ? e.message : t.error);
    }
  }

  async function submit() {
    if (!emailAuthEnabled) {
      setError(true);
      setMessage(t.methodDisabled);
      return;
    }
    setBusy(true); setMessage(''); setError(false);
    try {
      await attemptEmailAuth(emailAuthEnabled, async () => {
        if (mode === 'in') {
          const next = await signInWithEmail(email.trim(), password);
          await onAuthenticated(next);
          setOpen(false);
        } else {
          const result = await signUpWithEmail(email.trim(), password);
          if (result.session) {
            await onAuthenticated(result.session);
            setOpen(false);
          } else setMessage(t.confirm);
        }
      });
    } catch (e) {
      setError(true);
      setMessage(e instanceof Error ? e.message : t.error);
    } finally { setBusy(false); }
  }

  async function logout() {
    setBusy(true); setMessage(''); setError(false);
    try { await signOut(); onSignedOut(); setOpen(false); }
    catch (e) { setError(true); setMessage(e instanceof Error ? e.message : t.error); }
    finally { setBusy(false); }
  }

  const anyMethodEnabled = googleOAuthEnabled || emailAuthEnabled;
  const dialogHeading = session
    ? t.account
    : !anyMethodEnabled
      ? t.account
      : !emailAuthEnabled
        ? t.signIn
        : mode === 'in'
          ? t.signIn
          : t.create;

  const modalContent = open ? (
    <div
      className="auth-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeDialog();
      }}
    >
      <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button ref={closeButtonRef} type="button" className="auth-close" onClick={closeDialog} aria-label={t.close}><X size={18} /></button>
        <div className="auth-symbol"><ShieldCheck size={25} /></div>
        <span className="section-kicker">MAHARAJ JI RAM JYOTI</span>
        <h2 id="auth-title">{dialogHeading}</h2>
        {session ? <>
          <p className="auth-description">{t.signed}</p>
          <div className="auth-user"><UserRound size={17} /><span>{session.user.email}</span></div>
          <button className="button button-primary auth-submit" disabled={busy} onClick={logout}><LogOut size={16} />{busy ? t.working : t.logout}</button>
        </> : <>
          <p className="auth-description">{t.note}</p>
          {!isSupabaseConfigured() ? <div className="auth-setup"><ShieldCheck size={17} /><p>{t.setup}</p></div> : !anyMethodEnabled ? (
            <div className="auth-setup"><ShieldCheck size={17} /><p>{t.disabledNotice}</p></div>
          ) : <>
            {googleOAuthEnabled && (
              <button className="button auth-google" disabled={busy} onClick={startGoogleSignIn}><span className="google-g">G</span>{t.google}</button>
            )}
            {googleOAuthEnabled && emailAuthEnabled && <div className="auth-divider"><span />OR<span /></div>}
            {emailAuthEnabled && <>
              <label className="auth-field"><span>{t.email}</span><input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
              <label className="auth-field"><span>{t.password}</span><input type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>
              <button className="button button-primary auth-submit" onClick={submit} disabled={busy || !email.trim() || password.length < 8}><Mail size={15} />{busy ? t.working : mode === 'in' ? t.submitIn : t.submitUp}</button>
              <button className="auth-switch" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMessage(''); }}>{mode === 'in' ? t.switchUp : t.switchIn}</button>
            </>}
          </>}
        </>}
        {message && <p className={`auth-message ${error ? 'is-error' : ''}`}>{message}</p>}
        <p className="auth-footnote">{t.guest}</p>
      </section>
    </div>
  ) : null;

  return <>
    <button ref={triggerRef} type="button" className={`account-trigger ${session ? 'is-signed-in' : ''}`} onClick={() => { setOpen(true); setMessage(''); }}>
      <UserRound size={15} /> <span>{session ? (session.user.email?.split('@')[0] || t.account) : t.account}</span>
    </button>
    {modalContent && (typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent)}
  </>;
}
