'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Download, ShieldCheck, Smartphone, Trash2, RefreshCw, CheckCircle2 } from 'lucide-react';
import { getSupabaseBrowserClient, type RamJyotiSession } from '@/lib/supabase-browser';
import { buildPersonalExport, isSafeWallEntry, isValidSankalpTarget } from '@/lib/phase-five.js';
import { calculateSankalpProgress, SANKALP_STORAGE_KEY, WALL_STORAGE_KEY } from '@/lib/phase-four';
import { localDateKey } from '@/lib/jaap';
import type { JaapState } from '@/lib/types';

type Language = 'en' | 'hi' | 'gu';
type Props = { language: Language; session: RamJyotiSession | null; jaapState: JaapState };
type CloudSankalp = { user_id: string; started_on: string; daily_target: number; baseline_daily_count: number; created_at: string };
type WallSubmission = { id: string; entry_text: string; status: 'pending' | 'approved' | 'rejected'; created_at: string };
type ApprovedWallEntry = { id: string; entry_text: string; created_at: string };
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }> };

const labels = {
  en: { title:'Your Seva, Your Data', intro:'Keep your devotional journey in your control.', export:'Download my data', delete:'Delete my personal seva data', deleteConfirm:'This permanently deletes your Jaap history, Sankalp and Ram Naam Wall submissions from this project. Your sign-in account will remain. Continue?', deleteDone:'Your personal seva data was deleted. Your sign-in account remains active.', guest:'Sign in to sync your 40-day Sankalp and submit a Ram Naam Wall entry. Guest Jaap remains available.', sankalp:'Cloud 40-Day Sankalp', target:'Daily Jaap target', start:'Start / restart Sankalp', cancel:'End Sankalp', noPlan:'No cloud Sankalp is active.', wall:'Ram Naam Wall', wallIntro:'Signed-in submissions are reviewed before they can appear publicly.', publicWall:'Community remembrance', emptyPublicWall:'No approved entries have been shared yet.', placeholder:'Write Shri Ram Naam…', submit:'Submit for review', pending:'Pending review', approved:'Approved', rejected:'Not approved', load:'Refresh my submissions', privacy:'Privacy: only approved entries are public. Your personal Jaap history and account details are never shown on the Wall.', pwa:'Install Maharaj Ji Ram Jyoti', pwaText:'Add this seva to your device for an app-like experience.', install:'Install app', notAvailable:'Install prompt is not available in this browser. Use your browser menu and choose “Install app” or “Add to Home Screen”.', offline:'Offline support', offlineText:'The app shell can be cached. Signed-in Jaap taps made offline are queued on this device and sync when the same account reconnects. Guest Jaap remains local.', exportDone:'Your data export has been prepared.', signIn:'Sign in to use cloud features.', targetHint:'Choose 27, 54, 108 or 216 Jaap per day.', saved:'Saved to your account.', error:'Could not complete this action. Please try again.' },
  hi: { title:'आपकी सेवा, आपका डेटा', intro:'अपनी भक्ति यात्रा पर अपना नियंत्रण रखें।', export:'मेरा डेटा डाउनलोड करें', delete:'मेरा निजी सेवा डेटा मिटाएँ', deleteConfirm:'इससे इस परियोजना में आपका जाप इतिहास, संकल्प और राम नाम वॉल सबमिशन स्थायी रूप से मिट जाएगा। आपका लॉगिन खाता बना रहेगा। आगे बढ़ें?', deleteDone:'आपका निजी सेवा डेटा मिटा दिया गया है। लॉगिन खाता बना रहेगा।', guest:'40-दिन का संकल्प सिंक करने और राम नाम वॉल पर भेजने के लिए साइन इन करें। अतिथि जाप उपलब्ध रहेगा।', sankalp:'क्लाउड 40-दिन संकल्प', target:'दैनिक जाप लक्ष्य', start:'संकल्प शुरू / फिर से शुरू करें', cancel:'संकल्प समाप्त करें', noPlan:'कोई क्लाउड संकल्प सक्रिय नहीं है।', wall:'राम नाम वॉल', wallIntro:'साइन-इन के बाद भेजी गई प्रविष्टियाँ सार्वजनिक होने से पहले जाँची जाएँगी।', publicWall:'सामूहिक स्मरण', emptyPublicWall:'अभी तक कोई स्वीकृत प्रविष्टि साझा नहीं हुई है।', placeholder:'श्री राम नाम लिखें…', submit:'समीक्षा के लिए भेजें', pending:'समीक्षा में', approved:'स्वीकृत', rejected:'स्वीकृत नहीं', load:'मेरी प्रविष्टियाँ रीफ्रेश करें', privacy:'गोपनीयता: केवल स्वीकृत प्रविष्टियाँ सार्वजनिक होंगी। आपका निजी जाप इतिहास और खाता विवरण वॉल पर नहीं दिखेगा।', pwa:'महाराज जी राम ज्योति इंस्टॉल करें', pwaText:'इस सेवा को ऐप जैसे अनुभव के लिए अपने डिवाइस में जोड़ें।', install:'ऐप इंस्टॉल करें', notAvailable:'इस ब्राउज़र में इंस्टॉल विकल्प उपलब्ध नहीं है। ब्राउज़र मेनू से Install app या Add to Home Screen चुनें।', offline:'ऑफलाइन सहायता', offlineText:'ऐप शेल कैश हो सकता है। ऑफलाइन किए गए साइन-इन जाप इसी डिवाइस पर कतार में सुरक्षित रहते हैं और उसी खाते के दोबारा ऑनलाइन होने पर सिंक होते हैं। अतिथि जाप स्थानीय रहता है।', exportDone:'आपका डेटा एक्सपोर्ट तैयार है।', signIn:'क्लाउड सुविधाओं के लिए साइन इन करें।', targetHint:'प्रतिदिन 27, 54, 108 या 216 जाप चुनें।', saved:'आपके खाते में सुरक्षित किया गया।', error:'यह कार्य पूरा नहीं हो सका। कृपया फिर प्रयास करें।' },
  gu: { title:'તમારી સેવા, તમારો ડેટા', intro:'તમારી ભક્તિ યાત્રા પર તમારું નિયંત્રણ રાખો.', export:'મારો ડેટા ડાઉનલોડ કરો', delete:'મારો વ્યક્તિગત સેવા ડેટા ડિલીટ કરો', deleteConfirm:'આથી આ પ્રોજેક્ટમાં તમારો જાપ ઇતિહાસ, સંકલ્પ અને રામ નામ વોલની નોંધો કાયમી રીતે ડિલીટ થશે. તમારું Login Account ચાલુ રહેશે. આગળ વધવું છે?', deleteDone:'તમારો વ્યક્તિગત સેવા ડેટા ડિલીટ થયો છે. Login Account ચાલુ રહેશે.', guest:'40 દિવસનો સંકલ્પ Sync કરવા અને રામ નામ વોલમાં નોંધ મોકલવા Login કરો. Guest Jaap ચાલુ રહેશે.', sankalp:'Cloud 40 દિવસનો સંકલ્પ', target:'દૈનિક જાપ લક્ષ્ય', start:'સંકલ્પ શરૂ / ફરી શરૂ કરો', cancel:'સંકલ્પ પૂર્ણ કરો', noPlan:'હાલ કોઈ Cloud સંકલ્પ સક્રિય નથી.', wall:'રામ નામ વોલ', wallIntro:'Login કરેલા ભક્તોની નોંધ જાહેર થાય તે પહેલાં તેની સમીક્ષા થશે.', publicWall:'સામૂહિક સ્મરણ', emptyPublicWall:'હજુ સુધી કોઈ મંજૂર નોંધ શેર થઈ નથી.', placeholder:'શ્રી રામ નામ લખો…', submit:'સમીક્ષા માટે મોકલો', pending:'સમીક્ષા હેઠળ', approved:'મંજૂર', rejected:'મંજૂર નથી', load:'મારી નોંધો ફરીથી જુઓ', privacy:'ગોપનીયતા: માત્ર મંજૂર નોંધો જ જાહેર થશે. તમારો વ્યક્તિગત જાપ ઇતિહાસ અને એકાઉન્ટ વિગતો વોલ પર દેખાશે નહીં.', pwa:'મહારાજ જી રામ જ્યોતિ ઇન્સ્ટોલ કરો', pwaText:'આ સેવાને App જેવા અનુભવ માટે તમારા ડિવાઇસમાં ઉમેરો.', install:'App ઇન્સ્ટોલ કરો', notAvailable:'આ બ્રાઉઝરમાં Install વિકલ્પ ઉપલબ્ધ નથી. Browser Menu માંથી Install app અથવા Add to Home Screen પસંદ કરો.', offline:'Offline Support', offlineText:'App Shell Cache થઈ શકે છે. Offline વખતે કરેલા Signed-in Jaap આ Device માં Queue થાય છે અને એ જ Account Online થતાં Sync થાય છે. Guest Jaap સ્થાનિક રહે છે.', exportDone:'તમારો Data Export તૈયાર છે.', signIn:'Cloud સુવિધાઓ માટે Login કરો.', targetHint:'દરરોજ 27, 54, 108 અથવા 216 જાપ પસંદ કરો.', saved:'તમારા Account માં સેવ થયું.', error:'આ કાર્ય પૂર્ણ થઈ શક્યું નથી. ફરી પ્રયાસ કરો.' },
};

export default function PhaseFiveTools({ language, session, jaapState }: Props) {
  const t = labels[language];
  const [target, setTarget] = useState(108);
  const [plan, setPlan] = useState<CloudSankalp | null>(null);
  const [wallText, setWallText] = useState('श्री राम');
  const [submissions, setSubmissions] = useState<WallSubmission[]>([]);
  const [approvedEntries, setApprovedEntries] = useState<ApprovedWallEntry[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const today = localDateKey();
  const sankalpProgress = useMemo(() => plan ? calculateSankalpProgress({ startDate: plan.started_on, dailyTarget: plan.daily_target, baselineDailyCount: plan.baseline_daily_count }, jaapState.dailyCounts, today) : null, [plan, jaapState.dailyCounts, today]);

  useEffect(() => {
    const handler = (event: Event) => { event.preventDefault(); setInstallPrompt(event as InstallPromptEvent); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const refreshCloudData = useCallback(async () => {
    const client = getSupabaseBrowserClient();
    if (!client || !session) return;
    setBusy(true);
    try {
      const [{ data: sankalp, error: sankalpError }, { data: wall, error: wallError }, { data: approved, error: approvedError }] = await Promise.all([
        client.from('sankalp_plans').select('user_id,started_on,daily_target,baseline_daily_count,created_at').maybeSingle(),
        client.rpc('get_my_ram_wall_submissions'),
        client.rpc('get_approved_ram_wall'),
      ]);
      if (sankalpError) throw sankalpError;
      if (wallError) throw wallError;
      if (approvedError) throw approvedError;
      setApprovedEntries((approved ?? []) as ApprovedWallEntry[]);
      setPlan(sankalp as CloudSankalp | null);
      setSubmissions((wall ?? []) as WallSubmission[]);
    } catch (error) { setMessage(error instanceof Error ? error.message : t.error); }
    finally { setBusy(false); }
  }, [session?.user.id, t.error]);

  useEffect(() => {
    const client = getSupabaseBrowserClient();
    if (client) void client.rpc('get_approved_ram_wall').then(({ data }) => setApprovedEntries((data ?? []) as ApprovedWallEntry[]), () => undefined);
    if (session) void refreshCloudData(); else { setPlan(null); setSubmissions([]); }
  }, [session?.user.id, refreshCloudData]);

  async function saveSankalp() {
    if (!session || !isValidSankalpTarget(target)) return;
    const client = getSupabaseBrowserClient(); if (!client) return;
    setBusy(true); setMessage('');
    try {
      const { error } = await client.rpc('start_my_sankalp', { p_daily_target: target });
      if (error) throw error;
      await refreshCloudData(); setMessage(t.saved);
    } catch (error) { setMessage(error instanceof Error ? error.message : t.error); }
    finally { setBusy(false); }
  }

  async function endSankalp() {
    if (!session || !window.confirm(t.cancel)) return;
    const client = getSupabaseBrowserClient(); if (!client) return;
    setBusy(true); setMessage('');
    try { const { error } = await client.rpc('end_my_sankalp'); if (error) throw error; setPlan(null); setMessage(t.saved); }
    catch (error) { setMessage(error instanceof Error ? error.message : t.error); }
    finally { setBusy(false); }
  }

  async function submitWall(event: FormEvent) {
    event.preventDefault();
    if (!session || !isSafeWallEntry(wallText)) return;
    const client = getSupabaseBrowserClient(); if (!client) return;
    setBusy(true); setMessage('');
    try { const { error } = await client.rpc('submit_ram_wall_entry', { p_entry_text: wallText.trim() }); if (error) throw error; setWallText('श्री राम'); await refreshCloudData(); setMessage(t.pending); }
    catch (error) { setMessage(error instanceof Error ? error.message : t.error); }
    finally { setBusy(false); }
  }

  function exportData() {
    let localSankalp: unknown = null; let localWall: unknown = [];
    try { localSankalp = JSON.parse(localStorage.getItem(SANKALP_STORAGE_KEY) || 'null'); } catch { /* Ignore malformed local export data. */ }
    try { localWall = JSON.parse(localStorage.getItem(WALL_STORAGE_KEY) || '[]'); } catch { /* Ignore malformed local export data. */ }
    const payload = buildPersonalExport({ exportedAt: new Date().toISOString(), jaap: jaapState, sankalp: { cloud: plan, local: localSankalp }, wallSubmissions: { cloud: submissions, local: localWall } });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'maharaj-ji-ram-jyoti-my-data.json'; anchor.click(); URL.revokeObjectURL(url); setMessage(t.exportDone);
  }

  async function deletePersonalData() {
    if (!session || !window.confirm(t.deleteConfirm)) return;
    const client = getSupabaseBrowserClient(); if (!client) return;
    setBusy(true); setMessage('');
    try {
      const { error } = await client.rpc('delete_my_personal_seva_data'); if (error) throw error;
      localStorage.removeItem('maharaj-ji-ram-jyoti-jaap-v1');
      localStorage.removeItem(SANKALP_STORAGE_KEY);
      localStorage.removeItem(WALL_STORAGE_KEY);
      setPlan(null); setSubmissions([]); setMessage(t.deleteDone);
      window.dispatchEvent(new CustomEvent('mrj-personal-data-deleted'));
    } catch (error) { setMessage(error instanceof Error ? error.message : t.error); }
    finally { setBusy(false); }
  }

  async function installApp() {
    if (!installPrompt) { setMessage(t.notAvailable); return; }
    await installPrompt.prompt(); setInstallPrompt(null);
  }

  return <>
    <section className="section phase-five-section phase-tint" id="cloud-sankalp">
      <div className="section-heading"><span className="section-kicker">A PERSONAL PROMISE, SAVED SAFELY</span><h2>{t.sankalp}</h2><p>{t.intro}</p></div>
      <div className="phase-five-card">
        {!session ? <p className="phase-five-note">{t.guest}</p> : <>
          {plan ? <>
            <div className="phase-five-status"><CheckCircle2/><span>{t.saved}</span></div>
            <div className="sankalp-progress-head"><strong>{Math.max(1,sankalpProgress?.elapsedDays ?? 1)} / 40</strong><span>{sankalpProgress?.completedDays ?? 0} completed days</span></div>
            <div className="phase-progress"><span style={{width:`${sankalpProgress?.percent ?? 0}%`}}/></div>
            <div className="phase-five-stats"><div><strong>{sankalpProgress?.todayCount ?? 0}</strong><small>{language==='gu'?'આજના જાપ':language==='hi'?'आज का जाप':'Today\'s Jaap'}</small></div><div><strong>{plan.daily_target}</strong><small>{t.target}</small></div><div><strong>{sankalpProgress?.percent ?? 0}%</strong><small>{language==='gu'?'પ્રગતિ':language==='hi'?'प्रगति':'Progress'}</small></div></div>
            <button className="text-action" disabled={busy} onClick={() => void endSankalp()}><Trash2 size={14}/>{t.cancel}</button>
          </> : <p className="phase-five-note">{t.noPlan}</p>}
          <label className="phase-five-field"><span>{t.target}</span><select value={target} onChange={e=>setTarget(Number(e.target.value))}><option value={27}>27</option><option value={54}>54</option><option value={108}>108</option><option value={216}>216</option></select></label>
          <p className="phase-five-hint">{t.targetHint}</p>
          <button className="button button-primary" disabled={busy} onClick={() => void saveSankalp()}>{t.start}</button>
        </>}
      </div>
    </section>

    <section className="section phase-five-section" id="community-wall">
      <div className="section-heading"><span className="section-kicker">SHARE A WORD OF REMEMBRANCE</span><h2>{t.wall}</h2><p>{t.wallIntro}</p></div>
      <div className="phase-five-card">
        {!session ? <><p className="phase-five-note">{t.guest}</p><h3 className="phase-five-subheading">{t.publicWall}</h3><div className="approved-wall-grid">{approvedEntries.map(entry=><article key={entry.id}><span>🪔</span><strong>{entry.entry_text}</strong></article>)}{approvedEntries.length===0&&<p className="phase-five-note">{t.emptyPublicWall}</p>}</div></> : <>
          <form className="phase-five-form" onSubmit={submitWall}><input value={wallText} onChange={e=>setWallText(e.target.value)} maxLength={80} placeholder={t.placeholder}/><button className="button button-primary" disabled={busy || !isSafeWallEntry(wallText)}>{t.submit}</button></form>
          <p className="phase-five-hint">{t.privacy}</p>
          <button className="text-action" disabled={busy} onClick={() => void refreshCloudData()}><RefreshCw size={14}/>{t.load}</button>
          <h3 className="phase-five-subheading">{t.publicWall}</h3>
          <div className="approved-wall-grid">{approvedEntries.map(entry=><article key={entry.id}><span>🪔</span><strong>{entry.entry_text}</strong></article>)}{approvedEntries.length===0&&<p className="phase-five-note">{t.emptyPublicWall}</p>}</div>
          <div className="phase-five-submissions">{submissions.map(item=><article key={item.id}><span>{item.entry_text}</span><small className={`submission-status status-${item.status}`}>{item.status==='pending'?t.pending:item.status==='approved'?t.approved:t.rejected}</small></article>)}{submissions.length===0&&<p className="phase-five-note">{t.wallIntro}</p>}</div>
        </>}
      </div>
    </section>

    <section className="section phase-five-section phase-tint" id="privacy-controls">
      <div className="section-heading"><span className="section-kicker">YOUR PRIVACY MATTERS</span><h2>{t.title}</h2><p>{t.intro}</p></div>
      <div className="phase-five-card privacy-tools">
        <div className="phase-five-tool"><ShieldCheck/><div><strong>{t.title}</strong><p>{t.intro}</p></div><button className="button button-secondary" onClick={exportData}><Download size={15}/>{t.export}</button></div>
        {session && <div className="phase-five-tool danger-tool"><Trash2/><div><strong>{t.delete}</strong><p>{language==='gu'?'આથી વ્યક્તિગત જાપ, સંકલ્પ અને વોલ નોંધો ડિલીટ થશે; Login Account નહીં.':language==='hi'?'इससे निजी जाप, संकल्प और वॉल प्रविष्टियाँ मिटेंगी; लॉगिन खाता नहीं।':'This removes personal Jaap, Sankalp and Wall data, but does not delete your sign-in account.'}</p></div><button className="button button-danger" disabled={busy} onClick={() => void deletePersonalData()}>{t.delete}</button></div>}
        {message && <p className="phase-five-message" role="status">{message}</p>}
      </div>
    </section>

    <section className="section phase-five-section" id="pwa-install">
      <div className="section-heading"><span className="section-kicker">TAKE THIS SEVA WITH YOU</span><h2>{t.pwa}</h2><p>{t.pwaText}</p></div>
      <div className="phase-five-card install-card"><Smartphone/><div><strong>{t.pwa}</strong><p>{t.offlineText}</p></div><button className="button button-primary" onClick={() => void installApp()}>{t.install}</button></div>
    </section>
  </>;
}
