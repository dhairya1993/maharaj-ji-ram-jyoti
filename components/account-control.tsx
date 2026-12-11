'use client';

import { useState } from 'react';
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
};

const labels = {
  en: { account: 'Account', signIn: 'Sign in', create: 'Create account', email: 'Email address', password: 'Password', google: 'Continue with Google', submitIn: 'Sign in', submitUp: 'Create account', switchIn: 'Already have an account? Sign in', switchUp: 'New here? Create an account', close: 'Close', logout: 'Sign out', guest: 'You are using guest mode.', note: 'Your account is optional. Guest Jaap remains available.', setup: 'Account services are not configured yet. Guest Jaap is ready to use.', confirm: 'Check your email for the confirmation link, then return here to sign in.', error: 'Please check your details and try again.', working: 'Please wait…', signed: 'Your Jaap history is linked to this account.' },
  hi: { account: 'खाता', signIn: 'लॉग इन', create: 'खाता बनाएँ', email: 'ईमेल पता', password: 'पासवर्ड', google: 'Google से जारी रखें', submitIn: 'लॉग इन', submitUp: 'खाता बनाएँ', switchIn: 'पहले से खाता है? लॉग इन करें', switchUp: 'नए हैं? खाता बनाएँ', close: 'बंद करें', logout: 'लॉग आउट', guest: 'आप अतिथि मोड में हैं।', note: 'खाता वैकल्पिक है। अतिथि जाप हमेशा उपलब्ध है।', setup: 'खाता सेवा अभी सेट नहीं है। अतिथि जाप उपलब्ध है।', confirm: 'पुष्टि लिंक के लिए अपना ईमेल देखें, फिर यहाँ लॉग इन करें।', error: 'कृपया जानकारी जाँचकर फिर प्रयास करें।', working: 'कृपया प्रतीक्षा करें…', signed: 'आपका जाप इतिहास इस खाते से जुड़ा है।' },
  gu: { account: 'એકાઉન્ટ', signIn: 'લૉગિન', create: 'એકાઉન્ટ બનાવો', email: 'ઈમેલ સરનામું', password: 'પાસવર્ડ', google: 'Google દ્વારા આગળ વધો', submitIn: 'લૉગિન કરો', submitUp: 'એકાઉન્ટ બનાવો', switchIn: 'પહેલેથી એકાઉન્ટ છે? લૉગિન કરો', switchUp: 'નવા છો? એકાઉન્ટ બનાવો', close: 'બંધ કરો', logout: 'લૉગઆઉટ', guest: 'તમે ગેસ્ટ મોડમાં છો.', note: 'એકાઉન્ટ વૈકલ્પિક છે. ગેસ્ટ જાપ હંમેશાં ઉપલબ્ધ છે.', setup: 'એકાઉન્ટ સેવા હજી સેટ નથી. ગેસ્ટ જાપ ચાલુ છે.', confirm: 'કન્ફર્મેશન લિંક માટે ઈમેલ તપાસો, પછી અહીં લૉગિન કરો.', error: 'માહિતી તપાસીને ફરી પ્રયાસ કરો.', working: 'કૃપા કરીને રાહ જુઓ…', signed: 'તમારો જાપ ઇતિહાસ આ એકાઉન્ટ સાથે જોડાયેલો છે.' },
};

export default function AccountControl({ session, onAuthenticated, onSignedOut, language }: Props) {
  const t = labels[language];
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);

  async function submit() {
    setBusy(true); setMessage(''); setError(false);
    try {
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

  return <>
    <button className={`account-trigger ${session ? 'is-signed-in' : ''}`} onClick={() => { setOpen(true); setMessage(''); }}>
      <UserRound size={15} /> <span>{session ? (session.user.email?.split('@')[0] || t.account) : t.account}</span>
    </button>
    {open && <div className="auth-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
      <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="auth-close" onClick={() => setOpen(false)} aria-label={t.close}><X size={18} /></button>
        <div className="auth-symbol"><ShieldCheck size={25} /></div>
        <span className="section-kicker">MAHARAJ JI RAM JYOTI</span>
        <h2 id="auth-title">{session ? t.account : mode === 'in' ? t.signIn : t.create}</h2>
        {session ? <>
          <p className="auth-description">{t.signed}</p>
          <div className="auth-user"><UserRound size={17} /><span>{session.user.email}</span></div>
          <button className="button button-primary auth-submit" disabled={busy} onClick={logout}><LogOut size={16} />{busy ? t.working : t.logout}</button>
        </> : <>
          <p className="auth-description">{t.note}</p>
          {!isSupabaseConfigured() ? <div className="auth-setup"><ShieldCheck size={17} /><p>{t.setup}</p></div> : <>
            <button className="button auth-google" onClick={async () => { try { setBusy(true); await beginGoogleSignIn(); } catch (e) { setBusy(false); setError(true); setMessage(e instanceof Error ? e.message : t.error); } }}><span className="google-g">G</span>{t.google}</button>
            <div className="auth-divider"><span />OR<span /></div>
            <label className="auth-field"><span>{t.email}</span><input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
            <label className="auth-field"><span>{t.password}</span><input type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>
            <button className="button button-primary auth-submit" onClick={submit} disabled={busy || !email.trim() || password.length < 8}><Mail size={15} />{busy ? t.working : mode === 'in' ? t.submitIn : t.submitUp}</button>
            <button className="auth-switch" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMessage(''); }}>{mode === 'in' ? t.switchUp : t.switchIn}</button>
          </>}
        </>}
        {message && <p className={`auth-message ${error ? 'is-error' : ''}`}>{message}</p>}
        <p className="auth-footnote">{t.guest}</p>
      </section>
    </div>}
  </>;
}
