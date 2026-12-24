'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Download, Lock, RefreshCw, ShieldCheck, Smartphone, Trash2, Upload, CheckCircle2 } from 'lucide-react';
import { getSupabaseBrowserClient, isSoftLaunchMode, type RamJyotiSession } from '@/lib/supabase-browser';
import { buildPersonalExport, isSafeWallEntry, isValidSankalpTarget } from '@/lib/phase-five.js';
import { calculateSankalpProgress, SANKALP_STORAGE_KEY, WALL_STORAGE_KEY } from '@/lib/phase-four';
import { encryptPersonalBackup, executePersonalBackupRestore, MIN_PASSPHRASE_LENGTH } from '@/lib/personal-backup.js';
import { localDateKey } from '@/lib/jaap';
import { toSafeUserError } from '@/lib/error-safety.js';
import type { JaapState } from '@/lib/types';

type Language = 'en' | 'hi' | 'gu';
type Props = { language: Language; session: RamJyotiSession | null; jaapState: JaapState };
type CloudSankalp = { user_id: string; started_on: string; daily_target: number; baseline_daily_count: number; created_at: string };
type WallSubmission = { id: string; entry_text: string; status: 'pending' | 'approved' | 'rejected'; created_at: string };
type ApprovedWallEntry = { id: string; entry_text: string; created_at: string };
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }> };

const labels = {
  en: { title:'Your Seva, Your Data', intro:'Keep your devotional journey in your control.', export:'Download my data', exportEncrypted:'Download encrypted backup', restore:'Restore local backup', passphraseLabel:'Backup passphrase (min 12 chars, optional for legacy JSON restore)', passphrasePlaceholder:'At least 12 characters', passphraseShort:'Enter a passphrase of at least 12 characters to encrypt or decrypt.', restoreDone:'Local devotional backup verified and restored on this device.', restoreCloudNotice:'Signed in: local guest backup restored on device without altering cloud records.', restoreError:'Could not verify or restore that backup file.', restoreOverwriteConfirm:'This device already has saved local Jaap or Sankalp data. Replace current device data with this backup?', restoreCancelled:'Backup restore cancelled. Your current device data remains unchanged.', delete:'Delete my personal seva data', deleteConfirm:'This permanently deletes your cloud Jaap stats/history, cloud 40-day Sankalp plan, Ram Naam Wall submissions, and local Jaap/Sankalp/Wall cache on this device. Your sign-in email/account and profile entry are retained (full account removal is not self-service here). Continue?', deleteDone:'Your cloud and local Jaap, Sankalp, and Ram Naam Wall data were deleted. Your sign-in account and profile remain active.', guest:'Sign in to sync your 40-day Sankalp and submit a Ram Naam Wall entry. Guest Jaap remains available.', softLaunchSankalp:'Cloud 40-day Sankalp sync is paused during this devotional soft launch. Your local 40-day Sankalp above works on this device.', softLaunchWall:'Public Ram Naam Wall submissions and shared community wall reads are paused during this devotional soft launch. Your private local Ram Naam Wall above stays saved on this device.', sankalp:'Cloud 40-Day Sankalp', target:'Daily Jaap target', start:'Start / restart Sankalp', cancel:'End Sankalp', noPlan:'No cloud Sankalp is active.', wall:'Ram Naam Wall', wallIntro:'Signed-in submissions are reviewed before they can appear publicly.', publicWall:'Community remembrance', emptyPublicWall:'No approved entries have been shared yet.', placeholder:'Write Shri Ram Naam…', submit:'Submit for review', pending:'Pending review', approved:'Approved', rejected:'Not approved', load:'Refresh my submissions', privacy:'Privacy: only approved entries are public. Your personal Jaap history and account details are never shown on the Wall.', pwa:'Install Maharaj Ji Ram Jyoti', pwaText:'Add this seva to your device for an app-like experience.', install:'Install app', notAvailable:'Install prompt is not available in this browser. Use your browser menu and choose “Install app” or “Add to Home Screen”.', offline:'Offline support', offlineText:'The app shell can be cached. Signed-in Jaap taps made offline are queued on this device and sync when the same account reconnects. Guest Jaap remains local.', exportDone:'Your data export has been prepared.', signIn:'Sign in to use cloud features.', targetHint:'Choose 27, 54, 108 or 216 Jaap per day.', saved:'Saved to your account.', error:'Could not complete this action. Please try again.' },
  hi: { title:'आपकी सेवा, आपका डेटा', intro:'अपनी भक्ति यात्रा पर अपना नियंत्रण रखें।', export:'मेरा डेटा डाउनलोड करें', exportEncrypted:'एन्क्रिप्टेड बैकअप डाउनलोड करें', restore:'स्थानीय बैकअप पुनर्स्थापित करें', passphraseLabel:'बैकअप पासफ़्रेज़ (कम से कम 12 अक्षर; पुराने JSON के लिए वैकल्पिक)', passphrasePlaceholder:'कम से कम 12 अक्षर', passphraseShort:'एन्क्रिप्ट या डिक्रिप्ट करने के लिए कम से कम 12 अक्षरों का पासफ़्रेज़ दर्ज करें।', restoreDone:'स्थानीय भक्ति बैकअप सत्यापित होकर इस डिवाइस पर पुनर्स्थापित हो गया।', restoreCloudNotice:'साइन-इन सक्रिय: स्थानीय बैकअप केवल इस डिवाइस पर पुनर्स्थापित हुआ; क्लाउड डेटा सुरक्षित व अपरिवर्तित है।', restoreError:'बैकअप फ़ाइल सत्यापित या पुनर्स्थापित नहीं हो सकी।', restoreOverwriteConfirm:'इस डिवाइस पर पहले से जाप या संकल्प डेटा सहेजा हुआ है। क्या इसे बैकअप डेटा से बदलें?', restoreCancelled:'बैकअप पुनर्स्थापना रद्द कर दी गई। आपका वर्तमान डेटा सुरक्षित है।', delete:'मेरा निजी सेवा डेटा मिटाएँ', deleteConfirm:'इससे आपका क्लाउड जाप इतिहास/आँकड़े, क्लाउड 40-दिन संकल्प योजना, राम नाम वॉल सबमिशन और इस डिवाइस का स्थानीय जाप/संकल्प/वॉल कैश स्थायी रूप से मिट जाएगा। आपका लॉगिन खाता व बुनियादी प्रोफ़ाइल सुरक्षित रहेंगे (खाता हटाने की स्व-सेवा यहाँ उपलब्ध नहीं है)। आगे बढ़ें?', deleteDone:'आपका क्लाउड और स्थानीय जाप, संकल्प और राम नाम वॉल डेटा मिटा दिया गया है। आपका लॉगिन खाता बना रहेगा।', guest:'40-दिन का संकल्प सिंक करने और राम नाम वॉल पर भेजने के लिए साइन इन करें। अतिथि जाप उपलब्ध रहेगा।', softLaunchSankalp:'क्लाउड 40-दिन संकल्प सिंक इस भक्तिमय सॉफ्ट लॉन्च में बंद है। ऊपर दिया गया स्थानीय 40-दिन संकल्प इसी डिवाइस पर उपलब्ध है।', softLaunchWall:'सार्वजनिक राम नाम वॉल सबमिशन और साझा प्रविष्टियाँ इस भक्तिमय सॉफ्ट लॉन्च में बंद हैं। आपकी निजी राम नाम दीवार इसी डिवाइस पर सुरक्षित रहती है।', sankalp:'क्लाउड 40-दिन संकल्प', target:'दैनिक जाप लक्ष्य', start:'संकल्प शुरू / फिर से शुरू करें', cancel:'संकल्प समाप्त करें', noPlan:'कोई क्लाउड संकल्प सक्रिय नहीं है।', wall:'राम नाम वॉल', wallIntro:'साइन-इन के बाद भेजी गई प्रविष्टियाँ सार्वजनिक होने से पहले जाँची जाएँगी।', publicWall:'सामूहिक स्मरण', emptyPublicWall:'अभी तक कोई स्वीकृत प्रविष्टि साझा नहीं हुई है।', placeholder:'श्री राम नाम लिखें…', submit:'समीक्षा के लिए भेजें', pending:'समीक्षा में', approved:'स्वीकृत', rejected:'स्वीकृत नहीं', load:'मेरी प्रविष्टियाँ रीफ्रेश करें', privacy:'गोपनीयता: केवल स्वीकृत प्रविष्टियाँ सार्वजनिक होंगी। आपका निजी जाप इतिहास और खाता विवरण वॉल पर नहीं दिखेगा।', pwa:'महाराज जी राम ज्योति इंस्टॉल करें', pwaText:'इस सेवा को ऐप जैसे अनुभव के लिए अपने डिवाइस में जोड़ें।', install:'ऐप इंस्टॉल करें', notAvailable:'इस ब्राउज़र में इंस्टॉल विकल्प उपलब्ध नहीं है। ब्राउज़र मेनू से Install app या Add to Home Screen चुनें।', offline:'ऑफलाइन सहायता', offlineText:'ऐप शेल कैश हो सकता है। ऑफलाइन किए गए साइन-इन जाप इसी डिवाइस पर कतार में सुरक्षित रहते हैं और उसी खाते के दोबारा ऑनलाइन होने पर सिंक होते हैं। अतिथि जाप स्थानीय रहता है।', exportDone:'आपका डेटा एक्सपोर्ट तैयार है।', signIn:'क्लाउड सुविधाओं के लिए साइन इन करें।', targetHint:'प्रतिदिन 27, 54, 108 या 216 जाप चुनें।', saved:'आपके खाते में सुरक्षित किया गया।', error:'यह कार्य पूरा नहीं हो सका। कृपया फिर प्रयास करें।' },
  gu: { title:'તમારી સેવા, તમારો ડેટા', intro:'તમારી ભક્તિ યાત્રા પર તમારું નિયંત્રણ રાખો.', export:'મારો ડેટા ડાઉનલોડ કરો', exportEncrypted:'એન્ક્રિપ્ટેડ બેકઅપ ડાઉનલોડ કરો', restore:'સ્થાનિક બેકઅપ પુનઃસ્થાપિત કરો', passphraseLabel:'બેકઅપ પાસફ્રેઝ (ઓછામાં ઓછા 12 અક્ષરો; જૂની JSON ફાઇલ માટે વૈકલ્પિક)', passphrasePlaceholder:'ઓછામાં ઓછા 12 અક્ષરો', passphraseShort:'એન્ક્રિપ્ટ કે ડિક્રિપ્ટ કરવા માટે ઓછામાં ઓછા 12 અક્ષરોનો પાસફ્રેઝ લખો.', restoreDone:'સ્થાનિક ભક્તિ બેકઅપ ચકાસીને આ ડિવાઇસ પર પુનઃસ્થાપિત થયું.', restoreCloudNotice:'લૉગિન ચાલુ છે: સ્થાનિક બેકઅપ ફક્ત આ ડિવાઇસ પર પુનઃસ્થાપિત થયું; ક્લાઉડ ડેટા યથાવત છે.', restoreError:'આ બેકઅપ ફાઇલ ચકાસી કે પુનઃસ્થાપિત થઈ શકી નથી.', restoreOverwriteConfirm:'આ ડિવાઇસ પર પહેલેથી જાપ અથવા સંકલ્પ ડેટા સેવ છે. શું તેને બેકઅપ ડેટાથી બદલવો છે?', restoreCancelled:'બેકઅપ પુનઃસ્થાપન રદ થયું. તમારો હાલનો ડેટા યથાવત છે.', delete:'મારો વ્યક્તિગત સેવા ડેટા ડિલીટ કરો', deleteConfirm:'આથી તમારો ક્લાઉડ જાપ ઇતિહાસ/આંકડા, ક્લાઉડ 40 દિવસનો સંકલ્પ પ્લાન, રામ નામ વોલ નોંધો અને આ ડિવાઇસનો સ્થાનિક જાપ/સંકલ્પ/વોલ કેશ કાયમી રીતે ડિલીટ થશે. તમારું લૉગિન એકાઉન્ટ અને મૂળભૂત પ્રોફાઇલ યથાવત રહેશે (સંપૂર્ણ એકાઉન્ટ ડિલીટ કરવાની સુવિધા અહીં નથી). આગળ વધવું છે?', deleteDone:'તમારો ક્લાઉડ અને સ્થાનિક જાપ, સંકલ્પ તથા રામ નામ વોલ ડેટા ડિલીટ થયો છે. તમારું લૉગિન એકાઉન્ટ ચાલુ રહેશે.', guest:'40 દિવસનો સંકલ્પ Sync કરવા અને રામ નામ વોલમાં નોંધ મોકલવા Login કરો. Guest Jaap ચાલુ રહેશે.', softLaunchSankalp:'આ ભક્તિમય સૉફ્ટ લૉન્ચ દરમિયાન ક્લાઉડ 40 દિવસનો સંકલ્પ સિંક બંધ છે. ઉપરનો સ્થાનિક 40 દિવસનો સંકલ્પ આ ડિવાઇસમાં ચાલુ છે.', softLaunchWall:'આ ભક્તિમય સૉફ્ટ લૉન્ચમાં જાહેર રામ નામ વોલ સબમિશન અને વહેંચાયેલી નોંધો બંધ છે. તમારી ખાનગી રામ નામ દિવાલ આ ડિવાઇસમાં સુરક્ષિત ચાલે છે.', sankalp:'Cloud 40 દિવસનો સંકલ્પ', target:'દૈનિક જાપ લક્ષ્ય', start:'સંકલ્પ શરૂ / ફરી શરૂ કરો', cancel:'સંકલ્પ પૂર્ણ કરો', noPlan:'હાલ કોઈ Cloud સંકલ્પ સક્રિય નથી.', wall:'રામ નામ વોલ', wallIntro:'Login કરેલા ભક્તોની નોંધ જાહેર થાય તે પહેલાં તેની સમીક્ષા થશે.', publicWall:'સામૂહિક સ્મરણ', emptyPublicWall:'હજુ સુધી કોઈ મંજૂર નોંધ શેર થઈ નથી.', placeholder:'શ્રી રામ નામ લખો…', submit:'સમીક્ષા માટે મોકલો', pending:'સમીક્ષા હેઠળ', approved:'મંજૂર', rejected:'મંજૂર નથી', load:'મારી નોંધો ફરીથી જુઓ', privacy:'ગોપનીયતા: માત્ર મંજૂર નોંધો જ જાહેર થશે. તમારો વ્યક્તિગત જાપ ઇતિહાસ અને એકાઉન્ટ વિગતો વોલ પર દેખાશે નહીં.', pwa:'મહારાજ જી રામ જ્યોતિ ઇન્સ્ટોલ કરો', pwaText:'આ સેવાને App જેવા અનુભવ માટે તમારા ડિવાઇસમાં ઉમેરો.', install:'App ઇન્સ્ટોલ કરો', notAvailable:'આ બ્રાઉઝરમાં Install વિકલ્પ ઉપલબ્ધ નથી. Browser Menu માંથી Install app અથવા Add to Home Screen પસંદ કરો.', offline:'Offline Support', offlineText:'App Shell Cache થઈ શકે છે. Offline વખતે કરેલા Signed-in Jaap આ Device માં Queue થાય છે અને એ જ Account Online થતાં Sync થાય છે. Guest Jaap સ્થાનિક રહે છે.', exportDone:'તમારો Data Export તૈયાર છે.', signIn:'Cloud સુવિધાઓ માટે Login કરો.', targetHint:'દરરોજ 27, 54, 108 અથવા 216 જાપ પસંદ કરો.', saved:'તમારા Account માં સેવ થયું.', error:'આ કાર્ય પૂર્ણ થઈ શક્યું નથી. ફરી પ્રયાસ કરો.' },
};

export default function PhaseFiveTools({ language, session, jaapState }: Props) {
  const t = labels[language];
  const softLaunch = isSoftLaunchMode();
  const [target, setTarget] = useState(108);
  const [plan, setPlan] = useState<CloudSankalp | null>(null);
  const [wallText, setWallText] = useState('श्री राम');
  const [submissions, setSubmissions] = useState<WallSubmission[]>([]);
  const [approvedEntries, setApprovedEntries] = useState<ApprovedWallEntry[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [today, setToday] = useState('');
  const [backupPassphrase, setBackupPassphrase] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sessionUserId = session?.user.id ?? null;
  const sankalpProgress = useMemo(() => (plan && today ? calculateSankalpProgress({ startDate: plan.started_on, dailyTarget: plan.daily_target, baselineDailyCount: plan.baseline_daily_count }, jaapState.dailyCounts, today) : null), [plan, jaapState.dailyCounts, today]);

  useEffect(() => {
    setToday(localDateKey());
    const handler = (event: Event) => { event.preventDefault(); setInstallPrompt(event as InstallPromptEvent); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const refreshCloudData = useCallback(async () => {
    const client = getSupabaseBrowserClient();
    if (!client || !sessionUserId) return;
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
    } catch (error) { setMessage(toSafeUserError(error, t.error)); }
    finally { setBusy(false); }
  }, [sessionUserId, t.error]);

  useEffect(() => {
    if (softLaunch) return;
    const client = getSupabaseBrowserClient();
    if (client) void client.rpc('get_approved_ram_wall').then(({ data }) => setApprovedEntries((data ?? []) as ApprovedWallEntry[]), () => undefined);
    if (sessionUserId) void refreshCloudData(); else { setPlan(null); setSubmissions([]); }
  }, [sessionUserId, refreshCloudData, softLaunch]);

  async function saveSankalp() {
    if (!session || !isValidSankalpTarget(target)) return;
    const client = getSupabaseBrowserClient(); if (!client) return;
    setBusy(true); setMessage('');
    try {
      const { error } = await client.rpc('start_my_sankalp', { p_daily_target: target });
      if (error) throw error;
      await refreshCloudData(); setMessage(t.saved);
    } catch (error) { setMessage(toSafeUserError(error, t.error)); }
    finally { setBusy(false); }
  }

  async function endSankalp() {
    if (!session || !window.confirm(t.cancel)) return;
    const client = getSupabaseBrowserClient(); if (!client) return;
    setBusy(true); setMessage('');
    try { const { error } = await client.rpc('end_my_sankalp'); if (error) throw error; setPlan(null); setMessage(t.saved); }
    catch (error) { setMessage(toSafeUserError(error, t.error)); }
    finally { setBusy(false); }
  }

  async function submitWall(event: FormEvent) {
    event.preventDefault();
    if (!session || !isSafeWallEntry(wallText)) return;
    const client = getSupabaseBrowserClient(); if (!client) return;
    setBusy(true); setMessage('');
    try { const { error } = await client.rpc('submit_ram_wall_entry', { p_entry_text: wallText.trim() }); if (error) throw error; setWallText('श्री राम'); await refreshCloudData(); setMessage(t.pending); }
    catch (error) { setMessage(toSafeUserError(error, t.error)); }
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

  async function exportEncryptedData() {
    if (backupPassphrase.length < MIN_PASSPHRASE_LENGTH) {
      setMessage(t.passphraseShort);
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      let localSankalp: unknown = null; let localWall: unknown = [];
      try { localSankalp = JSON.parse(localStorage.getItem(SANKALP_STORAGE_KEY) || 'null'); } catch { /* Ignore malformed local export data. */ }
      try { localWall = JSON.parse(localStorage.getItem(WALL_STORAGE_KEY) || '[]'); } catch { /* Ignore malformed local export data. */ }
      const payload = buildPersonalExport({ exportedAt: new Date().toISOString(), jaap: jaapState, sankalp: { cloud: plan, local: localSankalp }, wallSubmissions: { cloud: submissions, local: localWall } });
      const encryptedJson = await encryptPersonalBackup(payload, backupPassphrase);
      const blob = new Blob([encryptedJson], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'maharaj-ji-ram-jyoti-encrypted-backup.json';
      anchor.click();
      URL.revokeObjectURL(url);
      setMessage(t.exportDone);
    } catch (error) {
      setMessage(toSafeUserError(error, t.error));
    } finally {
      setBackupPassphrase('');
      setBusy(false);
    }
  }

  async function restoreBackupFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setMessage('');
    try {
      const text = await file.text();
      const result = await executePersonalBackupRestore({
        rawText: text,
        passphrase: backupPassphrase,
        storage: localStorage,
        confirmOverwrite: () => window.confirm(t.restoreOverwriteConfirm),
        currentJaapTotal: jaapState.totalJaap,
        sankalpKey: SANKALP_STORAGE_KEY,
        wallKey: WALL_STORAGE_KEY,
      });
      if (result.status === 'cancelled' || !result.restored) {
        setMessage(t.restoreCancelled);
        return;
      }
      window.dispatchEvent(new CustomEvent('mrj-personal-data-restored', { detail: result.restored }));
      setMessage(sessionUserId ? t.restoreCloudNotice : t.restoreDone);
    } catch (error) {
      setMessage(toSafeUserError(error, t.restoreError));
    } finally {
      setBackupPassphrase('');
      setBusy(false);
    }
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
    } catch (error) { setMessage(toSafeUserError(error, t.error)); }
    finally { setBusy(false); }
  }

  async function installApp() {
    if (!installPrompt) { setMessage(t.notAvailable); return; }
    try {
      await installPrompt.prompt();
      setInstallPrompt(null);
    } catch {
      setMessage(t.notAvailable);
    }
  }

  return <>
    <section className="section phase-five-section phase-tint" id="cloud-sankalp">
      <div className="section-heading"><span className="section-kicker">A PERSONAL PROMISE, SAVED SAFELY</span><h2>{t.sankalp}</h2><p>{t.intro}</p></div>
      <div className="phase-five-card">
        {!session ? <p className="phase-five-note">{softLaunch ? t.softLaunchSankalp : t.guest}</p> : <>
          {plan ? <>
            <div className="phase-five-status"><CheckCircle2/><span>{t.saved}</span></div>
            <div className="sankalp-progress-head"><strong>{Math.max(1,sankalpProgress?.elapsedDays ?? 1)} / 40</strong><span>{sankalpProgress?.completedDays ?? 0} completed days</span></div>
            <div className="phase-progress"><span style={{width:`${sankalpProgress?.percent ?? 0}%`}}/></div>
            <div className="phase-five-stats"><div><strong>{sankalpProgress?.todayCount ?? 0}</strong><small>{language==='gu'?'આજના જાપ':language==='hi'?'आज का जाप':'Today\'s Jaap'}</small></div><div><strong>{plan.daily_target}</strong><small>{t.target}</small></div><div><strong>{sankalpProgress?.percent ?? 0}%</strong><small>{language==='gu'?'પ્રગતિ':language==='hi'?'प्रगति':'Progress'}</small></div></div>
            <button className="text-action" disabled={busy} onClick={() => void endSankalp()}><Trash2 size={14}/>{t.cancel}</button>
          </> : <p className="phase-five-note">{t.noPlan}</p>}
          <label className="phase-five-field" htmlFor="cloud-sankalp-target"><span>{t.target}</span><select id="cloud-sankalp-target" name="cloudSankalpTarget" value={target} onChange={e=>setTarget(Number(e.target.value))}><option value={27}>27</option><option value={54}>54</option><option value={108}>108</option><option value={216}>216</option></select></label>
          <p className="phase-five-hint">{t.targetHint}</p>
          <button className="button button-primary" disabled={busy} onClick={() => void saveSankalp()}>{t.start}</button>
        </>}
      </div>
    </section>

    <section className="section phase-five-section" id="community-wall">
      <div className="section-heading"><span className="section-kicker">SHARE A WORD OF REMEMBRANCE</span><h2>{t.wall}</h2><p>{t.wallIntro}</p></div>
      <div className="phase-five-card">
        {!session ? (softLaunch ? <p className="phase-five-note">{t.softLaunchWall}</p> : <><p className="phase-five-note">{t.guest}</p><h3 className="phase-five-subheading">{t.publicWall}</h3><div className="approved-wall-grid">{approvedEntries.map(entry=><article key={entry.id}><span>🪔</span><strong>{entry.entry_text}</strong></article>)}{approvedEntries.length===0&&<p className="phase-five-note">{t.emptyPublicWall}</p>}</div></>) : <>
          <form className="phase-five-form" onSubmit={submitWall}><input id="cloud-wall-entry" name="cloudWallEntry" aria-label={t.wall} value={wallText} onChange={e=>setWallText(e.target.value)} maxLength={80} placeholder={t.placeholder}/><button className="button button-primary" disabled={busy || !isSafeWallEntry(wallText)}>{t.submit}</button></form>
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
        <div className="phase-five-tool backup-tool">
          <Lock/>
          <div>
            <strong>{t.exportEncrypted}</strong>
            <p>{t.passphraseLabel}</p>
            <div className="backup-controls">
              <label className="backup-passphrase" htmlFor="backup-passphrase-input">
                <input id="backup-passphrase-input" name="backupPassphrase" type="password" autoComplete="off" value={backupPassphrase} onChange={(e) => setBackupPassphrase(e.target.value)} placeholder={t.passphrasePlaceholder} aria-label={t.passphraseLabel} />
              </label>
              <button type="button" className="button button-secondary" disabled={busy || backupPassphrase.length < MIN_PASSPHRASE_LENGTH} onClick={() => void exportEncryptedData()}><Lock size={15}/>{t.exportEncrypted}</button>
              <input ref={fileInputRef} type="file" accept=".json,application/json" hidden onChange={(e) => void restoreBackupFile(e)} aria-label={t.restore} />
              <button type="button" className="button button-secondary" disabled={busy} onClick={() => fileInputRef.current?.click()}><Upload size={15}/>{t.restore}</button>
            </div>
          </div>
        </div>
        {session && <div className="phase-five-tool danger-tool"><Trash2/><div><strong>{t.delete}</strong><p>{language==='gu'?'ક્લાઉડ જાપ, 40-દિવસનો સંકલ્પ અને વોલ નોંધો (તેમજ આ ડિવાઇસની જાપ/સંકલ્પ/વોલ કૅશ) ડિલીટ થશે; તમારું લૉગિન એકાઉન્ટ અને પ્રોફાઇલ રહેશે.':language==='hi'?'क्लाउड जाप, 40-दिन संकल्प और वॉल प्रविष्टियाँ (तथा इस डिवाइस का जाप/संकल्प/वॉल कैश) मिटेंगी; आपका लॉगिन खाता और प्रोफ़ाइल बनी रहेंगी।':'Removes cloud Jaap totals/history, 40-day Sankalp plan, Wall submissions, and device Jaap/Sankalp/Wall cache; retains your login account and profile.'}</p></div><button className="button button-danger" disabled={busy} onClick={() => void deletePersonalData()}>{t.delete}</button></div>}
        {message && <p className="phase-five-message" role="status">{message}</p>}
      </div>
    </section>

    <section className="section phase-five-section" id="pwa-install">
      <div className="section-heading"><span className="section-kicker">TAKE THIS SEVA WITH YOU</span><h2>{t.pwa}</h2><p>{t.pwaText}</p></div>
      <div className="phase-five-card install-card"><Smartphone/><div><strong>{t.pwa}</strong><p>{t.offlineText}</p></div><button className="button button-primary" onClick={() => void installApp()}>{t.install}</button></div>
    </section>
  </>;
}
