'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays, ChevronDown, Flame, Flower2, Globe2,
  Heart, History, Languages, Leaf, Menu,
  RotateCcw, ShieldCheck, Sun, Volume2, VolumeX, X,
} from 'lucide-react';
import BrandLogo from '@/components/brand-logo';
import MaharajDarshan from '@/components/maharaj-darshan';
import HanumanBhakti from '@/components/hanuman-bhakti';
import { addOneJaap, EMPTY_JAAP_STATE, JAAP_PER_MALA, localDateKey, sanitizeJaapState } from '@/lib/jaap';
import AccountControl from '@/components/account-control';
import { consumeOAuthCallbackAsync, getValidSession, importGuestSnapshot, isSoftLaunchMode, loadCloudJaapStats, recordCloudJaap, resetCloudCurrentMala, subscribeToAuthEvents, type RamJyotiSession } from '@/lib/supabase-browser';
import { parseAuthCallbackState } from '@/lib/auth-recovery.js';
import { isNetworkFailureError, toSafeUserError } from '@/lib/error-safety.js';
import type { JaapState } from '@/lib/types';
import PhaseFourSeva from '@/components/phase-four-seva';
import PhaseFiveTools from '@/components/phase-five-tools';
import PhaseSixAdmin from '@/components/phase-six-admin';
import PhaseSevenLibrary from '@/components/phase-seven-library';
import PhaseEightJournal from '@/components/phase-eight-journal';
import PhaseNineAudio from '@/components/phase-nine-audio';
import { enqueueOfflineJaap, OFFLINE_JAAP_QUEUE_KEY, removeQueuedJaap, sanitizeOfflineQueue } from '@/lib/offline-jaap.js';
import { createGuestSnapshotFingerprint, getGuestImportDecisionKey, GUEST_IMPORT_DECISION_KEY_PREFIX, resolveGuestImportAction, sanitizeGuestImportDecision, type GuestImportTrigger } from '@/lib/guest-import.js';
import { fetchGlobalJaapTotals, type GlobalJaapTotals } from '@/lib/supabase-public';

const STORAGE_KEY = 'maharaj-ji-ram-jyoti-jaap-v1';
const MIGRATION_KEY = 'mrj-guest-migration-id-v1';
const CLOUD_OFFLINE_SNAPSHOT_KEY = 'mrj-cloud-offline-snapshot-v1';

function safeWriteStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

type Language = 'en' | 'hi' | 'gu';
const copy = {
  en: {
    navJaap: 'Ram Naam Jaap', navAbout: 'About Seva', navTeachings: 'Maharaj Ji',
    eyebrow: 'A humble digital seva', heroTitle: 'Let every heart remember Shri Ram.', heroText: 'Take a quiet moment from the rush of life. Remember the name of Shri Ram, one gentle chant at a time.', start: 'Begin Ram Naam Jaap', explore: 'Explore this seva', mantra: 'Shri Ram Jai Ram Jai Jai Ram',
    today: "Today's Jaap", total: 'Total Jaap', mala: 'Completed Mala', jyoti: 'Digital Jyoti',
    jaapTitle: 'Your Ram Naam Jaap', jaapText: 'Chant with attention and love. Tap once for each naam you complete.', count: 'Current Mala', tap: 'I chanted one naam', reset: 'Reset current mala', resetConfirm: 'Reset only the current mala progress? Your total Jaap history will remain.',
    completeTitle: 'A Jyoti has been illuminated', completeText: 'One mala completed. May this moment bring peace and remembrance.', continue: 'Begin the next mala', close: 'Close',
    guest: 'Guest mode · Your progress is saved on this device', history: 'Your daily practice', historyText: 'Your personal Jaap record stays on this device in guest mode.',
    aboutTitle: 'A digital offering of remembrance', aboutText: 'Maharaj Ji Ram Jyoti is an independent, non-commercial seva project inspired by Neem Karoli Baba Maharaj Ji. Its simple intention is to encourage remembrance of Shri Ram and a life of love, kindness and service.',
    valuesTitle: 'A little remembrance, every day', value1: 'Remember Shri Ram', value1t: 'Make a quiet space for naam smaran in your day.', value2: 'Love and serve', value2t: 'Let remembrance become kindness towards others.', value3: 'No barriers to devotion', value3t: 'Start chanting without creating an account or paying anything.',
    library: 'Bhakti library', libraryText: 'A searchable collection of devotional mantras, meanings and personal bookmarks.', planned: 'Coming in a future phase', footer: 'An independent devotional seva. Not an official website of any ashram or trust.', privacy: 'Your Jaap data is stored locally in this first version. It is not uploaded to a server.', language: 'Language', sound: 'Soft sound', soundOn: 'Sound on', soundOff: 'Sound off', made: 'Built with reverence and care', globalTitle: 'Global Ram Naam', globalText: 'A shared count of Jaap voluntarily recorded by signed-in devotees. Guest Jaap remains private on each device.', globalTotal: 'Community Jaap', globalToday: 'Today', globalPeople: 'Contributing accounts', globalNotConnected: 'The shared counter is not connected yet. It will become active after the Supabase project is configured.', globalSoftLaunch: 'Community Ram Naam totals are paused during this devotional soft launch and will open after verification. Your guest Jaap remains active privately on this device.', globalUnavailable: 'The shared counter is temporarily unavailable. Please try again later.', globalPrivacy: 'Only aggregate totals are public. Personal Jaap history is never displayed.',
  },
  hi: {
    navJaap: 'राम नाम जाप', navAbout: 'सेवा के बारे में', navTeachings: 'महाराज जी',
    eyebrow: 'एक विनम्र डिजिटल सेवा', heroTitle: 'हर हृदय में श्री राम का स्मरण हो।', heroText: 'जीवन की भागदौड़ से कुछ पल निकालिए। प्रेम और ध्यान से श्री राम का नाम लीजिए।', start: 'राम नाम जाप शुरू करें', explore: 'इस सेवा के बारे में', mantra: 'श्री राम जय राम जय जय राम',
    today: 'आज का जाप', total: 'कुल जाप', mala: 'पूर्ण माला', jyoti: 'डिजिटल ज्योति',
    jaapTitle: 'आपका राम नाम जाप', jaapText: 'प्रेम और ध्यान से नाम जपें। हर नाम के बाद एक बार बटन दबाएँ।', count: 'वर्तमान माला', tap: 'एक नाम जप लिया', reset: 'वर्तमान माला रीसेट करें', resetConfirm: 'क्या केवल वर्तमान माला की गिनती रीसेट करनी है? कुल जाप इतिहास सुरक्षित रहेगा।',
    completeTitle: 'एक ज्योति प्रज्वलित हुई', completeText: 'एक माला पूर्ण हुई। यह क्षण शांति और स्मरण लेकर आए।', continue: 'अगली माला शुरू करें', close: 'बंद करें',
    guest: 'अतिथि मोड · आपकी प्रगति इसी डिवाइस पर सुरक्षित है', history: 'आपका दैनिक अभ्यास', historyText: 'अतिथि मोड में आपका जाप रिकॉर्ड इसी डिवाइस पर रहेगा।',
    aboutTitle: 'स्मरण की एक डिजिटल भेंट', aboutText: 'महाराज जी राम ज्योति, नीम करोली बाबा महाराज जी से प्रेरित एक स्वतंत्र और गैर-व्यावसायिक सेवा परियोजना है। इसका सरल उद्देश्य श्री राम के स्मरण तथा प्रेम, करुणा और सेवा को प्रोत्साहित करना है।',
    valuesTitle: 'हर दिन थोड़ा सा स्मरण', value1: 'श्री राम का स्मरण', value1t: 'अपने दिन में नाम-स्मरण के लिए शांत समय निकालें।', value2: 'प्रेम और सेवा', value2t: 'स्मरण को दूसरों के प्रति करुणा में बदलें।', value3: 'भक्ति सबके लिए', value3t: 'बिना खाता बनाए या भुगतान किए जाप शुरू करें।',
    library: 'भक्ति पुस्तकालय', libraryText: 'मंत्र, अर्थ और आपके निजी बुकमार्क के साथ खोजने योग्य भक्ति संग्रह।', planned: 'आने वाले चरण में', footer: 'एक स्वतंत्र भक्ति सेवा। किसी आश्रम या ट्रस्ट की आधिकारिक वेबसाइट नहीं।', privacy: 'इस प्रथम संस्करण में आपका जाप डेटा इसी डिवाइस पर सुरक्षित है। यह सर्वर पर अपलोड नहीं होता।', language: 'भाषा', sound: 'मधुर ध्वनि', soundOn: 'ध्वनि चालू', soundOff: 'ध्वनि बंद', made: 'श्रद्धा और सावधानी से निर्मित', globalTitle: 'वैश्विक राम नाम', globalText: 'यह उन भक्तों के जाप का सामूहिक आँकड़ा है जिन्होंने स्वेच्छा से अपने खाते से जाप दर्ज किया है। अतिथि जाप इसी डिवाइस पर निजी रहता है।', globalTotal: 'कुल सामुदायिक जाप', globalToday: 'आज', globalPeople: 'योगदान देने वाले खाते', globalNotConnected: 'साझा काउंटर अभी जुड़ा नहीं है। Supabase सेटअप के बाद यह सक्रिय होगा।', globalSoftLaunch: 'सामूहिक राम नाम संख्या इस भक्तिमय सॉफ्ट लॉन्च में अस्थायी रूप से बंद है और परीक्षण के बाद खुलेगी। आपका अतिथि जाप इसी डिवाइस पर सुरक्षित चलता है।', globalUnavailable: 'साझा काउंटर अभी उपलब्ध नहीं है। कृपया बाद में प्रयास करें।', globalPrivacy: 'केवल कुल आँकड़े सार्वजनिक हैं। किसी की निजी जाप-इतिहास नहीं दिखाई जाती।',
  },
  gu: {
    navJaap: 'રામ નામ જાપ', navAbout: 'સેવા વિશે', navTeachings: 'મહારાજજી',
    eyebrow: 'એક નાનકડી ડિજિટલ સેવા', heroTitle: 'દરેક હૃદયમાં શ્રી રામનું સ્મરણ રહે.', heroText: 'જીવનની દોડધામમાંથી થોડી ક્ષણો કાઢો. પ્રેમ અને એકાગ્રતાથી શ્રી રામનું નામ લો.', start: 'રામ નામ જાપ શરૂ કરો', explore: 'આ સેવા વિશે જાણો', mantra: 'શ્રી રામ જય રામ જય જય રામ',
    today: 'આજના જાપ', total: 'કુલ જાપ', mala: 'પૂર્ણ માળા', jyoti: 'ડિજિટલ જ્યોતિ',
    jaapTitle: 'તમારો રામ નામ જાપ', jaapText: 'પ્રેમ અને એકાગ્રતાથી નામ લો. દરેક જાપ પછી એક વાર બટન દબાવો.', count: 'ચાલુ માળા', tap: 'એક નામ જાપ કર્યું', reset: 'ચાલુ માળા રીસેટ કરો', resetConfirm: 'શું ફક્ત ચાલુ માળાની ગણતરી રીસેટ કરવી છે? કુલ જાપનો ઇતિહાસ સુરક્ષિત રહેશે.',
    completeTitle: 'એક જ્યોતિ પ્રગટ થઈ', completeText: 'એક માળા પૂર્ણ થઈ. આ ક્ષણ શાંતિ અને સ્મરણ લાવે.', continue: 'આગળની માળા શરૂ કરો', close: 'બંધ કરો',
    guest: 'ગેસ્ટ મોડ · તમારી પ્રગતિ આ ડિવાઇસમાં સેવ થાય છે', history: 'તમારો દૈનિક અભ્યાસ', historyText: 'ગેસ્ટ મોડમાં તમારા જાપનો રેકોર્ડ આ ડિવાઇસમાં રહેશે.',
    aboutTitle: 'સ્મરણની એક ડિજિટલ ભેટ', aboutText: 'મહારાજ જી રામ જ્યોતિ એ નીમ કરોલી બાબા મહારાજજીથી પ્રેરિત સ્વતંત્ર અને બિન-વ્યાવસાયિક સેવા પ્રોજેક્ટ છે. તેનો સરળ હેતુ શ્રી રામના સ્મરણ તથા પ્રેમ, કરુણા અને સેવાની ભાવનાને પ્રોત્સાહિત કરવાનો છે.',
    valuesTitle: 'દરરોજ થોડું સ્મરણ', value1: 'શ્રી રામનું સ્મરણ', value1t: 'તમારા દિવસમાં નામસ્મરણ માટે શાંત સમય કાઢો.', value2: 'પ્રેમ અને સેવા', value2t: 'સ્મરણને બીજાઓ પ્રત્યેની કરુણામાં ફેરવો.', value3: 'ભક્તિ સૌ માટે', value3t: 'એકાઉન્ટ બનાવ્યા કે પૈસા ચૂકવ્યા વિના જાપ શરૂ કરો.',
    library: 'ભક્તિ ગ્રંથાલય', libraryText: 'મંત્ર, અર્થ અને તમારા વ્યક્તિગત બુકમાર્ક સાથે શોધી શકાય તેવું ભક્તિ ગ્રંથાલય.', planned: 'આગામી તબક્કામાં', footer: 'એક સ્વતંત્ર ભક્તિ સેવા. કોઈ આશ્રમ કે ટ્રસ્ટની સત્તાવાર વેબસાઇટ નથી.', privacy: 'આ પ્રથમ આવૃત્તિમાં તમારો જાપ ડેટા આ જ ડિવાઇસમાં સુરક્ષિત છે. તે સર્વર પર અપલોડ થતો નથી.', language: 'ભાષા', sound: 'મધુર ધ્વનિ', soundOn: 'ધ્વનિ ચાલુ', soundOff: 'ધ્વનિ બંધ', made: 'શ્રદ્ધા અને કાળજીથી બનાવેલી', globalTitle: 'વૈશ્વિક રામ નામ', globalText: 'આ એવા ભક્તોના જાપની સંયુક્ત ગણતરી છે જેમણે પોતાના એકાઉન્ટ દ્વારા સ્વેચ્છાએ જાપ નોંધાવ્યો છે. ગેસ્ટ જાપ દરેક ડિવાઇસમાં ખાનગી રહે છે.', globalTotal: 'કુલ સામૂહિક જાપ', globalToday: 'આજે', globalPeople: 'યોગદાન આપતા એકાઉન્ટ', globalNotConnected: 'સામૂહિક કાઉન્ટર હજી જોડાયેલું નથી. Supabase સેટઅપ થયા પછી તે સક્રિય થશે.', globalSoftLaunch: 'આ ભક્તિમય સૉફ્ટ લૉન્ચ દરમિયાન સામૂહિક રામ નામ ગણતરી અસ્થાયી રૂપે બંધ છે અને ચકાસણી પછી ખુલશે. તમારો ગેસ્ટ જાપ આ ડિવાઇસમાં સુરક્ષિત ચાલે છે.', globalUnavailable: 'સામૂહિક કાઉન્ટર અત્યારે ઉપલબ્ધ નથી. કૃપા કરીને પછી પ્રયાસ કરો.', globalPrivacy: 'માત્ર કુલ આંકડા જાહેર છે. કોઈનો વ્યક્તિગત જાપ ઇતિહાસ બતાવવામાં આવતો નથી.',
  },
} satisfies Record<Language, Record<string, string>>;

function formatNumber(n: number, lang: Language) {
  return new Intl.NumberFormat(lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN').format(n);
}

export default function RamJyotiApp() {
  const [language, setLanguage] = useState<Language>('hi');
  const [state, setState] = useState<JaapState>(EMPTY_JAAP_STATE);
  const [ready, setReady] = useState(false);
  const [showComplete, setShowComplete] = useState(false);
  const [sound, setSound] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [globalTotals, setGlobalTotals] = useState<GlobalJaapTotals | null>(null);
  const [globalStatus, setGlobalStatus] = useState<'loading' | 'not-configured' | 'ready' | 'error'>('loading');
  const [session, setSession] = useState<RamJyotiSession | null>(null);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [accountMessage, setAccountMessage] = useState('');
  const [pendingOfflineJaap, setPendingOfflineJaap] = useState(0);
  const [isOnline, setIsOnline] = useState(true);
  const [mountedTodayKey, setMountedTodayKey] = useState('');
  const [mountedYear, setMountedYear] = useState<number | null>(null);
  const [pendingGuestImport, setPendingGuestImport] = useState<JaapState | null>(null);
  const [recoveryState, setRecoveryState] = useState<'none' | 'ready' | 'invalid'>('none');
  const [recoveryError, setRecoveryError] = useState('');
  const t = copy[language];
  const softLaunch = isSoftLaunchMode();
  const todayCount = mountedTodayKey ? (state.dailyCounts[mountedTodayKey] ?? 0) : 0;
  const progress = (state.currentMalaCount / JAAP_PER_MALA) * 100;

  useEffect(() => {
    let active = true;
    const unsubscribeAuth = subscribeToAuthEvents((event, nextSession) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY' && nextSession) {
        setRecoveryState('ready');
        setRecoveryError('');
        setSession(nextSession);
        if (window.location.search || window.location.hash) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        void activateAccount(nextSession, undefined, 'session_restore');
      }
    });

    async function initialize() {
      try {
        setMountedTodayKey(localDateKey());
        setMountedYear(new Date().getFullYear());
        setIsOnline(navigator.onLine);
        const callbackInfo = parseAuthCallbackState(window.location.search, window.location.hash);
        const queued = localStorage.getItem(OFFLINE_JAAP_QUEUE_KEY);
        let safeQueued = [];
        try { safeQueued = sanitizeOfflineQueue(queued ? JSON.parse(queued) : []); } catch { localStorage.removeItem(OFFLINE_JAAP_QUEUE_KEY); }
        setPendingOfflineJaap(safeQueued.length);
        const saved = localStorage.getItem(STORAGE_KEY);
        let guestState = EMPTY_JAAP_STATE;
        if (saved) {
          try { guestState = sanitizeJaapState(JSON.parse(saved)); }
          catch { guestState = EMPTY_JAAP_STATE; }
        }
        if (active) setState(guestState);
        const savedLanguage = localStorage.getItem('mrj-language');
        if (savedLanguage === 'en' || savedLanguage === 'hi' || savedLanguage === 'gu') setLanguage(savedLanguage);
        const savedSound = localStorage.getItem('mrj-sound');
        if (savedSound === 'true') setSound(true);

        if (!isSoftLaunchMode()) {
          if (callbackInfo.hasError && active) {
            setRecoveryState('invalid');
            setRecoveryError(callbackInfo.errorDescription || '');
            window.history.replaceState({}, document.title, window.location.pathname);
          }

          let callbackFailed = false;
          const callbackSession = await consumeOAuthCallbackAsync().catch(() => {
            callbackFailed = true;
            return null;
          });
          const currentSession = callbackSession || await getValidSession().catch(() => null);

          if (active && callbackInfo.hasAuthParams && !callbackInfo.hasError) {
            window.history.replaceState({}, document.title, window.location.pathname);
          }

          if (active && !callbackInfo.hasError && (callbackInfo.isRecoveryHint || (callbackFailed && (callbackInfo.hasCode || callbackInfo.hasAccessToken || callbackInfo.hasTokenHash)))) {
            if (currentSession) {
              setRecoveryState('ready');
              setRecoveryError('');
            } else {
              setRecoveryState('invalid');
              setRecoveryError('');
            }
          }

          if (active && currentSession) {
            try {
              const cached = localStorage.getItem(CLOUD_OFFLINE_SNAPSHOT_KEY);
              const parsed = cached ? JSON.parse(cached) : null;
              if (parsed?.userId === currentSession.user.id && parsed?.state) setState(sanitizeJaapState(parsed.state));
            } catch { /* Ignore an invalid local offline snapshot. */ }
            setSession(currentSession);
            await activateAccount(currentSession, guestState, 'session_restore');
          }
        }
      } catch (error) {
        if (active) setAccountMessage(toSafeUserError(error, 'Account initialization failed.'));
      } finally {
        if (active) { setReady(true); }
      }
    }
    void initialize();
    return () => { active = false; unsubscribeAuth(); };
  // Initial session is intentionally resolved once on mount.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try { if (ready && !session) localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* Ignore quota errors. */ }
  }, [state, ready, session]);

  useEffect(() => { if (ready) safeWriteStorage('mrj-language', language); document.documentElement.lang = language; }, [language, ready]);
  useEffect(() => { if (ready) safeWriteStorage('mrj-sound', String(sound)); }, [sound, ready]);

  const syncOfflineJaapQueue = useCallback(async (activeSession: RamJyotiSession | null) => {
    if (!activeSession || !navigator.onLine) return;
    let queue = sanitizeOfflineQueue((() => { try { const raw = localStorage.getItem(OFFLINE_JAAP_QUEUE_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; } })());
    const mine = queue.filter((item) => item.userId === activeSession.user.id);
    let syncedCount = 0;
    for (const item of mine) {
      try {
        await recordCloudJaap(activeSession, item.requestId);
        queue = removeQueuedJaap(queue, item.requestId);
        syncedCount += 1;
        safeWriteStorage(OFFLINE_JAAP_QUEUE_KEY, JSON.stringify(queue));
        setPendingOfflineJaap(queue.length);
      } catch {
        // Keep the first failed item and the remaining queue for an idempotent retry.
        break;
      }
    }
    if (syncedCount > 0 && !queue.some((item) => item.userId === activeSession.user.id)) {
      try {
        const cloud = await loadCloudJaapStats(activeSession);
        setState({ totalJaap: cloud.total_jaap, totalMala: cloud.total_mala, totalJyoti: cloud.total_jyoti, currentMalaCount: cloud.current_mala_count, dailyCounts: cloud.dailyCounts, lastUpdated: new Date().toISOString() });
        if (!queue.some((item) => item.userId === activeSession.user.id)) localStorage.removeItem(CLOUD_OFFLINE_SNAPSHOT_KEY);
      } catch { /* The queue is already durable; the next sync will refresh totals. */ }
    }
  }, []);

  useEffect(() => {
    const online = () => { setIsOnline(true); if (session) void syncOfflineJaapQueue(session); };
    const offline = () => setIsOnline(false);
    window.addEventListener('online', online);
    window.addEventListener('offline', offline);
    return () => { window.removeEventListener('online', online); window.removeEventListener('offline', offline); };
  }, [session, syncOfflineJaapQueue]);

  useEffect(() => {
    const clearPersonalState = () => {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(OFFLINE_JAAP_QUEUE_KEY);
      localStorage.removeItem(CLOUD_OFFLINE_SNAPSHOT_KEY);
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(GUEST_IMPORT_DECISION_KEY_PREFIX)) localStorage.removeItem(key);
      }
      setPendingGuestImport(null);
      setPendingOfflineJaap(0);
      setState(EMPTY_JAAP_STATE);
    };
    window.addEventListener('mrj-personal-data-deleted', clearPersonalState);
    const restorePersonalState = (event: Event) => {
      if (session) return;
      const custom = event as CustomEvent<{ jaap?: JaapState }>;
      if (custom.detail?.jaap) {
        setState(sanitizeJaapState(custom.detail.jaap));
      }
    };
    window.addEventListener('mrj-personal-data-restored', restorePersonalState);
    return () => {
      window.removeEventListener('mrj-personal-data-deleted', clearPersonalState);
      window.removeEventListener('mrj-personal-data-restored', restorePersonalState);
    };
  }, [session]);

  useEffect(() => {
    let active = true;
    fetchGlobalJaapTotals()
      .then((result) => {
        if (!active) return;
        if (result.configured) { setGlobalTotals(result.totals); setGlobalStatus('ready'); }
        else setGlobalStatus('not-configured');
      })
      .catch(() => { if (active) setGlobalStatus('error'); });
    return () => { active = false; };
  }, []);

  async function executeGuestImport(activeSession: RamJyotiSession, snapshot: JaapState, existingDecision: ReturnType<typeof sanitizeGuestImportDecision>) {
    const fingerprint = createGuestSnapshotFingerprint(snapshot);
    const migrationId = (existingDecision?.fingerprint === fingerprint && existingDecision.migrationId)
      ? existingDecision.migrationId
      : crypto.randomUUID();
    // Persist the migrationId alongside the snapshot fingerprint before the RPC
    // so retries after any interruption reuse the same idempotent key.
    localStorage.setItem(getGuestImportDecisionKey(activeSession.user.id), JSON.stringify({
      status: existingDecision?.status ?? 'dismissed',
      fingerprint,
      migrationId,
      updatedAt: new Date().toISOString(),
    }));
    await importGuestSnapshot(activeSession, migrationId, snapshot);
    localStorage.setItem(getGuestImportDecisionKey(activeSession.user.id), JSON.stringify({
      status: 'imported',
      fingerprint,
      migrationId,
      updatedAt: new Date().toISOString(),
    }));
    localStorage.setItem(`${MIGRATION_KEY}:${activeSession.user.id}`, 'done');
    localStorage.removeItem(STORAGE_KEY);
    setPendingGuestImport(null);
  }

  function readSavedGuestImportDecision(userId: string) {
    try {
      const raw = localStorage.getItem(getGuestImportDecisionKey(userId));
      return raw ? sanitizeGuestImportDecision(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  }

  async function activateAccount(nextSession: RamJyotiSession, guestSnapshot?: JaapState, trigger: GuestImportTrigger = 'interactive_sign_in') {
    setSession(nextSession);
    setCloudBusy(true);
    setAccountMessage('');
    try {
      const snapshot = guestSnapshot ?? (() => {
        try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? sanitizeJaapState(JSON.parse(raw)) : EMPTY_JAAP_STATE; }
        catch { return EMPTY_JAAP_STATE; }
      })();
      const decision = readSavedGuestImportDecision(nextSession.user.id);
      const legacyDone = Boolean(localStorage.getItem(`${MIGRATION_KEY}:${nextSession.user.id}`));
      const effectiveDecision = decision ?? (legacyDone
        ? { status: 'imported' as const, fingerprint: 'legacy-imported', updatedAt: new Date(0).toISOString() }
        : null);
      const action = resolveGuestImportAction({ snapshot, decision: effectiveDecision, trigger });

      if (action === 'prompt') {
        const shouldImport = window.confirm(language === 'gu'
          ? `આ ડિવાઇસમાં ${snapshot.totalJaap} જૂના ગેસ્ટ જાપ છે. શું તેને તમારા એકાઉન્ટમાં ઉમેરવા છે?`
          : language === 'hi'
            ? `इस डिवाइस पर ${snapshot.totalJaap} अतिथि जाप हैं। क्या इन्हें आपके खाते में जोड़ना है?`
            : `There are ${snapshot.totalJaap} guest Jaap on this device. Import them into your account?`);
        if (shouldImport) {
          await executeGuestImport(nextSession, snapshot, effectiveDecision);
        } else {
          localStorage.setItem(getGuestImportDecisionKey(nextSession.user.id), JSON.stringify({
            status: 'dismissed',
            fingerprint: createGuestSnapshotFingerprint(snapshot),
            updatedAt: new Date().toISOString(),
          }));
          setPendingGuestImport(snapshot);
        }
      } else if (action === 'manual_only') {
        setPendingGuestImport(snapshot);
      } else {
        setPendingGuestImport(null);
      }
      const cloud = await loadCloudJaapStats(nextSession);
      setState({ totalJaap: cloud.total_jaap, totalMala: cloud.total_mala, totalJyoti: cloud.total_jyoti, currentMalaCount: cloud.current_mala_count, dailyCounts: cloud.dailyCounts, lastUpdated: new Date().toISOString() });
      setSession(nextSession);
      await syncOfflineJaapQueue(nextSession);
      fetchGlobalJaapTotals().then((global) => { if (global.configured) { setGlobalTotals(global.totals); setGlobalStatus('ready'); } }).catch(() => undefined);
      setAccountMessage('');
    } catch (error) {
      setAccountMessage(toSafeUserError(error, 'Could not load your saved Jaap history.'));
      setSession(nextSession);
    } finally { setCloudBusy(false); }
  }

  async function manualImportSavedGuestJaap() {
    if (!session || cloudBusy) return;
    let snapshot = pendingGuestImport;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) snapshot = sanitizeJaapState(JSON.parse(raw));
    } catch { /* Keep current in-memory pending snapshot if localStorage parse fails. */ }
    if (!snapshot || snapshot.totalJaap <= 0) {
      setPendingGuestImport(null);
      return;
    }
    const decision = readSavedGuestImportDecision(session.user.id);
    const action = resolveGuestImportAction({ snapshot, decision, trigger: 'manual_import' });
    if (action !== 'import_now') {
      setPendingGuestImport(null);
      return;
    }
    setCloudBusy(true);
    setAccountMessage('');
    try {
      const activeSession = await getValidSession();
      if (!activeSession) throw new Error('Your session expired. Please sign in again.');
      await executeGuestImport(activeSession, snapshot, decision);
      const cloud = await loadCloudJaapStats(activeSession);
      setState({ totalJaap: cloud.total_jaap, totalMala: cloud.total_mala, totalJyoti: cloud.total_jyoti, currentMalaCount: cloud.current_mala_count, dailyCounts: cloud.dailyCounts, lastUpdated: new Date().toISOString() });
      fetchGlobalJaapTotals().then((global) => { if (global.configured) { setGlobalTotals(global.totals); setGlobalStatus('ready'); } }).catch(() => undefined);
      setAccountMessage(language === 'gu' ? 'સાચવેલા ગેસ્ટ જાપ તમારા એકાઉન્ટમાં ઉમેરાઈ ગયા છે.' : language === 'hi' ? 'सहेजे गए अतिथि जाप आपके खाते में जुड़ गए हैं।' : 'Saved guest Jaap have been imported into your account.');
    } catch (error) {
      setAccountMessage(toSafeUserError(error, 'Could not import saved guest Jaap.'));
    } finally {
      setCloudBusy(false);
    }
  }

  function deactivateAccount() {
    setSession(null);
    setPendingGuestImport(null);
    setAccountMessage('');
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      setState(saved ? sanitizeJaapState(JSON.parse(saved)) : EMPTY_JAAP_STATE);
    } catch { setState(EMPTY_JAAP_STATE); }
  }

  const recentDays = useMemo(() => {
    if (!mountedTodayKey) {
      return Array.from({ length: 7 }, (_, index) => ({ key: `slot-${index}`, count: 0, label: '—' }));
    }
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const key = localDateKey(date);
      return { key, count: state.dailyCounts[key] ?? 0, label: new Intl.DateTimeFormat(language === 'gu' ? 'gu-IN' : language === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' }).format(date) };
    });
  }, [state.dailyCounts, language, mountedTodayKey]);
  const maxRecent = Math.max(1, ...recentDays.map((day) => day.count));

  function playSoftTone() {
    if (!sound || typeof window === 'undefined') return;
    try {
      const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'sine'; oscillator.frequency.value = 528;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.28);
      oscillator.connect(gain); gain.connect(ctx.destination); oscillator.start(); oscillator.stop(ctx.currentTime + 0.3);
      oscillator.onended = () => void ctx.close();
    } catch { /* Audio is optional; counting must always work. */ }
  }

  async function chant() {
    if (!ready || cloudBusy) return;
    if (session) {
      setCloudBusy(true);
      const requestId = crypto.randomUUID();
      try {
        const activeSession = await getValidSession();
        if (!activeSession) throw new Error('Your session expired. Please sign in again.');
        setSession(activeSession);
        const result = await recordCloudJaap(activeSession, requestId);
        const next = addOneJaap(state);
        setState({
          ...next,
          totalJaap: result.total_jaap,
          totalMala: result.total_mala,
          totalJyoti: result.total_jyoti,
          currentMalaCount: result.current_mala_count,
        });
        if (result.mala_completed) setShowComplete(true);
        fetchGlobalJaapTotals().then((global) => { if (global.configured) { setGlobalTotals(global.totals); setGlobalStatus('ready'); } }).catch(() => undefined);
        playSoftTone();
        if ('vibrate' in navigator) navigator.vibrate?.(18);
      } catch (error) {
        const networkFailure = isNetworkFailureError(error);
        if (networkFailure && session) {
          const raw = localStorage.getItem(OFFLINE_JAAP_QUEUE_KEY);
          let existingQueue = [];
          try { existingQueue = raw ? JSON.parse(raw) : []; } catch { existingQueue = []; }
          const queue = enqueueOfflineJaap(existingQueue, { requestId, userId: session.user.id, createdAt: new Date().toISOString() });
          if (!queue.some((item) => item.requestId === requestId)) {
            setAccountMessage(language === 'gu' ? 'Offline Queue ભરાઈ ગઈ છે. Internet જોડો અને Sync પૂર્ણ થયા પછી ફરી પ્રયાસ કરો.' : language === 'hi' ? 'ऑफलाइन कतार भर गई है। इंटरनेट जोड़कर सिंक पूरा होने के बाद फिर प्रयास करें।' : 'Offline queue is full. Reconnect and sync before adding more Jaap.');
            return;
          }
          if (!safeWriteStorage(OFFLINE_JAAP_QUEUE_KEY, JSON.stringify(queue))) {
            setAccountMessage(language === 'gu' ? 'ડિવાઇસ સ્ટોરેજ ભરાઈ ગયું છે.' : language === 'hi' ? 'डिवाइस स्टोरेज भर गया है। कृपया स्थान खाली करें।' : 'Device storage is full. Please free space before queuing more offline Jaap.');
            return;
          }
          setPendingOfflineJaap(queue.length);
          const next = addOneJaap(state);
          safeWriteStorage(CLOUD_OFFLINE_SNAPSHOT_KEY, JSON.stringify({ userId: session.user.id, state: next }));
          setState(next);
          if (next.totalMala > state.totalMala) setShowComplete(true);
          setAccountMessage(language === 'gu' ? 'જાપ આ ડિવાઇસમાં Queue થયો છે. Internet મળતાં Sync થશે.' : language === 'hi' ? 'जाप इस डिवाइस की कतार में सुरक्षित है। इंटरनेट मिलने पर सिंक होगा।' : 'Jaap is queued on this device and will sync when you are online.');
        } else setAccountMessage(toSafeUserError(error, 'Jaap could not be saved. Please try again.'));
      } finally { setCloudBusy(false); }
      return;
    }
    const next = addOneJaap(state);
    setState(next);
    playSoftTone();
    if (next.totalMala > state.totalMala) setShowComplete(true);
    if ('vibrate' in navigator) navigator.vibrate?.(18);
  }

  async function resetCurrentMala() {
    if (cloudBusy || !window.confirm(t.resetConfirm)) return;
    if (session) {
      setCloudBusy(true);
      try {
        const activeSession = await getValidSession();
        if (!activeSession) throw new Error('Your session expired. Please sign in again.');
        const result = await resetCloudCurrentMala(activeSession);
        setState((current) => ({ ...current, totalJaap: result.total_jaap, totalMala: result.total_mala, totalJyoti: result.total_jyoti, currentMalaCount: result.current_mala_count }));
      } catch (error) { setAccountMessage(toSafeUserError(error, 'Could not reset the current Mala.')); }
      finally { setCloudBusy(false); }
      return;
    }
    setState((current) => ({ ...current, currentMalaCount: 0 }));
  }

  function scrollTo(id: string) {
    setMobileMenu(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <main id="main-content">
      <a className="skip-link" href="#jaap">Skip to Ram Naam Jaap</a>
      <header className="site-header">
        <a className="brand" href="#home">
          <BrandLogo variant="header" showTagline={true} />
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          <button onClick={() => scrollTo('jaap')}>{t.navJaap}</button>
          <button onClick={() => scrollTo('maharaj')}>{t.navTeachings}</button>
          <button onClick={() => scrollTo('darshan-gallery')}>{language === 'gu' ? 'દર્શન' : language === 'hi' ? 'दर्शन' : 'Darshan'}</button>
          <button onClick={() => scrollTo('hanuman-bhakti')}>{language === 'gu' ? 'હનુમાનજી' : language === 'hi' ? 'हनुमान जी' : 'Hanuman Ji'}</button>
          <button onClick={() => scrollTo('sankalp')}>{language === 'gu' ? 'સંકલ્પ' : language === 'hi' ? 'संकल्प' : 'Sankalp'}</button>
          <button onClick={() => scrollTo('bhakti-library-expanded')}>{language === 'gu' ? 'ભક્તિ' : language === 'hi' ? 'भक्ति' : 'Bhakti'}</button>
          <button onClick={() => scrollTo('mantra-audio')}>{language === 'gu' ? 'મંત્ર ઓડિયો' : language === 'hi' ? 'मंत्र ऑडियो' : 'Audio'}</button>
        </nav>
        <div className="header-actions">
          <label className="language-select" aria-label={t.language}><Languages size={15} /><select name="language" value={language} onChange={(e) => setLanguage(e.target.value as Language)}><option value="en">English</option><option value="hi">हिन्दी</option><option value="gu">ગુજરાતી</option></select><ChevronDown size={13} /></label>
          <AccountControl
            session={session}
            language={language}
            onAuthenticated={(next) => activateAccount(next, undefined, 'interactive_sign_in')}
            onSignedOut={deactivateAccount}
            recoveryState={recoveryState}
            recoveryError={recoveryError}
            onClearRecovery={() => { setRecoveryState('none'); setRecoveryError(''); }}
          />
          <button className="icon-button sound-toggle" onClick={() => setSound((v) => !v)} aria-label={sound ? t.soundOff : t.soundOn} title={t.sound}>{sound ? <Volume2 size={17} /> : <VolumeX size={17} />}</button>
          <button className="icon-button mobile-menu-button" onClick={() => setMobileMenu((v) => !v)} aria-label="Toggle menu">{mobileMenu ? <X /> : <Menu />}</button>
        </div>
        {mobileMenu && <div className="mobile-menu"><button onClick={() => scrollTo('jaap')}>{t.navJaap}</button><button onClick={() => scrollTo('maharaj')}>{t.navTeachings}</button><button onClick={() => scrollTo('darshan-gallery')}>{language === 'gu' ? 'દર્શન' : language === 'hi' ? 'दर्शन' : 'Darshan'}</button><button onClick={() => scrollTo('hanuman-bhakti')}>{language === 'gu' ? 'હનુમાનજી' : language === 'hi' ? 'हनुमान जी' : 'Hanuman Ji'}</button><button onClick={() => scrollTo('sankalp')}>{language === 'gu' ? 'સંકલ્પ' : language === 'hi' ? 'संकल्प' : 'Sankalp'}</button><button onClick={() => scrollTo('bhakti-library-expanded')}>{language === 'gu' ? 'ભક્તિ' : language === 'hi' ? 'भक्ति' : 'Bhakti'}</button><button onClick={() => scrollTo('mantra-audio')}>{language === 'gu' ? 'મંત્ર ઓડિયો' : language === 'hi' ? 'मंत्र ऑडियो' : 'Mantra Audio'}</button></div>}
      </header>

      <section className="hero" id="home">
        <div className="hero-glow" />
        <div className="hero-split">
          <div className="hero-content">
            <div className="eyebrow"><span />श्री नीम करोली बाबा महाराज जी को समर्पित<span /></div>
            <p className="hero-brand">MAHARAJ JI RAM JYOTI · GLOBAL RAM NAAM SANKALP ABHIYAN</p>
            <h1 lang="hi">एक विश्व, एक संकल्प, एक नाम — श्री राम</h1>
            <p className="hero-text" lang="hi">बाबाजी की प्रेरणा से आइए, पूरी दुनिया में एक साथ श्री राम नाम का जाप करें।</p>
            <p className="hero-sub-en">A Global Ram Naam Sankalp, Dedicated to Neem Karoli Baba Maharaj Ji.</p>
            <p className="hero-mantra">{t.mantra}</p>
            <div className="hero-buttons">
              <button className="button button-primary" onClick={() => scrollTo('jaap')}><Flame size={17} />राम नाम जाप शुरू करें</button>
              <button className="button button-quiet" onClick={() => scrollTo('global-ram-naam')}>वैश्विक राम नाम संकल्प से जुड़ें<span>↗</span></button>
            </div>
            {globalStatus === 'ready' && globalTotals && (
              <div className="hero-global-live" aria-label="Live global Ram Naam Sankalp totals">
                <div><strong>{formatNumber(globalTotals.total_jaap, language)}</strong><span>{t.globalTotal}</span></div>
                <div><strong>{formatNumber(globalTotals.today_jaap, language)}</strong><span>{t.globalToday}</span></div>
                <div><strong>{formatNumber(globalTotals.participants, language)}</strong><span>{t.globalPeople}</span></div>
              </div>
            )}
            <div className="hero-footnote"><ShieldCheck size={14} /> Free to use · No account required · No advertisements</div>
          </div>
          <figure className="hero-portrait-card">
            <div className="hero-portrait-halo" aria-hidden="true" />
            <div className="hero-portrait-frame">
              <Image
                src="/images/maharaj-ji.webp"
                alt={language === 'gu' ? 'શ્રી નીમ કરોલી બાબા મહારાજજી — વૈશ્વિક રામ નામ સંકલ્પ' : language === 'hi' ? 'श्री नीम करोली बाबा महाराज जी की पावन तस्वीर' : 'Authentic historical photograph of Neem Karoli Baba Maharaj Ji'}
                width={453}
                height={640}
                priority
                sizes="(max-width: 560px) 240px, (max-width: 900px) 300px, 360px"
                className="hero-portrait-img"
              />
            </div>
            <figcaption className="hero-portrait-caption">श्री नीम करोली बाबा महाराज जी</figcaption>
          </figure>
        </div>
        <div className="hero-bottom-ornament"><span /><Flower2 size={17} /><span /></div>
      </section>

      <section className="stats-section" aria-label="Personal Jaap summary">
        <div className="stats-grid">
          <div className="stat-card"><span className="stat-icon"><Sun size={19} /></span><div><strong>{formatNumber(todayCount, language)}</strong><small>{t.today}</small></div></div>
          <div className="stat-card"><span className="stat-icon"><Heart size={19} /></span><div><strong>{formatNumber(state.totalJaap, language)}</strong><small>{t.total}</small></div></div>
          <div className="stat-card"><span className="stat-icon"><Flower2 size={19} /></span><div><strong>{formatNumber(state.totalMala, language)}</strong><small>{t.mala}</small></div></div>
          <div className="stat-card"><span className="stat-icon"><Flame size={19} /></span><div><strong>{formatNumber(state.totalJyoti, language)}</strong><small>{t.jyoti}</small></div></div>
        </div>
      </section>

      <section className="global-section" id="global-ram-naam">
        <div className="global-inner">
          <div className="global-banner">
            <div className="global-heading">
              <span className="section-kicker">ONE NAME · MANY HEARTS · WORLDWIDE</span>
              <h2>{t.globalTitle}</h2>
              <p>{t.globalText}</p>
            </div>
            <figure className="global-visual-card">
              <Image
                src="/images/kainchi-dham-morning.webp"
                alt={language === 'gu' ? 'કૈંચી ધામ આશ્રમ અને હનુમાન મંદિર' : language === 'hi' ? 'कैंची धाम आश्रम और हनुमान मंदिर का पावन दृश्य' : 'Kainchi Dham Ashram and Hanuman Temple in the hills'}
                width={960}
                height={720}
                sizes="(max-width: 760px) 92vw, 340px"
                className="global-visual-img"
              />
              <figcaption>{language === 'gu' ? 'કૈંચી ધામ · પ્રેમ, સેવા અને રામ નામ સ્મરણ' : language === 'hi' ? 'कैंची धाम · बाबाजी की प्रेरणा से वैश्विक राम नाम संकल्प' : 'Kainchi Dham · Global Ram Naam Sankalp'}</figcaption>
            </figure>
          </div>
          {globalStatus === 'ready' && globalTotals ? (
            <div className="global-stats-grid">
              <div className="global-stat"><Globe2 size={20} /><strong>{formatNumber(globalTotals.total_jaap, language)}</strong><span>{t.globalTotal}</span></div>
              <div className="global-stat"><Sun size={20} /><strong>{formatNumber(globalTotals.today_jaap, language)}</strong><span>{t.globalToday}</span></div>
              <div className="global-stat"><Heart size={20} /><strong>{formatNumber(globalTotals.participants, language)}</strong><span>{t.globalPeople}</span></div>
            </div>
          ) : (
            <div className="global-status-card"><Globe2 size={25} /><p>{globalStatus === 'not-configured' ? (softLaunch ? t.globalSoftLaunch : t.globalNotConnected) : globalStatus === 'error' ? t.globalUnavailable : 'Loading community totals…'}</p></div>
          )}
          <p className="global-privacy"><ShieldCheck size={14} />{t.globalPrivacy}</p>
        </div>
      </section>

      <section className="section jaap-section" id="jaap">
        <div className="section-heading"><span className="section-kicker">A MOMENT OF REMEMBRANCE</span><h2>{t.jaapTitle}</h2><p>{t.jaapText}</p></div>
        <div className="jaap-layout">
          <div className="jaap-card">
            <div className="card-topline"><span><span className="live-dot" />{session ? (language === 'gu' ? 'એકાઉન્ટ સાથે ક્લાઉડમાં સુરક્ષિત' : language === 'hi' ? 'खाते में सुरक्षित' : 'Saved securely to your account') : t.guest}</span><span className="mala-label">108 · MALA</span></div>
            <div className="mantra-medallion"><div className="medallion-inner"><Flame size={29} /><span>श्री राम</span><small>नाम स्मरण</small></div></div>
            <p className="counter-label">{t.count}</p>
            <div className="counter-number"><strong>{formatNumber(state.currentMalaCount, language)}</strong><span> / 108</span></div>
            <div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
            <div className="progress-meta"><span>{formatNumber(state.currentMalaCount, language)} / 108</span><span>{formatNumber(Math.round(progress), language)}%</span></div>
            <p className="counter-mantra">{t.mantra}</p>
            <button className="button button-primary chant-button" onClick={chant} disabled={!ready || cloudBusy}><span className="chant-flame"><Flame size={20} /></span>{cloudBusy ? (language === 'gu' ? 'સેવ થઈ રહ્યું છે…' : language === 'hi' ? 'सहेजा जा रहा है…' : 'Saving…') : t.tap}</button>
            <button className="reset-button" onClick={resetCurrentMala} disabled={cloudBusy}><RotateCcw size={13} />{t.reset}</button>
            {session && pendingGuestImport && pendingGuestImport.totalJaap > 0 && (
              <button className="guest-import-action" onClick={() => void manualImportSavedGuestJaap()} disabled={cloudBusy}>
                {language === 'gu'
                  ? `${formatNumber(pendingGuestImport.totalJaap, language)} સાચવેલા ગેસ્ટ જાપ ઉમેરો`
                  : language === 'hi'
                    ? `${formatNumber(pendingGuestImport.totalJaap, language)} सहेजे गए अतिथि जाप जोड़ें`
                    : `Import ${formatNumber(pendingGuestImport.totalJaap, language)} saved guest Jaap`}
              </button>
            )}
            {session && (!isOnline || pendingOfflineJaap > 0) && <div className="offline-jaap-status" role="status"><span className={isOnline ? 'online-dot' : 'offline-dot'} />{language === 'gu' ? `${pendingOfflineJaap} જાપ Sync માટે બાકી · ${isOnline ? 'Online' : 'Offline'}` : language === 'hi' ? `${pendingOfflineJaap} जाप सिंक के लिए बाकी · ${isOnline ? 'ऑनलाइन' : 'ऑफलाइन'}` : `${pendingOfflineJaap} Jaap pending sync · ${isOnline ? 'Online' : 'Offline'}`}</div>}
          </div>
          <aside className="jaap-aside">
            <figure className="aside-card hanuman-card">
              <div className="devotional-frame hanuman-frame">
                <Image
                  src="/images/hanuman-ji.webp"
                  alt={language === 'gu' ? 'શ્રી હનુમાનજી — શાંત ભક્તિ અને રામ નામ સ્મરણ' : language === 'hi' ? 'श्री हनुमान जी — शांत भक्ति और राम नाम स्मरण' : 'Lord Hanuman Ji seated in peaceful devotion and Shri Ram Naam remembrance'}
                  width={720}
                  height={960}
                  sizes="(max-width: 560px) 240px, (max-width: 800px) 260px, 280px"
                  className="devotional-image"
                />
              </div>
              <figcaption className="devotional-caption">
                <strong>श्री हनुमते नमः</strong>
                <span>{language === 'gu' ? 'શ્રી રામ નામ સ્મરણની ભક્તિમય પ્રેરણા' : language === 'hi' ? 'श्री राम नाम स्मरण की शांत प्रेरणा' : 'Peaceful devotion in remembrance of Shri Ram'}</span>
              </figcaption>
            </figure>
            <div className="aside-card diya-card"><div className="diya-scene"><div className="diya-halo"><span className="diya-flame" /></div><div className="diya-bowl" /><div className="diya-reflection" /></div><div className="aside-card-copy"><span className="section-kicker">ONE MALA · ONE LIGHT</span><h3>{t.jyoti}</h3><p>108 naam smaran ke baad ek digital jyoti.</p><div className="diya-count"><Flame size={16} />{formatNumber(state.totalJyoti, language)} <span>illuminated</span></div></div></div>
            <div className="aside-card practice-card"><div className="practice-icon"><Heart size={19} /></div><h3>{t.valuesTitle}</h3><p>{t.value1t}</p><p>{t.value2t}</p><p>{t.value3t}</p></div>
          </aside>
        </div>
      </section>

      <section className="section history-section" id="history">
        <div className="section-heading compact-heading"><span className="section-kicker">YOUR PERSONAL JOURNEY</span><h2>{t.history}</h2><p>{t.historyText}</p></div>
        <div className="history-card"><div className="history-title"><div><CalendarDays size={18} /><strong>Last 7 days</strong></div><span>{formatNumber(state.totalJaap, language)} total naam</span></div><div className="week-chart">{recentDays.map((day) => <div className="chart-day" key={day.key}><div className="chart-bar-wrap"><div className="chart-bar" style={{ height: `${Math.max(day.count > 0 ? 7 : 2, (day.count / maxRecent) * 100)}%` }} title={`${day.count} Jaap`} /></div><small>{day.label}</small><b>{formatNumber(day.count, language)}</b></div>)}</div></div>
        <p className="privacy-note"><ShieldCheck size={14} />{session ? (language === 'gu' ? 'તમારો જાપ ઇતિહાસ તમારા એકાઉન્ટમાં સુરક્ષિત છે અને ફક્ત તમને જ દેખાય છે.' : language === 'hi' ? 'आपका जाप इतिहास आपके खाते में सुरक्षित है और केवल आपको दिखाई देता है।' : 'Your Jaap history is securely saved to your account and visible only to you.') : t.privacy}</p>
      </section>

      <section className="values-section" id="about"><div className="section section-inner"><div className="section-heading"><span className="section-kicker">THE HEART OF THIS SEVA</span><h2>{t.aboutTitle}</h2><p className="about-description">{t.aboutText}</p></div><div className="values-grid"><article className="value-card"><span><Sun /></span><h3>{t.value1}</h3><p>{t.value1t}</p></article><article className="value-card"><span><Heart /></span><h3>{t.value2}</h3><p>{t.value2t}</p></article><article className="value-card"><span><Leaf /></span><h3>{t.value3}</h3><p>{t.value3t}</p></article></div></div></section>

      <MaharajDarshan language={language} />
      <HanumanBhakti language={language} />

      <PhaseFourSeva language={language} jaapState={state} />
      <PhaseFiveTools language={language} session={session} jaapState={state} />
      <PhaseSixAdmin language={language} session={session} />
      <PhaseSevenLibrary language={language} />
      <PhaseEightJournal language={language} />
      <PhaseNineAudio language={language} />

      <section className="closing-section"><div className="closing-lamp"><Flame size={29} /></div><p className="closing-mantra">श्री राम जय राम जय जय राम</p><h2>May remembrance bring peace.</h2><p>प्रेम करो · सेवा करो · राम नाम लो</p><button className="button button-light" onClick={() => scrollTo('jaap')}>{t.start}<span>↑</span></button></section>

      {accountMessage && <div className="account-alert" role="status"><ShieldCheck size={15} />{accountMessage}<button onClick={() => setAccountMessage('')} aria-label="Dismiss">×</button></div>}
      <footer className="site-footer">
        <a className="footer-brand" href="#home">
          <BrandLogo variant="footer" showTagline={true} />
        </a>
        <p>{t.footer}</p>
        <div className="footer-bottom"><span>© {mountedYear ?? 2026} Maharaj Ji Ram Jyoti · {t.made}</span><span>राम राम 🙏</span></div>
      </footer>

      {showComplete && <div className="modal-backdrop" role="presentation"><div className="completion-modal" role="dialog" aria-modal="true" aria-labelledby="complete-title"><button className="modal-close" onClick={() => setShowComplete(false)} aria-label={t.close}><X size={18} /></button><div className="completion-glow"><Flame size={54} /></div><span className="section-kicker">108 · MALA COMPLETED</span><h2 id="complete-title">{t.completeTitle}</h2><p>{t.completeText}</p><div className="completion-total"><span>{formatNumber(state.totalJyoti, language)}</span><small>{t.jyoti}</small></div><button className="button button-primary" onClick={() => setShowComplete(false)}>{t.continue}</button></div></div>}
      <div className="mobile-bottom-bar"><button onClick={() => scrollTo('jaap')}><Flame size={17} />{t.navJaap}</button><button onClick={() => scrollTo('history')}><History size={17} />{t.history}</button></div>
    </main>
  );
}
