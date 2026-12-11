'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { getSupabaseBrowserClient, type RamJyotiSession } from '@/lib/supabase-browser';

type PendingEntry = { id: string; entry_text: string; created_at: string };
type Props = { session: RamJyotiSession | null; language: 'en' | 'hi' | 'gu' };

const copy = {
  en: { title: 'Seva moderation', intro: 'Restricted review desk for authorized project moderators.', load: 'Check pending entries', approve: 'Approve', reject: 'Reject', empty: 'No pending entries.', denied: 'Admin permission is required. Ask the project owner to assign the admin app role.', error: 'Could not load moderation queue.' },
  hi: { title: 'सेवा समीक्षा', intro: 'केवल अधिकृत प्रोजेक्ट मॉडरेटर के लिए समीक्षा पैनल।', load: 'लंबित प्रविष्टियाँ देखें', approve: 'स्वीकृत करें', reject: 'अस्वीकृत करें', empty: 'कोई लंबित प्रविष्टि नहीं है।', denied: 'Admin अनुमति आवश्यक है। प्रोजेक्ट owner से admin app role देने को कहें।', error: 'समीक्षा सूची लोड नहीं हो सकी।' },
  gu: { title: 'સેવા સમીક્ષા', intro: 'માત્ર અધિકૃત Project Moderator માટેનું Review Panel.', load: 'બાકી નોંધો જુઓ', approve: 'મંજૂર કરો', reject: 'નામંજૂર કરો', empty: 'હાલ કોઈ બાકી નોંધ નથી.', denied: 'Admin Permission જરૂરી છે. Project Owner ને Admin App Role આપવા કહો.', error: 'સમીક્ષા યાદી લોડ થઈ શકી નથી.' },
};

export default function PhaseSixAdmin({ session, language }: Props) {
  const t = copy[language];
  const [entries, setEntries] = useState<PendingEntry[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const client = getSupabaseBrowserClient();

  const refresh = useCallback(async () => {
    if (!client || !session) return;
    setBusy(true); setMessage('');
    const { data, error } = await client.rpc('get_pending_ram_wall_entries');
    if (error) { setMessage(error.code === '42501' ? t.denied : error.message || t.error); setEntries([]); }
    else setEntries((data ?? []) as PendingEntry[]);
    setBusy(false);
  }, [client, session?.user.id, t.denied, t.error]);

  useEffect(() => { setEntries([]); setMessage(''); }, [session?.user.id]);

  async function decide(id: string, decision: 'approved' | 'rejected') {
    if (!client) return;
    setBusy(true); setMessage('');
    const { error } = await client.rpc('moderate_ram_wall_entry', { p_entry_id: id, p_decision: decision });
    if (error) setMessage(error.code === '42501' ? t.denied : error.message);
    else setEntries((current) => current.filter((entry) => entry.id !== id));
    setBusy(false);
  }

  return <section className="section phase-six-section" id="moderation">
    <div className="section-heading"><span className="section-kicker">TRUST & COMMUNITY SAFETY</span><h2>{t.title}</h2><p>{t.intro}</p></div>
    <div className="phase-six-admin-card">
      <div className="phase-six-admin-head"><ShieldCheck/><div><strong>{t.title}</strong><p>{session ? session.user.email : 'Sign in to check moderator access.'}</p></div><button className="button button-secondary" disabled={!session || busy} onClick={() => void refresh()}><RefreshCw size={14}/>{t.load}</button></div>
      {message && <p className="phase-six-message" role="status">{message}</p>}
      <div className="phase-six-pending">{entries.length === 0 && !message ? <p>{t.empty}</p> : entries.map((entry) => <article key={entry.id}><div><strong>{entry.entry_text}</strong><small>{new Date(entry.created_at).toLocaleString()}</small></div><div className="phase-six-actions"><button disabled={busy} aria-label={t.approve} onClick={() => void decide(entry.id, 'approved')}><Check size={16}/>{t.approve}</button><button disabled={busy} aria-label={t.reject} onClick={() => void decide(entry.id, 'rejected')}><X size={16}/>{t.reject}</button></div></article>)}</div>
      <p className="phase-six-security-note">Moderation permissions are verified inside PostgreSQL using the signed JWT app_metadata role. Client-side visibility is not treated as authorization.</p>
    </div>
  </section>;
}
