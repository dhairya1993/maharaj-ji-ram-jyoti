'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { KeyRound, LogOut, Mail, ShieldCheck, UserRound, X } from 'lucide-react';
import {
  beginGoogleSignIn, isGoogleOAuthEnabled, isSoftLaunchMode, isSupabaseConfigured, requestPasswordReset, signInWithEmail, signOut, signUpWithEmail, updateAccountPassword,
  type RamJyotiSession,
} from '@/lib/supabase-browser';
import { validateRecoveryPassword } from '@/lib/auth-recovery.js';
import { toSafeUserError } from '@/lib/error-safety.js';

type RecoveryState = 'none' | 'ready' | 'invalid';

type Props = {
  session: RamJyotiSession | null;
  onAuthenticated: (session: RamJyotiSession) => Promise<void> | void;
  onSignedOut: () => void;
  language: 'en' | 'hi' | 'gu';
  recoveryState?: RecoveryState;
  recoveryError?: string;
  onClearRecovery?: () => void;
};

const labels = {
  en: {
    account: 'Account', signIn: 'Sign in', create: 'Create account', email: 'Email address', password: 'Password',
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
  },
  hi: {
    account: 'खाता', signIn: 'लॉग इन', create: 'खाता बनाएँ', email: 'ईमेल पता', password: 'पासवर्ड',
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
  },
  gu: {
    account: 'એકાઉન્ટ', signIn: 'લૉગિન', create: 'એકાઉન્ટ બનાવો', email: 'ઈમેલ સરનામું', password: 'પાસવર્ડ',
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
  },
};

export default function AccountControl({
  session,
  onAuthenticated,
  onSignedOut,
  language,
  recoveryState = 'none',
  recoveryError = '',
  onClearRecovery,
}: Props) {
  const t = labels[language];
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'in' | 'up' | 'forgot'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);

  const softLaunch = isSoftLaunchMode();
  const googleOAuthEnabled = isGoogleOAuthEnabled();
  const isRecoveryReady = !softLaunch && recoveryState === 'ready' && Boolean(session);
  const isRecoveryInvalid = !softLaunch && recoveryState === 'invalid';
  const isOpen = open || isRecoveryReady || isRecoveryInvalid;
  const activeMode = isRecoveryInvalid ? 'forgot' : mode;
  const emailHandle = session?.user.email?.split('@')[0] || t.account;
  const triggerAriaLabel = session ? `${t.account}: ${emailHandle}` : t.account;
  const visibleMessage = message || (isRecoveryInvalid ? (recoveryError || t.recoveryInvalid) : '');
  const isErrorBanner = error || (isRecoveryInvalid && !message);

  function closeModal() {
    setOpen(false);
    setNewPassword('');
    setConfirmPassword('');
    if (recoveryState !== 'none') onClearRecovery?.();
  }

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setNewPassword('');
        setConfirmPassword('');
        if (recoveryState !== 'none') onClearRecovery?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, recoveryState, onClearRecovery]);

  async function submit() {
    setBusy(true); setMessage(''); setError(false);
    try {
      if (activeMode === 'forgot') {
        await requestPasswordReset(email.trim());
        setMessage(t.forgotSent);
        if (recoveryState !== 'none') onClearRecovery?.();
      } else if (activeMode === 'in') {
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
    } catch (e) {
      setError(true);
      setMessage(toSafeUserError(e, t.error));
    } finally { setBusy(false); }
  }

  async function submitRecoveryPassword() {
    const check = validateRecoveryPassword(newPassword, confirmPassword);
    if (!check.valid) {
      setError(true);
      setMessage(check.reason === 'mismatch' ? t.recoveryMismatch : t.recoveryTooShort);
      return;
    }
    setBusy(true); setMessage(''); setError(false);
    try {
      await updateAccountPassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      onClearRecovery?.();
      setOpen(true);
      setMessage(t.recoveryDone);
    } catch (e) {
      setError(true);
      setMessage(toSafeUserError(e, t.recoveryInvalid));
    } finally { setBusy(false); }
  }

  async function logout() {
    setBusy(true); setMessage(''); setError(false);
    try {
      await signOut();
      onSignedOut();
      closeModal();
    }
    catch (e) { setError(true); setMessage(toSafeUserError(e, t.error)); }
    finally { setBusy(false); }
  }

  return <>
    <button
      type="button"
      className={`account-trigger ${session ? 'is-signed-in' : ''}`}
      aria-label={triggerAriaLabel}
      onClick={() => { setOpen(true); setMessage(''); setError(false); }}
    >
      <UserRound size={15} aria-hidden="true" /> <span>{emailHandle}</span>
    </button>
    {isOpen && typeof document !== 'undefined' && createPortal(<div className="auth-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}>
      <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button type="button" className="auth-close" onClick={closeModal} aria-label={t.close}><X size={18} /></button>
        <div className="auth-symbol">{isRecoveryReady || activeMode === 'forgot' ? <KeyRound size={24} /> : <ShieldCheck size={25} />}</div>
        <span className="section-kicker">MAHARAJ JI RAM JYOTI</span>
        <h2 id="auth-title">
          {isRecoveryReady ? t.recoveryTitle : session ? t.account : activeMode === 'forgot' ? t.forgotTitle : activeMode === 'in' ? t.signIn : t.create}
        </h2>
        {isRecoveryReady && session ? <>
          <p className="auth-description">{t.recoveryDesc}</p>
          <div className="auth-user"><UserRound size={17} /><span>{session.user.email}</span></div>
          <label className="auth-field" htmlFor="auth-new-password">
            <span>{t.newPassword}</span>
            <input id="auth-new-password" name="new-password" type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 8 characters" />
          </label>
          <label className="auth-field" htmlFor="auth-confirm-password">
            <span>{t.confirmPassword}</span>
            <input id="auth-confirm-password" name="confirm-password" type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="At least 8 characters" />
          </label>
          <button
            type="button"
            className="button button-primary auth-submit"
            onClick={submitRecoveryPassword}
            disabled={busy || newPassword.length < 8 || confirmPassword.length < 8}
          >
            <KeyRound size={15} />{busy ? t.working : t.recoverySubmit}
          </button>
        </> : session ? <>
          <p className="auth-description">{t.signed}</p>
          <div className="auth-user"><UserRound size={17} /><span>{session.user.email}</span></div>
          <button type="button" className="button button-primary auth-submit" disabled={busy} onClick={logout}><LogOut size={16} />{busy ? t.working : t.logout}</button>
        </> : <>
          <p className="auth-description">{activeMode === 'forgot' ? t.forgotDesc : t.note}</p>
          {!isSupabaseConfigured() ? <div className="auth-setup"><ShieldCheck size={17} /><p>{softLaunch ? t.softLaunchSetup : t.setup}</p></div> : <>
            {googleOAuthEnabled && activeMode !== 'forgot' && <>
              <button type="button" className="button auth-google" onClick={async () => { try { setBusy(true); await beginGoogleSignIn(); } catch (e) { setBusy(false); setError(true); setMessage(toSafeUserError(e, t.error)); } }}><span className="google-g">G</span>{t.google}</button>
              <div className="auth-divider"><span />OR<span /></div>
            </>}
            <label className="auth-field" htmlFor="auth-email">
              <span>{t.email}</span>
              <input id="auth-email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </label>
            {activeMode !== 'forgot' && (
              <label className="auth-field" htmlFor="auth-password">
                <span>{t.password}</span>
                <input id="auth-password" name="password" type="password" autoComplete={activeMode === 'in' ? 'current-password' : 'new-password'} minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
              </label>
            )}
            <button
              type="button"
              className="button button-primary auth-submit"
              onClick={submit}
              disabled={busy || !email.trim() || (activeMode !== 'forgot' && password.length < 8)}
            >
              <Mail size={15} />{busy ? t.working : activeMode === 'forgot' ? t.forgotSubmit : activeMode === 'in' ? t.submitIn : t.submitUp}
            </button>
            {activeMode === 'in' && (
              <button type="button" className="auth-switch" onClick={() => { setMode('forgot'); setMessage(''); setError(false); }}>{t.forgotLink}</button>
            )}
            <button
              type="button"
              className="auth-switch"
              onClick={() => {
                if (recoveryState !== 'none') onClearRecovery?.();
                setMode(activeMode === 'in' ? 'up' : 'in');
                setMessage('');
                setError(false);
              }}
            >
              {activeMode === 'forgot' ? t.backToSignIn : activeMode === 'in' ? t.switchUp : t.switchIn}
            </button>
          </>}
        </>}
        {visibleMessage && <p className={`auth-message ${isErrorBanner ? 'is-error' : ''}`} role="status">{visibleMessage}</p>}
        <p className="auth-footnote">{session ? t.signedFooter : t.guest}</p>
      </section>
    </div>, document.body)}
  </>;
}
