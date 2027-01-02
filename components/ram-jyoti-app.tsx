'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays, ChevronDown, Flame, Flower2, Globe2,
  Heart, History, Languages, Leaf, Menu,
  ShieldCheck, Sun, Volume2, VolumeX, X,
} from 'lucide-react';
import BrandLogo from '@/components/brand-logo';
import DualJaapCounters from '@/components/dual-jaap-counters';
import MaharajDarshan from '@/components/maharaj-darshan';
import HanumanBhakti from '@/components/hanuman-bhakti';
import Mala3dExperience from '@/components/mala-3d-experience';
import { addOneJaap, EMPTY_JAAP_STATE, localDateKey, sanitizeJaapState } from '@/lib/jaap';
import { shouldAcceptBeadTap } from '@/lib/mala-display.js';
import AccountControl from '@/components/account-control';
import {
  consumeOAuthCallbackAsync,
  getTurnstileSiteKey,
  getValidSession,
  importGuestSnapshot,
  isAnonymousAuthEnabled,
  isAnonymousSession,
  isRegisteredSession,
  isSoftLaunchMode,
  isSupabaseConfigured,
  loadCloudJaapStats,
  recordCloudJaapBatch,
  resetCloudCurrentMala,
  signInAsGuestAnonymously,
  subscribeToAuthEvents,
  transferGuestJaapToAccount,
  type RamJyotiSession,
} from '@/lib/supabase-browser';
import { parseAuthCallbackState } from '@/lib/auth-recovery.js';
import { isNetworkFailureError, toSafeAuthCallbackError, toSafeUserError } from '@/lib/error-safety.js';
import type { JaapState } from '@/lib/types';
import PhaseFourSeva from '@/components/phase-four-seva';
import PhaseFiveTools from '@/components/phase-five-tools';
import PhaseSixAdmin from '@/components/phase-six-admin';
import PhaseSevenLibrary from '@/components/phase-seven-library';
import PhaseEightJournal from '@/components/phase-eight-journal';
import PhaseNineAudio from '@/components/phase-nine-audio';
import {
  countPendingOfflineJaap,
  enqueueCompactOfflineJaap,
  exportQueuedBatchesForTransfer,
  isNonRetryableSyncError,
  OFFLINE_JAAP_QUEUE_KEY,
  REJECTED_OFFLINE_JAAP_KEY,
  removeQueuedJaap,
  removeQueuedJaapForUser,
  sanitizeOfflineQueue,
  sealOfflineBatch,
} from '@/lib/offline-jaap.js';
import {
  buildPendingGuestTransfer,
  computeMergedJaapPreview,
  createGuestSnapshotFingerprint,
  getGuestImportDecisionKey,
  GUEST_IMPORT_DECISION_KEY_PREFIX,
  PENDING_GUEST_TRANSFER_KEY,
  resolveGuestImportAction,
  resolveGuestTransferConflict,
  resolveInitialActivationTrigger,
  sanitizeGuestImportDecision,
  sanitizePendingGuestTransfer,
  type GuestImportTrigger,
  type PendingGuestTransfer,
} from '@/lib/guest-import.js';
import {
  beginCloudSnapshotRequest,
  broadcastSyncEvent,
  commitCloudSnapshot,
  createSnapshotStateTracker,
  resolveAuthStateTransition,
  subscribeSyncEvents,
  transitionSnapshotIdentity,
  withTabLock,
} from '@/lib/jaap-sync.js';
import { fetchGlobalJaapTotals, type GlobalJaapTotals } from '@/lib/supabase-public';
import {
  resolveGlobalCounterView,
  resolvePersonalCounterView,
  shouldRefreshGlobalTotals,
} from '@/lib/dual-jaap-counters.js';

const STORAGE_KEY = 'maharaj-ji-ram-jyoti-jaap-v1';
const MIGRATION_KEY = 'mrj-guest-migration-id-v1';
const LOCAL_SEED_MIGRATION_KEY = 'mrj-local-seed-migration-v1';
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
    guest: 'Guest mode · Your progress is saved on this device',
    guestCloud: 'Guest mode · Temporary cloud session (may not be recoverable if browser data is lost)',
    history: 'Your daily practice', historyText: 'Your personal Jaap record stays on this device in local mode, or syncs safely in cloud mode.',
    aboutTitle: 'A digital offering of remembrance', aboutText: 'Maharaj Ji Ram Jyoti is an independent, non-commercial seva project inspired by Neem Karoli Baba Maharaj Ji. Its simple intention is to encourage remembrance of Shri Ram and a life of love, kindness and service.',
    valuesTitle: 'A little remembrance, every day', value1: 'Remember Shri Ram', value1t: 'Make a quiet space for naam smaran in your day.', value2: 'Love and serve', value2t: 'Let remembrance become kindness towards others.', value3: 'No barriers to devotion', value3t: 'Start chanting without creating an account or paying anything.',
    library: 'Bhakti library', libraryText: 'A searchable collection of devotional mantras, meanings and personal bookmarks.', planned: 'Coming in a future phase', footer: 'An independent devotional seva. Not an official website of any ashram or trust.', privacy: 'Guest Jaap progress stays private on this device. Sign in optionally to sync across devices.', privacyPolicy: 'Privacy Policy', jyotiDesc: 'One mala (108 chants) illuminates one Digital Jyoti.', illuminatedLabel: 'illuminated', last7Days: 'Last 7 days', totalNaamLabel: 'total naam', closingTitle: 'May remembrance bring peace.', language: 'Language', sound: 'Soft sound', soundOn: 'Sound on', soundOff: 'Sound off', made: 'Built with reverence and care', globalTitle: 'Global Ram Naam', globalText: 'A shared count of Jaap voluntarily recorded by signed-in devotees. Guest Jaap remains private on each device.', globalTotal: 'Community Jaap', globalToday: 'Today', globalPeople: 'Contributing accounts', globalNotConnected: 'The shared counter is not connected yet. It will become active after the Supabase project is configured.', globalSoftLaunch: 'Community Ram Naam totals are paused during this devotional soft launch and will open after verification. Your guest Jaap remains active privately on this device.', globalUnavailable: 'The shared counter is temporarily unavailable. Please try again later.', globalPrivacy: 'Only aggregate totals are public. Personal Jaap history is never displayed.',
  },
  hi: {
    navJaap: 'राम नाम जाप', navAbout: 'सेवा के बारे में', navTeachings: 'महाराज जी',
    eyebrow: 'एक विनम्र डिजिटल सेवा', heroTitle: 'हर हृदय में श्री राम का स्मरण हो।', heroText: 'जीवन की भागदौड़ से कुछ पल निकालिए। प्रेम और ध्यान से श्री राम का नाम लीजिए।', start: 'राम नाम जाप शुरू करें', explore: 'इस सेवा के बारे में', mantra: 'श्री राम जय राम जय जय राम',
    today: 'आज का जाप', total: 'कुल जाप', mala: 'पूर्ण माला', jyoti: 'डिजिटल ज्योति',
    jaapTitle: 'आपका राम नाम जाप', jaapText: 'प्रेम और ध्यान से नाम जपें। हर नाम के बाद एक बार बटन दबाएँ।', count: 'वर्तमान माला', tap: 'एक नाम जप लिया', reset: 'वर्तमान माला रीसेट करें', resetConfirm: 'क्या केवल वर्तमान माला की गिनती रीसेट करनी है? कुल जाप इतिहास सुरक्षित रहेगा।',
    completeTitle: 'एक ज्योति प्रज्वलित हुई', completeText: 'एक माला पूर्ण हुई। यह क्षण शांति और स्मरण लेकर आए।', continue: 'अगली माला शुरू करें', close: 'बंद करें',
    guest: 'अतिथि मोड · आपकी प्रगति इसी डिवाइस पर सुरक्षित है',
    guestCloud: 'अतिथि मोड · अस्थायी क्लाउड सत्र (ब्राउज़र डेटा हटने पर डेटा वापस नहीं मिल सकेगा)',
    history: 'आपका दैनिक अभ्यास', historyText: 'आपका जाप रिकॉर्ड स्थानीय मोड में डिवाइस पर या क्लाउड मोड में आपके सत्र में सुरक्षित रहता है।',
    aboutTitle: 'स्मरण की एक डिजिटल भेंट', aboutText: 'महाराज जी राम ज्योति, नीम करोली बाबा महाराज जी से प्रेरित एक स्वतंत्र और गैर-व्यावसायिक सेवा परियोजना है। इसका सरल उद्देश्य श्री राम के स्मरण तथा प्रेम, करुणा और सेवा को प्रोत्साहित करना है।',
    valuesTitle: 'हर दिन थोड़ा सा स्मरण', value1: 'श्री राम का स्मरण', value1t: 'अपने दिन में नाम-स्मरण के लिए शांत समय निकालें।', value2: 'प्रेम और सेवा', value2t: 'स्मरण को दूसरों के प्रति करुणा में बदलें।', value3: 'भक्ति सबके लिए', value3t: 'बिना खाता बनाए या भुगतान किए जाप शुरू करें।',
    library: 'भक्ति पुस्तकालय', libraryText: 'मंत्र, अर्थ और आपके निजी बुकमार्क के साथ खोजने योग्य भक्ति संग्रह।', planned: 'आने वाले चरण में', footer: 'एक स्वतंत्र भक्ति सेवा। किसी आश्रम या ट्रस्ट की आधिकारिक वेबसाइट नहीं।', privacy: 'अतिथि मोड में आपका जाप इसी डिवाइस पर निजी रहता है। अन्य डिवाइस पर सिंक करने के लिए वैकल्पिक रूप से साइन इन करें।', privacyPolicy: 'गोपनीयता नीति', jyotiDesc: '108 नाम-स्मरण पूर्ण होने पर एक डिजिटल ज्योति प्रज्वलित होती है।', illuminatedLabel: 'प्रज्वलित', last7Days: 'पिछले 7 दिन', totalNaamLabel: 'कुल नाम', closingTitle: 'स्मरण से जीवन में शांति आए।', language: 'भाषा', sound: 'मधुर ध्वनि', soundOn: 'ध्वनि चालू', soundOff: 'ध्वनि बंद', made: 'श्रद्धा और सावधानी से निर्मित', globalTitle: 'वैश्विक राम नाम', globalText: 'यह उन भक्तों के जाप का सामूहिक आँकड़ा है जिन्होंने स्वेच्छा से अपने खाते से जाप दर्ज किया है। अतिथि जाप इसी डिवाइस पर निजी रहता है।', globalTotal: 'कुल सामुदायिक जाप', globalToday: 'आज', globalPeople: 'योगदान देने वाले खाते', globalNotConnected: 'साझा काउंटर अभी जुड़ा नहीं है। Supabase सेटअप के बाद यह सक्रिय होगा।', globalSoftLaunch: 'सामूहिक राम नाम संख्या इस भक्तिमय सॉफ्ट लॉन्च में अस्थायी रूप से बंद है और परीक्षण के बाद खुलेगी। आपका अतिथि जाप इसी डिवाइस पर सुरक्षित चलता है।', globalUnavailable: 'साझा काउंटर अभी उपलब्ध नहीं है। कृपया बाद में प्रयास करें।', globalPrivacy: 'केवल कुल आँकड़े सार्वजनिक हैं। किसी की निजी जाप-इतिहास नहीं दिखाई जाती।',
  },
  gu: {
    navJaap: 'રામ નામ જાપ', navAbout: 'સેવા વિશે', navTeachings: 'મહારાજજી',
    eyebrow: 'એક નાનકડી ડિજિટલ સેવા', heroTitle: 'દરેક હૃદયમાં શ્રી રામનું સ્મરણ રહે.', heroText: 'જીવનની દોડધામમાંથી થોડી ક્ષણો કાઢો. પ્રેમ અને એકાગ્રતાથી શ્રી રામનું નામ લો.', start: 'રામ નામ જાપ શરૂ કરો', explore: 'આ સેવા વિશે જાણો', mantra: 'શ્રી રામ જય રામ જય જય રામ',
    today: 'આજના જાપ', total: 'કુલ જાપ', mala: 'પૂર્ણ માળા', jyoti: 'ડિજિટલ જ્યોતિ',
    jaapTitle: 'તમારો રામ નામ જાપ', jaapText: 'પ્રેમ અને એકાગ્રતાથી નામ લો. દરેક જાપ પછી એક વાર બટન દબાવો.', count: 'ચાલુ માળા', tap: 'એક નામ જાપ કર્યું', reset: 'ચાલુ માળા રીસેટ કરો', resetConfirm: 'શું ફક્ત ચાલુ માળાની ગણતરી રીસેટ કરવી છે? કુલ જાપનો ઇતિહાસ સુરક્ષિત રહેશે.',
    completeTitle: 'એક જ્યોતિ પ્રગટ થઈ', completeText: 'એક માળા પૂર્ણ થઈ. આ ક્ષણ શાંતિ અને સ્મરણ લાવે.', continue: 'આગળની માળા શરૂ કરો', close: 'બંધ કરો',
    guest: 'ગેસ્ટ મોડ · તમારી પ્રગતિ આ ડિવાઇસમાં સેવ થાય છે',
    guestCloud: 'ગેસ્ટ મોડ · હંગામી ક્લાઉડ સેશન (બ્રાઉઝર ડેટા ભૂંસાતા ડેટા પાછો નહીં મળે)',
    history: 'તમારો દૈનિક અભ્યાસ', historyText: 'તમારો જાપ રેકોર્ડ સ્થાનિક મોડમાં આ ડિવાઇસમાં અથવા ક્લાઉડ મોડમાં સુરક્ષિત રહે છે.',
    aboutTitle: 'સ્મરણની એક ડિજિટલ ભેટ', aboutText: 'મહારાજ જી રામ જ્યોતિ એ નીમ કરોલી બાબા મહારાજજીથી પ્રેરિત સ્વતંત્ર અને બિન-વ્યાવસાયિક સેવા પ્રોજેક્ટ છે. તેનો સરળ હેતુ શ્રી રામના સ્મરણ તથા પ્રેમ, કરુણા અને સેવાની ભાવનાને પ્રોત્સાહિત કરવાનો છે.',
    valuesTitle: 'દરરોજ થોડું સ્મરણ', value1: 'શ્રી રામનું સ્મરણ', value1t: 'તમારા દિવસમાં નામસ્મરણ માટે શાંત સમય કાઢો.', value2: 'પ્રેમ અને સેવા', value2t: 'સ્મરણને બીજાઓ પ્રત્યેની કરુણામાં ફેરવો.', value3: 'ભક્તિ સૌ માટે', value3t: 'એકાઉન્ટ બનાવ્યા કે પૈસા ચૂકવ્યા વિના જાપ શરૂ કરો.',
    library: 'ભક્તિ ગ્રંથાલય', libraryText: 'મંત્ર, અર્થ અને તમારા વ્યક્તિગત બુકમાર્ક સાથે શોધી શકાય તેવું ભક્તિ ગ્રંથાલય.', planned: 'આગામી તબક્કામાં', footer: 'એક સ્વતંત્ર ભક્તિ સેવા. કોઈ આશ્રમ કે ટ્રસ્ટની સત્તાવાર વેબસાઇટ નથી.', privacy: 'ગેસ્ટ મોડમાં તમારો જાપ આ ડિવાઇસમાં ખાનગી રહે છે. અન્ય ડિવાઇસ પર સિંક કરવા માટે વૈકલ્પિક રીતે સાઇન ઇન કરો.', privacyPolicy: 'ગોપનીયતા નીતિ', jyotiDesc: '108 નામસ્મરણ પૂર્ણ થતાં એક ડિજિટલ જ્યોતિ પ્રગટે છે.', illuminatedLabel: 'પ્રગટાવેલ', last7Days: 'છેલ્લા 7 દિવસ', totalNaamLabel: 'કુલ નામ', closingTitle: 'સ્મરણથી જીવનમાં શાંતિ વ્યાપે.', language: 'ભાષા', sound: 'મધુર ધ્વનિ', soundOn: 'ધ્વનિ ચાલુ', soundOff: 'ધ્વનિ બંધ', made: 'શ્રદ્ધા અને કાળજીથી બનાવેલી', globalTitle: 'વૈશ્વિક રામ નામ', globalText: 'આ એવા ભક્તોના જાપની સંયુક્ત ગણતરી છે જેમણે પોતાના એકાઉન્ટ દ્વારા સ્વેચ્છાએ જાપ નોંધાવ્યો છે. ગેસ્ટ જાપ દરેક ડિવાઇસમાં ખાનગી રહે છે.', globalTotal: 'કુલ સામૂહિક જાપ', globalToday: 'આજે', globalPeople: 'યોગદાન આપતા એકાઉન્ટ', globalNotConnected: 'સામૂહિક કાઉન્ટર હજી જોડાયેલું નથી. Supabase સેટઅપ થયા પછી તે સક્રિય થશે.', globalSoftLaunch: 'આ ભક્તિમય સૉફ્ટ લૉન્ચ દરમિયાન સામૂહિક રામ નામ ગણતરી અસ્થાયી રૂપે બંધ છે અને ચકાસણી પછી ખુલશે. તમારો ગેસ્ટ જાપ આ ડિવાઇસમાં સુરક્ષિત ચાલે છે.', globalUnavailable: 'સામૂહિક કાઉન્ટર અત્યારે ઉપલબ્ધ નથી. કૃપા કરીને પછી પ્રયાસ કરો.', globalPrivacy: 'માત્ર કુલ આંકડા જાહેર છે. કોઈનો વ્યક્તિગત જાપ ઇતિહાસ બતાવવામાં આવતો નથી.',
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
  const [lastKnownGlobalTotals, setLastKnownGlobalTotals] = useState<GlobalJaapTotals | null>(null);
  const [globalStatus, setGlobalStatus] = useState<'loading' | 'not-configured' | 'ready' | 'error'>('loading');
  const [personalStatus, setPersonalStatus] = useState<'loading' | 'ready' | 'error'>('ready');
  const [lastKnownCloudState, setLastKnownCloudState] = useState<JaapState | null>(null);
  const [session, setSession] = useState<RamJyotiSession | null>(null);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [accountMessage, setAccountMessage] = useState('');
  const [pendingOfflineJaap, setPendingOfflineJaap] = useState(0);
  const [isOnline, setIsOnline] = useState(true);
  const [mountedTodayKey, setMountedTodayKey] = useState('');
  const [mountedYear, setMountedYear] = useState<number | null>(null);
  const [pendingGuestImport, setPendingGuestImport] = useState<JaapState | null>(null);
  const [pendingTransfer, setPendingTransfer] = useState<PendingGuestTransfer | null>(null);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferAccountSnapshot, setTransferAccountSnapshot] = useState<JaapState>(EMPTY_JAAP_STATE);
  const [recoveryState, setRecoveryState] = useState<'none' | 'ready' | 'invalid'>('none');
  const [recoveryError, setRecoveryError] = useState('');
  const [authError, setAuthError] = useState('');
  const snapshotTrackerRef = useRef(createSnapshotStateTracker());
  const sessionRef = useRef<RamJyotiSession | null>(null);
  const stateRef = useRef<JaapState>(EMPTY_JAAP_STATE);
  const transferModalRef = useRef<HTMLDivElement | null>(null);
  const lastGlobalFetchedAtRef = useRef(0);
  const globalRefreshInFlightRef = useRef(false);
  const lastKnownCloudByUserRef = useRef<Map<string, JaapState>>(new Map());
  const interactiveAuthAtRef = useRef(0);
  const hydratingAuthCountRef = useRef(0);
  const anonBootstrapDisabledRef = useRef(false);
  const lastChantTapAtRef = useRef(0);
  const chantInFlightRef = useRef(false);
  const t = copy[language];
  const softLaunch = isSoftLaunchMode();
  const isGuestCloud = isAnonymousSession(session);
  const registeredSession = isRegisteredSession(session) ? session : null;

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const refreshGlobalTotals = useCallback(async ({ force = false }: { force?: boolean } = {}) => {
    if (!shouldRefreshGlobalTotals({
      lastFetchedAt: lastGlobalFetchedAtRef.current,
      force,
      inFlight: globalRefreshInFlightRef.current,
    })) {
      return;
    }
    globalRefreshInFlightRef.current = true;
    try {
      const result = await fetchGlobalJaapTotals();
      if (result.configured) {
        lastGlobalFetchedAtRef.current = Date.now();
        setGlobalTotals(result.totals);
        setLastKnownGlobalTotals(result.totals);
        setGlobalStatus('ready');
      } else {
        setGlobalStatus('not-configured');
      }
    } catch {
      setGlobalStatus('error');
    } finally {
      globalRefreshInFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!showComplete) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setShowComplete(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showComplete]);

  useEffect(() => {
    if (!transferModalOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusTimer = requestAnimationFrame(() => {
      const firstAction =
        transferModalRef.current?.querySelector<HTMLElement>('button.button-primary:not(:disabled)') ??
        transferModalRef.current?.querySelector<HTMLElement>('button:not(:disabled)');
      firstAction?.focus();
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        transferModalRef.current?.querySelector<HTMLButtonElement>('button.modal-close')?.click();
        return;
      }
      if (event.key === 'Tab' && transferModalRef.current) {
        const focusables = Array.from(
          transferModalRef.current.querySelectorAll<HTMLElement>(
            'button:not(:disabled), [href], input:not(:disabled), [tabindex]:not([tabindex="-1"])',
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
      cancelAnimationFrame(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      requestAnimationFrame(() => previousFocus?.focus());
    };
  }, [transferModalOpen]);

  useEffect(() => {
    let active = true;
    const unsubscribeAuth = subscribeToAuthEvents((event, nextSession) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY' && nextSession) {
        setRecoveryState('ready');
        setRecoveryError('');
        transitionSnapshotIdentity(snapshotTrackerRef.current, nextSession.user.id);
        sessionRef.current = nextSession;
        setSession(nextSession);
        if (window.location.search || window.location.hash) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        void activateAccount(nextSession, undefined, 'session_restore');
        return;
      }
      const current = sessionRef.current;
      const transition = resolveAuthStateTransition({
        event,
        currentUserId: current?.user.id ?? null,
        currentIsAnonymous: isAnonymousSession(current),
        nextUserId: nextSession?.user.id ?? null,
        nextIsAnonymous: isAnonymousSession(nextSession),
        currentTotalJaap: stateRef.current.totalJaap,
      });

      if (transition === 'recovery' && nextSession) {
        setRecoveryState('ready');
        setRecoveryError('');
        setSession(nextSession);
        if (window.location.search || window.location.hash) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        void activateAccount(nextSession, undefined, 'session_restore');
        return;
      }

      if (transition === 'preserve_anonymous_and_deactivate') {
        safeWriteStorage(STORAGE_KEY, JSON.stringify(stateRef.current));
        deactivateAccount(true);
        return;
      }

      if (transition === 'deactivate') {
        deactivateAccount();
        return;
      }

      if (transition === 'preserve_anonymous_and_activate' && nextSession) {
        if (hydratingAuthCountRef.current === 0 && Date.now() - interactiveAuthAtRef.current >= 15000 && current) {
          let rawQueue: unknown = [];
          try {
            const raw = localStorage.getItem(OFFLINE_JAAP_QUEUE_KEY);
            rawQueue = raw ? JSON.parse(raw) : [];
          } catch { rawQueue = []; }
          const pkg = buildPendingGuestTransfer({
            sourceUserId: current.user.id,
            sourceKind: 'anonymous_cloud',
            snapshot: stateRef.current,
            queuedBatches: exportQueuedBatchesForTransfer(rawQueue, current.user.id),
            migrationId: crypto.randomUUID(),
          });
          if (pkg) safeWriteStorage(PENDING_GUEST_TRANSFER_KEY, JSON.stringify(pkg));
        }
        if (hydratingAuthCountRef.current === 0 && Date.now() - interactiveAuthAtRef.current >= 15000) {
          setAuthError('');
          void activateAccount(nextSession, undefined, 'session_restore');
        }
        return;
      }

      if (transition === 'activate' && nextSession) {
        if (hydratingAuthCountRef.current === 0 && Date.now() - interactiveAuthAtRef.current >= 15000) {
          setAuthError('');
          void activateAccount(nextSession, undefined, 'session_restore');
        }
        return;
      }

      if (transition === 'refresh_current' && nextSession) {
        sessionRef.current = nextSession;
        setSession(nextSession);
        const reqCtx = beginCloudSnapshotRequest(snapshotTrackerRef.current, nextSession.user.id);
        void loadCloudJaapStats(nextSession)
          .then((cloud) => applyCloudSnapshot(nextSession, cloud, reqCtx))
          .catch(() => undefined);
      }
    });

    async function initialize() {
      try {
        setMountedTodayKey(localDateKey());
        setMountedYear(new Date().getFullYear());
        setIsOnline(navigator.onLine);
        const callbackInfo = parseAuthCallbackState(window.location.search, window.location.hash);
        const queued = localStorage.getItem(OFFLINE_JAAP_QUEUE_KEY);
        let safeQueued: ReturnType<typeof sanitizeOfflineQueue> = [];
        try { safeQueued = sanitizeOfflineQueue(queued ? JSON.parse(queued) : []); } catch { localStorage.removeItem(OFFLINE_JAAP_QUEUE_KEY); }
        setPendingOfflineJaap(countPendingOfflineJaap(safeQueued));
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
          hydratingAuthCountRef.current += 1;
          try {
            let callbackFailed = false;
            let callbackRuntimeError: unknown = null;
            const callbackSession = await consumeOAuthCallbackAsync().catch((err) => {
              callbackFailed = true;
              callbackRuntimeError = err;
              return null;
            });
            const currentSession = callbackSession || await getValidSession().catch(() => null);

            if (active && callbackInfo.hasAuthParams) {
              window.history.replaceState({}, document.title, window.location.pathname);
            }

            if (active && (callbackInfo.hasError || callbackFailed) && !currentSession) {
              const callbackErrorMessage = toSafeAuthCallbackError({
                error: callbackInfo.error,
                errorDescription: callbackInfo.errorDescription,
                runtimeError: callbackRuntimeError,
                fallback: 'Could not complete sign-in. Please try again.',
              });
              if (callbackInfo.isRecoveryHint || callbackInfo.hasTokenHash) {
                setRecoveryState('invalid');
                setRecoveryError(callbackErrorMessage);
              } else {
                setAuthError(callbackErrorMessage);
              }
            } else if (active && !callbackInfo.hasError && callbackInfo.isRecoveryHint) {
              if (currentSession) {
                setRecoveryState('ready');
                setRecoveryError('');
                setAuthError('');
              } else {
                setRecoveryState('invalid');
                setRecoveryError('');
              }
            }

            if (active && currentSession) {
              setAuthError('');
              let cachedSnapshot: JaapState | null = null;
              try {
                const cached = localStorage.getItem(CLOUD_OFFLINE_SNAPSHOT_KEY);
                const parsed = cached ? JSON.parse(cached) : null;
                if (parsed?.userId === currentSession.user.id && parsed?.state) {
                  cachedSnapshot = sanitizeJaapState(parsed.state);
                  lastKnownCloudByUserRef.current.set(currentSession.user.id, cachedSnapshot);
                  setLastKnownCloudState(cachedSnapshot);
                  setState(cachedSnapshot);
                  setPersonalStatus('ready');
                } else {
                  setPersonalStatus('loading');
                }
              } catch {
                setPersonalStatus('loading');
              }
              setSession(currentSession);
              let rawPendingTransfer: unknown = null;
              try {
                const pendingRaw = localStorage.getItem(PENDING_GUEST_TRANSFER_KEY);
                rawPendingTransfer = pendingRaw ? JSON.parse(pendingRaw) : null;
              } catch {
                rawPendingTransfer = null;
              }
              const activationTrigger = resolveInitialActivationTrigger({
                callbackInfo,
                callbackSession,
                currentSession,
                rawPendingTransfer,
              });
              await activateAccount(currentSession, guestState, activationTrigger);
            }
          } finally {
            hydratingAuthCountRef.current = Math.max(0, hydratingAuthCountRef.current - 1);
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
    try {
      if (ready && !session) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch { /* Ignore quota errors. */ }
  }, [state, ready, session]);

  useEffect(() => { if (ready) safeWriteStorage('mrj-language', language); document.documentElement.lang = language; }, [language, ready]);
  useEffect(() => { if (ready) safeWriteStorage('mrj-sound', String(sound)); }, [sound, ready]);

  const applyCloudSnapshot = useCallback((
    activeSession: RamJyotiSession,
    cloud: Awaited<ReturnType<typeof loadCloudJaapStats>>,
    requestContext: { userId: string; epoch: number } | null = null,
  ) => {
    if (!commitCloudSnapshot(snapshotTrackerRef.current, {
      userId: activeSession.user.id,
      epoch: requestContext?.epoch ?? snapshotTrackerRef.current.authEpoch,
      nextVersion: cloud.sync_version,
    })) {
      return false;
    }
    const nextState: JaapState = {
      totalJaap: cloud.total_jaap,
      totalMala: cloud.total_mala,
      totalJyoti: cloud.total_jyoti,
      currentMalaCount: cloud.current_mala_count,
      dailyCounts: cloud.dailyCounts,
      lastUpdated: cloud.last_synced_at ?? new Date().toISOString(),
    };
    lastKnownCloudByUserRef.current.set(activeSession.user.id, nextState);
    setLastKnownCloudState(nextState);
    setPersonalStatus('ready');
    setState(nextState);
    return true;
  }, []);

  const syncOfflineJaapQueue = useCallback(async (activeSession: RamJyotiSession | null) => {
    if (!activeSession || !navigator.onLine) return;
    await withTabLock(`mrj-sync-lock-${activeSession.user.id}`, async () => {
      let queue = sanitizeOfflineQueue((() => {
        try {
          const raw = localStorage.getItem(OFFLINE_JAAP_QUEUE_KEY);
          return raw ? JSON.parse(raw) : [];
        } catch {
          return [];
        }
      })());
      const mine = queue.filter((item) => item.userId === activeSession.user.id);
      setPendingOfflineJaap(countPendingOfflineJaap(queue, activeSession.user.id));
      let syncedCount = 0;
      let droppedInvalidCount = 0;
      for (const item of mine) {
        queue = sealOfflineBatch(queue, item.requestId);
        safeWriteStorage(OFFLINE_JAAP_QUEUE_KEY, JSON.stringify(queue));
        try {
          await recordCloudJaapBatch(activeSession, {
            batchId: item.requestId,
            delta: item.delta ?? 1,
            jaapDate: item.jaapDate ?? null,
          });
          queue = removeQueuedJaap(queue, item.requestId);
          syncedCount += item.delta ?? 1;
          safeWriteStorage(OFFLINE_JAAP_QUEUE_KEY, JSON.stringify(queue));
          setPendingOfflineJaap(countPendingOfflineJaap(queue, activeSession.user.id));
        } catch (error) {
          if (isNonRetryableSyncError(error)) {
            let rejected: unknown[] = [];
            try {
              const rawRejected = localStorage.getItem(REJECTED_OFFLINE_JAAP_KEY);
              rejected = rawRejected ? JSON.parse(rawRejected) : [];
            } catch { rejected = []; }
            safeWriteStorage(
              REJECTED_OFFLINE_JAAP_KEY,
              JSON.stringify([
                ...(Array.isArray(rejected) ? rejected.slice(-49) : []),
                { ...item, rejectedAt: new Date().toISOString() },
              ]),
            );
            queue = removeQueuedJaap(queue, item.requestId);
            droppedInvalidCount += 1;
            safeWriteStorage(OFFLINE_JAAP_QUEUE_KEY, JSON.stringify(queue));
            setPendingOfflineJaap(countPendingOfflineJaap(queue, activeSession.user.id));
            continue;
          }
          // Keep transient/network failures sealed for an idempotent retry.
          break;
        }
      }
      if (droppedInvalidCount > 0) {
        setAccountMessage(
          language === 'gu'
            ? 'કેટલીક જૂની અમાન્ય offline નોંધો અલગ રાખી બાકીના જાપ sync કરવામાં આવ્યા છે.'
            : language === 'hi'
              ? 'कुछ पुरानी अमान्य ऑफलाइन प्रविष्टियाँ अलग कर दी गईं ताकि नए जाप सुरक्षित सिंक हो सकें।'
              : 'Some expired offline entries could not be synced and were quarantined so newer Jaap remain synced.',
        );
      }
      if (syncedCount > 0 && !queue.some((item) => item.userId === activeSession.user.id)) {
        try {
          const reqCtx = beginCloudSnapshotRequest(snapshotTrackerRef.current, activeSession.user.id);
          const cloud = await loadCloudJaapStats(activeSession);
          if (applyCloudSnapshot(activeSession, cloud, reqCtx)) {
            localStorage.removeItem(CLOUD_OFFLINE_SNAPSHOT_KEY);
            broadcastSyncEvent({ type: 'jaap_updated', userId: activeSession.user.id, syncVersion: cloud.sync_version });
          }
          void refreshGlobalTotals({ force: true });
        } catch { /* The queue is already durable; the next sync will refresh totals. */ }
      }
    });
  }, [applyCloudSnapshot, language, refreshGlobalTotals]);

  useEffect(() => {
    const refreshFromCloud = () => {
      if (!navigator.onLine) return;
      void refreshGlobalTotals({ force: false });
      const currentSession = sessionRef.current;
      if (!currentSession) return;
      const reqCtx = beginCloudSnapshotRequest(snapshotTrackerRef.current, currentSession.user.id);
      void loadCloudJaapStats(currentSession)
        .then((cloud) => applyCloudSnapshot(currentSession, cloud, reqCtx))
        .catch(() => {
          if (sessionRef.current?.user.id === currentSession.user.id) {
            setPersonalStatus('error');
          }
        });
    };
    const unsubscribeBroadcast = subscribeSyncEvents((payload) => {
      const currentSession = sessionRef.current;
      if (
        (payload.type === 'jaap_updated' || payload.type === 'transfer_completed') &&
        currentSession &&
        payload.userId === currentSession.user.id
      ) {
        if (payload.type === 'transfer_completed') {
          setPendingTransfer(null);
          setPendingGuestImport(null);
          setTransferModalOpen(false);
          setTransferAccountSnapshot(EMPTY_JAAP_STATE);
        }
        void refreshGlobalTotals({ force: payload.type === 'transfer_completed' });
        const reqCtx = beginCloudSnapshotRequest(snapshotTrackerRef.current, currentSession.user.id);
        void loadCloudJaapStats(currentSession)
          .then((cloud) => applyCloudSnapshot(currentSession, cloud, reqCtx))
          .catch(() => undefined);
      }
    });
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshFromCloud();
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === OFFLINE_JAAP_QUEUE_KEY) {
        try {
          const parsed = event.newValue ? JSON.parse(event.newValue) : [];
          setPendingOfflineJaap(countPendingOfflineJaap(parsed, sessionRef.current?.user.id));
        } catch {
          setPendingOfflineJaap(0);
        }
      } else if (event.key === PENDING_GUEST_TRANSFER_KEY && !event.newValue) {
        setPendingTransfer(null);
        setPendingGuestImport(null);
        setTransferModalOpen(false);
        setTransferAccountSnapshot(EMPTY_JAAP_STATE);
      } else if (event.key === STORAGE_KEY && !sessionRef.current && event.newValue) {
        try {
          setState(sanitizeJaapState(JSON.parse(event.newValue)));
        } catch { /* Ignore invalid storage payload. */ }
      }
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', refreshFromCloud);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      unsubscribeBroadcast();
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', refreshFromCloud);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [applyCloudSnapshot, refreshGlobalTotals]);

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
      localStorage.removeItem(REJECTED_OFFLINE_JAAP_KEY);
      localStorage.removeItem(LOCAL_SEED_MIGRATION_KEY);
      localStorage.removeItem(CLOUD_OFFLINE_SNAPSHOT_KEY);
      localStorage.removeItem(PENDING_GUEST_TRANSFER_KEY);
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(GUEST_IMPORT_DECISION_KEY_PREFIX)) localStorage.removeItem(key);
      }
      transitionSnapshotIdentity(snapshotTrackerRef.current, sessionRef.current?.user.id ?? null);
      lastKnownCloudByUserRef.current.clear();
      setLastKnownCloudState(null);
      setPersonalStatus('ready');
      setPendingGuestImport(null);
      setPendingTransfer(null);
      setTransferModalOpen(false);
      setPendingOfflineJaap(0);
      setState(EMPTY_JAAP_STATE);
      void refreshGlobalTotals({ force: true });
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
  }, [session, refreshGlobalTotals]);

  useEffect(() => {
    if (!showComplete) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setShowComplete(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showComplete]);

  useEffect(() => {
    if (!transferModalOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusTimer = requestAnimationFrame(() => {
      const firstAction =
        transferModalRef.current?.querySelector<HTMLElement>('button.button-primary:not(:disabled)') ??
        transferModalRef.current?.querySelector<HTMLElement>('button:not(:disabled)');
      firstAction?.focus();
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        transferModalRef.current?.querySelector<HTMLButtonElement>('button.modal-close')?.click();
        return;
      }
      if (event.key === 'Tab' && transferModalRef.current) {
        const focusables = Array.from(
          transferModalRef.current.querySelectorAll<HTMLElement>(
            'button:not(:disabled), [href], input:not(:disabled), [tabindex]:not([tabindex="-1"])',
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
      cancelAnimationFrame(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      requestAnimationFrame(() => previousFocus?.focus());
    };
  }, [transferModalOpen]);

  useEffect(() => {
    void Promise.resolve().then(() => refreshGlobalTotals({ force: true }));
  }, [refreshGlobalTotals]);

  function readSavedGuestImportDecision(userId: string) {
    try {
      const raw = localStorage.getItem(getGuestImportDecisionKey(userId));
      return raw ? sanitizeGuestImportDecision(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  }

  function readPendingGuestTransfer(fallbackLocalSnapshot?: JaapState): PendingGuestTransfer | null {
    try {
      const raw = localStorage.getItem(PENDING_GUEST_TRANSFER_KEY);
      if (raw) {
        const parsed = sanitizePendingGuestTransfer(JSON.parse(raw));
        if (parsed) return parsed;
      }
    } catch {
      /* Fall back cleanly to local guest snapshot if transfer JSON is corrupt. */
    }
    const candidate = fallbackLocalSnapshot ?? (() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? sanitizeJaapState(JSON.parse(raw)) : EMPTY_JAAP_STATE;
      } catch {
        return EMPTY_JAAP_STATE;
      }
    })();
    if (candidate.totalJaap <= 0) return null;
    return buildPendingGuestTransfer({
      sourceKind: 'local_guest',
      snapshot: candidate,
      migrationId: crypto.randomUUID(),
    });
  }

  const captureGuestTransferBeforeAuthSwitch = useCallback(async () => {
    interactiveAuthAtRef.current = Date.now();
    const currentSession = sessionRef.current;
    // Never export a registered user's stats into guest transfer storage.
    if (isRegisteredSession(currentSession)) return;

    if (currentSession && isAnonymousSession(currentSession)) {
      if (navigator.onLine) {
        await syncOfflineJaapQueue(currentSession).catch(() => undefined);
      }
      let rawQueue: unknown = [];
      try {
        const raw = localStorage.getItem(OFFLINE_JAAP_QUEUE_KEY);
        rawQueue = raw ? JSON.parse(raw) : [];
      } catch { rawQueue = []; }
      const queuedBatches = exportQueuedBatchesForTransfer(rawQueue, currentSession.user.id);
      const pkg = buildPendingGuestTransfer({
        sourceUserId: currentSession.user.id,
        sourceKind: 'anonymous_cloud',
        snapshot: stateRef.current,
        queuedBatches,
        migrationId: crypto.randomUUID(),
      });
      if (pkg) {
        safeWriteStorage(PENDING_GUEST_TRANSFER_KEY, JSON.stringify(pkg));
      }
      return;
    }

    const pkg = buildPendingGuestTransfer({
      sourceKind: 'local_guest',
      snapshot: stateRef.current,
      migrationId: crypto.randomUUID(),
    });
    if (pkg) {
      safeWriteStorage(PENDING_GUEST_TRANSFER_KEY, JSON.stringify(pkg));
    }
  }, [syncOfflineJaapQueue]);

  async function executeGuestTransfer(
    activeSession: RamJyotiSession,
    transferPkg: PendingGuestTransfer,
    strategy: 'merge' | 'keep_account',
    existingDecision: ReturnType<typeof sanitizeGuestImportDecision>,
  ) {
    await withTabLock(`mrj-import-lock-${activeSession.user.id}`, async () => {
      const fingerprint = createGuestSnapshotFingerprint(transferPkg.snapshot);
      const migrationId =
        existingDecision?.fingerprint === fingerprint && existingDecision.migrationId
          ? existingDecision.migrationId
          : transferPkg.migrationId;

      // Persist deterministic migrationId before calling the RPC so retries
      // never generate a second migration UUID.
      safeWriteStorage(getGuestImportDecisionKey(activeSession.user.id), JSON.stringify({
        status: existingDecision?.status ?? 'dismissed',
        fingerprint,
        migrationId,
        updatedAt: new Date().toISOString(),
      }));

      await transferGuestJaapToAccount(activeSession, {
        migrationId,
        sourceUserId: transferPkg.sourceUserId,
        snapshot: transferPkg.snapshot,
        strategy,
        offlineBatches: transferPkg.queuedBatches ?? [],
      });

      safeWriteStorage(getGuestImportDecisionKey(activeSession.user.id), JSON.stringify({
        status: strategy === 'keep_account' ? 'kept_account' : 'imported',
        fingerprint,
        migrationId,
        updatedAt: new Date().toISOString(),
      }));
      safeWriteStorage(`${MIGRATION_KEY}:${activeSession.user.id}`, 'done');
      if (transferPkg.sourceUserId) {
        try {
          const rawQueue = localStorage.getItem(OFFLINE_JAAP_QUEUE_KEY);
          const cleaned = removeQueuedJaapForUser(rawQueue ? JSON.parse(rawQueue) : [], transferPkg.sourceUserId);
          safeWriteStorage(OFFLINE_JAAP_QUEUE_KEY, JSON.stringify(cleaned));
          setPendingOfflineJaap(countPendingOfflineJaap(cleaned, activeSession.user.id));
        } catch { /* Preserve queue if parse fails. */ }
      }
      if (strategy === 'merge') {
        localStorage.removeItem(PENDING_GUEST_TRANSFER_KEY);
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.removeItem(PENDING_GUEST_TRANSFER_KEY);
        if (transferPkg.snapshot.totalJaap > 0) {
          safeWriteStorage(STORAGE_KEY, JSON.stringify(transferPkg.snapshot));
        }
      }
      setPendingGuestImport(null);
      setPendingTransfer(null);
      setTransferModalOpen(false);
    });
  }

  async function ensureGuestCloudSession(): Promise<RamJyotiSession | null> {
    if (softLaunch || !isSupabaseConfigured() || !isAnonymousAuthEnabled() || !navigator.onLine || anonBootstrapDisabledRef.current) return null;
    // If Turnstile CAPTCHA is active, silent background anonymous auth cannot complete a challenge;
    // keep guest counting safely in local storage without spamming failed signup requests.
    if (getTurnstileSiteKey()) return null;
    try {
      return await withTabLock('mrj-anon-bootstrap-lock', async () => {
        if (sessionRef.current) return sessionRef.current;

        const existing = await getValidSession().catch(() => null);
        if (existing) {
          if (snapshotTrackerRef.current.activeUserId !== existing.user.id) {
            transitionSnapshotIdentity(snapshotTrackerRef.current, existing.user.id);
          }
          sessionRef.current = existing;
          setSession(existing);
          const reqCtx = beginCloudSnapshotRequest(snapshotTrackerRef.current, existing.user.id);
          const existingCloud = await loadCloudJaapStats(existing).catch(() => null);
          if (existingCloud) applyCloudSnapshot(existing, existingCloud, reqCtx);
          return existing;
        }

        let guestSession: RamJyotiSession;
        try {
          guestSession = await signInAsGuestAnonymously();
        } catch (anonError) {
          const code = anonError && typeof anonError === 'object' && 'code' in anonError ? String(anonError.code ?? '') : '';
          const msg = anonError instanceof Error ? anonError.message : '';
          if (/anonymous.*disabled/i.test(code) || /anonymous.*disabled/i.test(msg)) {
            anonBootstrapDisabledRef.current = true;
          }
          return null;
        }
        transitionSnapshotIdentity(snapshotTrackerRef.current, guestSession.user.id);
        sessionRef.current = guestSession;
        setSession(guestSession);
        const rawLocal = localStorage.getItem(STORAGE_KEY);
        if (rawLocal) {
          const localSnap = sanitizeJaapState(JSON.parse(rawLocal));
          if (localSnap.totalJaap > 0) {
            const fingerprint = createGuestSnapshotFingerprint(localSnap);
            let migrationId = crypto.randomUUID();
            try {
              const savedSeed = localStorage.getItem(LOCAL_SEED_MIGRATION_KEY);
              const parsedSeed = savedSeed ? JSON.parse(savedSeed) : null;
              if (parsedSeed?.fingerprint === fingerprint && typeof parsedSeed?.migrationId === 'string') {
                migrationId = parsedSeed.migrationId;
              } else {
                safeWriteStorage(LOCAL_SEED_MIGRATION_KEY, JSON.stringify({ fingerprint, migrationId }));
              }
            } catch {
              safeWriteStorage(LOCAL_SEED_MIGRATION_KEY, JSON.stringify({ fingerprint, migrationId }));
            }
            try {
              await importGuestSnapshot(guestSession, migrationId, localSnap);
              localStorage.removeItem(STORAGE_KEY);
              localStorage.removeItem(LOCAL_SEED_MIGRATION_KEY);
            } catch {
              /* Local snapshot stays intact in STORAGE_KEY if initial guest seed fails. */
            }
          }
        }
        const refreshCtx = beginCloudSnapshotRequest(snapshotTrackerRef.current, guestSession.user.id);
        const refreshed = await loadCloudJaapStats(guestSession).catch(() => null);
        if (refreshed) applyCloudSnapshot(guestSession, refreshed, refreshCtx);
        return guestSession;
      });
    } catch {
      return null;
    }
  }

  async function activateAccount(nextSession: RamJyotiSession, guestSnapshot?: JaapState, trigger: GuestImportTrigger = 'interactive_sign_in') {
    const switchingIdentity = snapshotTrackerRef.current.activeUserId !== nextSession.user.id;
    let knownForUser = lastKnownCloudByUserRef.current.get(nextSession.user.id) ?? null;
    if (switchingIdentity) {
      transitionSnapshotIdentity(snapshotTrackerRef.current, nextSession.user.id);
      setPendingTransfer(null);
      setPendingGuestImport(null);
      setTransferModalOpen(false);
      setTransferAccountSnapshot(EMPTY_JAAP_STATE);
      let cachedForUser: JaapState | null = knownForUser;
      try {
        const cached = localStorage.getItem(CLOUD_OFFLINE_SNAPSHOT_KEY);
        const parsed = cached ? JSON.parse(cached) : null;
        if (parsed?.userId === nextSession.user.id && parsed?.state) {
          cachedForUser = sanitizeJaapState(parsed.state);
        }
      } catch { /* Ignore invalid offline snapshot cache. */ }
      if (cachedForUser) {
        knownForUser = cachedForUser;
        lastKnownCloudByUserRef.current.set(nextSession.user.id, cachedForUser);
        setLastKnownCloudState(cachedForUser);
        setState(cachedForUser);
        setPersonalStatus('ready');
      } else {
        setLastKnownCloudState(null);
        setState(EMPTY_JAAP_STATE);
        setPersonalStatus('loading');
      }
    } else if (!knownForUser) {
      setPersonalStatus('loading');
    }
    sessionRef.current = nextSession;
    setSession(nextSession);
    setCloudBusy(true);
    setAccountMessage('');
    const reqCtx = beginCloudSnapshotRequest(snapshotTrackerRef.current, nextSession.user.id);
    try {
      const cloud = await loadCloudJaapStats(nextSession);
      if (
        snapshotTrackerRef.current.activeUserId !== nextSession.user.id ||
        (reqCtx && snapshotTrackerRef.current.authEpoch !== reqCtx.epoch)
      ) {
        return;
      }
      applyCloudSnapshot(nextSession, cloud, reqCtx);

      if (isRegisteredSession(nextSession)) {
        const accountSnap: JaapState = {
          totalJaap: cloud.total_jaap,
          totalMala: cloud.total_mala,
          totalJyoti: cloud.total_jyoti,
          currentMalaCount: cloud.current_mala_count,
          dailyCounts: cloud.dailyCounts,
          lastUpdated: cloud.last_synced_at,
        };
        const candidateTransfer = readPendingGuestTransfer(guestSnapshot);
        const safeTransfer =
          candidateTransfer && candidateTransfer.sourceUserId !== nextSession.user.id
            ? candidateTransfer
            : null;
        if (safeTransfer) {
          const decision = readSavedGuestImportDecision(nextSession.user.id);
          const legacyDone = Boolean(localStorage.getItem(`${MIGRATION_KEY}:${nextSession.user.id}`));
          const effectiveDecision = decision ?? (legacyDone
            ? { status: 'imported' as const, fingerprint: 'legacy-imported', updatedAt: new Date(0).toISOString() }
            : null);
          const conflictAction = resolveGuestTransferConflict({
            guestSnapshot: safeTransfer.snapshot,
            accountSnapshot: accountSnap,
            decision: effectiveDecision,
            trigger,
          });
          if (conflictAction === 'conflict_prompt' || conflictAction === 'prompt') {
            setPendingTransfer(safeTransfer);
            setPendingGuestImport(safeTransfer.snapshot);
            setTransferAccountSnapshot(accountSnap);
            setTransferModalOpen(true);
          } else if (conflictAction === 'conflict_manual' || conflictAction === 'manual_only') {
            setPendingTransfer(safeTransfer);
            setPendingGuestImport(safeTransfer.snapshot);
            setTransferAccountSnapshot(accountSnap);
            setTransferModalOpen(false);
          } else {
            localStorage.removeItem(PENDING_GUEST_TRANSFER_KEY);
            setPendingTransfer(null);
            setPendingGuestImport(null);
            setTransferModalOpen(false);
          }
        } else {
          setPendingTransfer(null);
          setPendingGuestImport(null);
          setTransferModalOpen(false);
        }
      } else {
        setPendingTransfer(null);
        setPendingGuestImport(null);
        setTransferModalOpen(false);
      }

      setSession(nextSession);
      await syncOfflineJaapQueue(nextSession);
      void refreshGlobalTotals({ force: false });
      setAccountMessage('');
    } catch (error) {
      if (isRegisteredSession(nextSession)) {
        const candidateTransfer = readPendingGuestTransfer(guestSnapshot);
        const safeTransfer =
          candidateTransfer && candidateTransfer.sourceUserId !== nextSession.user.id
            ? candidateTransfer
            : null;
        if (safeTransfer) {
          setPendingTransfer(safeTransfer);
          setPendingGuestImport(safeTransfer.snapshot);
        }
      }
      if (snapshotTrackerRef.current.activeUserId === nextSession.user.id) {
        setPersonalStatus('error');
      }
      setTransferModalOpen(false);
      setAccountMessage(toSafeUserError(error, 'Could not load your saved Jaap history.'));
      setSession(nextSession);
    } finally { setCloudBusy(false); }
  }

  async function resolveTransferDecision(choice: 'merge' | 'keep_account' | 'later') {
    if (!session || !isRegisteredSession(session) || cloudBusy) return;
    const transferPkg = pendingTransfer ?? readPendingGuestTransfer(pendingGuestImport ?? undefined);
    if (!transferPkg) {
      setTransferModalOpen(false);
      setPendingTransfer(null);
      setPendingGuestImport(null);
      return;
    }

    const decision = readSavedGuestImportDecision(session.user.id);
    if (choice === 'later') {
      safeWriteStorage(PENDING_GUEST_TRANSFER_KEY, JSON.stringify(transferPkg));
      safeWriteStorage(getGuestImportDecisionKey(session.user.id), JSON.stringify({
        status: 'dismissed',
        fingerprint: createGuestSnapshotFingerprint(transferPkg.snapshot),
        migrationId: transferPkg.migrationId,
        updatedAt: new Date().toISOString(),
      }));
      setTransferModalOpen(false);
      setPendingTransfer(transferPkg);
      setPendingGuestImport(transferPkg.snapshot);
      return;
    }

    setCloudBusy(true);
    setAccountMessage('');
    try {
      const activeSession = await getValidSession();
      if (!activeSession || !isRegisteredSession(activeSession)) {
        throw new Error('Your session expired. Please sign in again.');
      }
      await executeGuestTransfer(activeSession, transferPkg, choice, decision);
      const reqCtx = beginCloudSnapshotRequest(snapshotTrackerRef.current, activeSession.user.id);
      const cloud = await loadCloudJaapStats(activeSession);
      applyCloudSnapshot(activeSession, cloud, reqCtx);
      broadcastSyncEvent({ type: 'transfer_completed', userId: activeSession.user.id, syncVersion: cloud.sync_version });
      broadcastSyncEvent({ type: 'jaap_updated', userId: activeSession.user.id, syncVersion: cloud.sync_version });
      if (choice === 'merge') {
        void refreshGlobalTotals({ force: true });
      }
      setAccountMessage(
        choice === 'keep_account'
          ? (language === 'gu' ? 'તમારા એકાઉન્ટનો મૂળ ડેટા સુરક્ષિત રાખવામાં આવ્યો છે.' : language === 'hi' ? 'आपके खाते का मौजूदा डेटा सुरक्षित रखा गया है।' : 'Your existing account Jaap progress has been kept unchanged.')
          : (language === 'gu' ? 'સાચવેલા ગેસ્ટ જાપ તમારા એકાઉન્ટમાં ઉમેરાઈ ગયા છે.' : language === 'hi' ? 'सहेजे गए अतिथि जाप आपके खाते में जुड़ गए हैं।' : 'Saved guest Jaap have been transferred into your account.'),
      );
    } catch (error) {
      setAccountMessage(toSafeUserError(error, 'Could not complete guest Jaap transfer.'));
    } finally {
      setCloudBusy(false);
    }
  }

  async function manualImportSavedGuestJaap() {
    if (!session || !isRegisteredSession(session) || cloudBusy) return;
    const transferPkg = pendingTransfer ?? readPendingGuestTransfer(pendingGuestImport ?? undefined);
    if (!transferPkg || transferPkg.snapshot.totalJaap <= 0) {
      setPendingGuestImport(null);
      setPendingTransfer(null);
      return;
    }
    const decision = readSavedGuestImportDecision(session.user.id);
    const action = resolveGuestImportAction({ snapshot: transferPkg.snapshot, decision, trigger: 'manual_import' });
    if (action !== 'import_now') {
      setPendingGuestImport(null);
      setPendingTransfer(null);
      return;
    }
    setPendingTransfer(transferPkg);
    setPendingGuestImport(transferPkg.snapshot);
    setTransferAccountSnapshot(state);
    setTransferModalOpen(true);
  }

  function deactivateAccount(preserveLocalGuest = false) {
    transitionSnapshotIdentity(snapshotTrackerRef.current, null);
    sessionRef.current = null;
    setSession(null);
    setLastKnownCloudState(null);
    setPersonalStatus('ready');
    setPendingGuestImport(null);
    setPendingTransfer(null);
    setTransferModalOpen(false);
    setPendingOfflineJaap(0);
    setAccountMessage('');
    try {
      if (preserveLocalGuest) {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) setState(sanitizeJaapState(JSON.parse(saved)));
        return;
      }
      const saved = localStorage.getItem(STORAGE_KEY);
      setState(saved ? sanitizeJaapState(JSON.parse(saved)) : EMPTY_JAAP_STATE);
    } catch { if (!preserveLocalGuest) setState(EMPTY_JAAP_STATE); }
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
      const beadOsc = ctx.createOscillator();
      const beadGain = ctx.createGain();
      beadOsc.type = 'triangle';
      beadOsc.frequency.setValueAtTime(340, ctx.currentTime);
      beadOsc.frequency.exponentialRampToValueAtTime(145, ctx.currentTime + 0.045);
      beadGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      beadGain.gain.exponentialRampToValueAtTime(0.04, ctx.currentTime + 0.005);
      beadGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.055);
      beadOsc.connect(beadGain);
      beadGain.connect(ctx.destination);
      beadOsc.start();
      beadOsc.stop(ctx.currentTime + 0.06);

      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'sine'; oscillator.frequency.value = 528;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.025, ctx.currentTime + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.26);
      oscillator.connect(gain); gain.connect(ctx.destination); oscillator.start(); oscillator.stop(ctx.currentTime + 0.28);
      oscillator.onended = () => void ctx.close();
    } catch { /* Audio is optional; counting must always work. */ }
  }

  async function chant() {
    const tapNow = Date.now();
    if (
      chantInFlightRef.current ||
      !shouldAcceptBeadTap({
        lastTapAt: lastChantTapAtRef.current,
        now: tapNow,
        busy: cloudBusy,
        ready,
      })
    ) {
      return;
    }
    chantInFlightRef.current = true;
    lastChantTapAtRef.current = tapNow;
    try {
      let targetSession = session;
      if (!targetSession && !softLaunch && isSupabaseConfigured() && isAnonymousAuthEnabled() && navigator.onLine) {
        setCloudBusy(true);
        targetSession = await ensureGuestCloudSession();
        setCloudBusy(false);
      }
      if (targetSession) {
        setCloudBusy(true);
        const batchId = crypto.randomUUID();
        const todayKey = localDateKey();
        try {
          const activeSession = await getValidSession();
          if (!activeSession) throw new Error('Your session expired. Please sign in again.');
          if (snapshotTrackerRef.current.activeUserId !== activeSession.user.id) {
            transitionSnapshotIdentity(snapshotTrackerRef.current, activeSession.user.id);
          }
          sessionRef.current = activeSession;
          setSession(activeSession);
          const reqCtx = beginCloudSnapshotRequest(snapshotTrackerRef.current, activeSession.user.id);
          const result = await recordCloudJaapBatch(activeSession, { batchId, delta: 1, jaapDate: todayKey });
          if (!commitCloudSnapshot(snapshotTrackerRef.current, {
            userId: activeSession.user.id,
            epoch: reqCtx?.epoch,
            nextVersion: result.sync_version ?? null,
          })) {
            return;
          }
          const next = addOneJaap(stateRef.current);
          const syncedDailyCounts = { ...next.dailyCounts };
          if (result.jaap_date && typeof result.target_date_jaap === 'number') {
            syncedDailyCounts[result.jaap_date] = result.target_date_jaap;
          }
          if (result.today_date && typeof result.today_jaap === 'number') {
            syncedDailyCounts[result.today_date] = result.today_jaap;
          }
          const syncedState: JaapState = {
            ...next,
            totalJaap: result.total_jaap,
            totalMala: result.total_mala,
            totalJyoti: result.total_jyoti,
            currentMalaCount: result.current_mala_count,
            dailyCounts: syncedDailyCounts,
            lastUpdated: result.last_synced_at ?? next.lastUpdated,
          };
          stateRef.current = syncedState;
          lastKnownCloudByUserRef.current.set(activeSession.user.id, syncedState);
          setLastKnownCloudState(syncedState);
          setPersonalStatus('ready');
          setState(syncedState);
          broadcastSyncEvent({ type: 'jaap_updated', userId: activeSession.user.id, syncVersion: result.sync_version ?? null });
          if (result.mala_completed) setShowComplete(true);
          if (!result.duplicate) {
            void refreshGlobalTotals({ force: true });
          }
          playSoftTone();
          if ('vibrate' in navigator) navigator.vibrate?.(18);
        } catch (error) {
          const networkFailure = isNetworkFailureError(error);
          if (networkFailure && targetSession) {
            const raw = localStorage.getItem(OFFLINE_JAAP_QUEUE_KEY);
            let existingQueue: unknown = [];
            try { existingQueue = raw ? JSON.parse(raw) : []; } catch { existingQueue = []; }
            const queue = enqueueCompactOfflineJaap(existingQueue, {
              requestId: batchId,
              userId: targetSession.user.id,
              jaapDate: todayKey,
              createdAt: new Date().toISOString(),
            });
            const pendingTotal = countPendingOfflineJaap(queue, targetSession.user.id);
            if (!safeWriteStorage(OFFLINE_JAAP_QUEUE_KEY, JSON.stringify(queue))) {
              setAccountMessage(language === 'gu' ? 'ડિવાઇસ સ્ટોરેજ ભરાઈ ગયું છે.' : language === 'hi' ? 'डिवाइस स्टोरेज भर गया है। कृपया स्थान खाली करें।' : 'Device storage is full. Please free space before queuing more offline Jaap.');
              return;
            }
            setPendingOfflineJaap(pendingTotal);
            const baseline = stateRef.current;
            const next = addOneJaap(baseline);
            safeWriteStorage(CLOUD_OFFLINE_SNAPSHOT_KEY, JSON.stringify({ userId: targetSession.user.id, state: next }));
            stateRef.current = next;
            lastKnownCloudByUserRef.current.set(targetSession.user.id, next);
            setLastKnownCloudState(next);
            setPersonalStatus('ready');
            setState(next);
            if (next.totalMala > baseline.totalMala) setShowComplete(true);
            playSoftTone();
            if ('vibrate' in navigator) navigator.vibrate?.(18);
            setAccountMessage(language === 'gu' ? 'જાપ આ ડિવાઇસમાં Queue થયો છે. Internet મળતાં Sync થશે.' : language === 'hi' ? 'जाप इस डिवाइस की कतार में सुरक्षित है। इंटरनेट मिलने पर सिंक होगा।' : 'Jaap is queued on this device and will sync when you are online.');
          } else setAccountMessage(toSafeUserError(error, 'Jaap could not be saved. Please try again.'));
        } finally { setCloudBusy(false); }
        return;
      }
      const baseline = stateRef.current;
      const next = addOneJaap(baseline);
      stateRef.current = next;
      setState(next);
      playSoftTone();
      if (next.totalMala > baseline.totalMala) setShowComplete(true);
      if ('vibrate' in navigator) navigator.vibrate?.(18);
    } finally {
      chantInFlightRef.current = false;
    }
  }

  async function resetCurrentMala() {
    if (cloudBusy || !window.confirm(t.resetConfirm)) return;
    if (session) {
      setCloudBusy(true);
      try {
        const activeSession = await getValidSession();
        if (!activeSession) throw new Error('Your session expired. Please sign in again.');
        const reqCtx = beginCloudSnapshotRequest(snapshotTrackerRef.current, activeSession.user.id);
        const result = await resetCloudCurrentMala(activeSession);
        if (!commitCloudSnapshot(snapshotTrackerRef.current, {
          userId: activeSession.user.id,
          epoch: reqCtx?.epoch,
          nextVersion: result.sync_version ?? null,
        })) {
          return;
        }
        setState((current) => ({ ...current, totalJaap: result.total_jaap, totalMala: result.total_mala, totalJyoti: result.total_jyoti, currentMalaCount: result.current_mala_count, lastUpdated: result.last_synced_at ?? current.lastUpdated }));
        broadcastSyncEvent({ type: 'jaap_updated', userId: activeSession.user.id, syncVersion: result.sync_version ?? null });
      } catch (error) { setAccountMessage(toSafeUserError(error, 'Could not reset the current Mala.')); }
      finally { setCloudBusy(false); }
      return;
    }
    setState((current) => ({ ...current, currentMalaCount: 0 }));
  }

  const scrollTo = useCallback((id: string) => {
    setMobileMenu(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const globalView = useMemo(
    () =>
      resolveGlobalCounterView({
        status: globalStatus,
        totals: globalTotals,
        lastKnownTotals: lastKnownGlobalTotals,
        softLaunch,
      }),
    [globalStatus, globalTotals, lastKnownGlobalTotals, softLaunch],
  );

  const personalView = useMemo(
    () =>
      resolvePersonalCounterView({
        ready,
        status: session ? personalStatus : 'ready',
        state,
        lastKnownState: session ? lastKnownCloudState : null,
        isRegistered: Boolean(registeredSession),
        mountedTodayKey,
      }),
    [ready, session, personalStatus, state, lastKnownCloudState, registeredSession, mountedTodayKey],
  );

  const handleRetryGlobal = useCallback(() => {
    void refreshGlobalTotals({ force: true });
  }, [refreshGlobalTotals]);

  const handleRetryPersonal = useCallback(() => {
    const active = sessionRef.current;
    if (active) {
      void activateAccount(active, undefined, 'session_restore');
    }
  // activateAccount is keyed to the active session identity for explicit manual retries.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleScrollToJaap = useCallback(() => {
    scrollTo('jaap');
  }, [scrollTo]);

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
            session={registeredSession}
            guestCloudActive={isGuestCloud}
            onBeforeAuthSwitch={captureGuestTransferBeforeAuthSwitch}
            language={language}
            onAuthenticated={(next) => activateAccount(next, undefined, 'interactive_sign_in')}
            onSignedOut={deactivateAccount}
            recoveryState={recoveryState}
            recoveryError={recoveryError}
            onClearRecovery={() => { setRecoveryState('none'); setRecoveryError(''); }}
            authError={authError}
            onClearAuthError={() => setAuthError('')}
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
                fetchPriority="high"
                sizes="(max-width: 560px) 240px, (max-width: 900px) 300px, 360px"
                className="hero-portrait-img"
              />
            </div>
            <figcaption className="hero-portrait-caption">श्री नीम करोली बाबा महाराज जी</figcaption>
          </figure>
        </div>
        <div className="hero-bottom-ornament"><span /><Flower2 size={17} /><span /></div>
      </section>

      <DualJaapCounters
        language={language}
        isRegistered={Boolean(registeredSession)}
        isOnline={isOnline}
        pendingOfflineJaap={pendingOfflineJaap}
        globalView={globalView}
        personalView={personalView}
        onRetryGlobal={handleRetryGlobal}
        onRetryPersonal={handleRetryPersonal}
        onScrollToJaap={handleScrollToJaap}
      />

      <section className="stats-section" aria-label="Personal Jaap summary">
        <div className="stats-grid">
          <div className="stat-card"><span className="stat-icon"><Sun size={19} /></span><div><strong>{personalView.todayJaap !== null ? formatNumber(personalView.todayJaap, language) : '—'}</strong><small>{t.today}</small></div></div>
          <div className="stat-card"><span className="stat-icon"><Heart size={19} /></span><div><strong>{personalView.totalJaap !== null ? formatNumber(personalView.totalJaap, language) : '—'}</strong><small>{t.total}</small></div></div>
          <div className="stat-card"><span className="stat-icon"><Flower2 size={19} /></span><div><strong>{personalView.totalMala !== null ? formatNumber(personalView.totalMala, language) : '—'}</strong><small>{t.mala}</small></div></div>
          <div className="stat-card"><span className="stat-icon"><Flame size={19} /></span><div><strong>{personalView.totalJyoti !== null ? formatNumber(personalView.totalJyoti, language) : '—'}</strong><small>{t.jyoti}</small></div></div>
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
          {globalView.totalJaap !== null ? (
            <div className="global-stats-grid">
              <div className="global-stat"><Globe2 size={20} /><strong>{formatNumber(globalView.totalJaap, language)}</strong><span>{t.globalTotal}</span></div>
              <div className="global-stat"><Sun size={20} /><strong>{formatNumber(globalView.todayJaap ?? 0, language)}</strong><span>{t.globalToday}</span></div>
              <div className="global-stat"><Heart size={20} /><strong>{formatNumber(globalView.participants ?? 0, language)}</strong><span>{t.globalPeople}</span></div>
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
          <Mala3dExperience
            language={language}
            currentMalaCount={state.currentMalaCount}
            totalJaap={state.totalJaap}
            totalMala={state.totalMala}
            totalJyoti={state.totalJyoti}
            disabled={!ready}
            busy={cloudBusy}
            formatNumber={formatNumber}
            statusLine={
              <>
                <span className="live-dot" />
                {registeredSession
                  ? language === 'gu'
                    ? 'એકાઉન્ટ સાથે ક્લાઉડમાં સુરક્ષિત'
                    : language === 'hi'
                      ? 'खाते में सुरक्षित'
                      : 'Saved securely to your account'
                  : isGuestCloud
                    ? t.guestCloud
                    : t.guest}
              </>
            }
            resetLabel={t.reset}
            onChantTap={() => void chant()}
            onResetMala={() => void resetCurrentMala()}
          >
            {registeredSession && pendingGuestImport && pendingGuestImport.totalJaap > 0 && (
              <button className="guest-import-action" onClick={() => void manualImportSavedGuestJaap()} disabled={cloudBusy}>
                {language === 'gu'
                  ? `${formatNumber(pendingGuestImport.totalJaap, language)} સાચવેલા ગેસ્ટ જાપ ઉમેરો`
                  : language === 'hi'
                    ? `${formatNumber(pendingGuestImport.totalJaap, language)} सहेजे गए अतिथि जाप जोड़ें`
                    : `Import ${formatNumber(pendingGuestImport.totalJaap, language)} saved guest Jaap`}
              </button>
            )}
            {session && (!isOnline || pendingOfflineJaap > 0) && <div className="offline-jaap-status" role="status"><span className={isOnline ? 'online-dot' : 'offline-dot'} />{language === 'gu' ? `${pendingOfflineJaap} જાપ Sync માટે બાકી · ${isOnline ? 'Online' : 'Offline'}` : language === 'hi' ? `${pendingOfflineJaap} जाप सिंक के लिए बाकी · ${isOnline ? 'ऑनलाइन' : 'ऑफलाइन'}` : `${pendingOfflineJaap} Jaap pending sync · ${isOnline ? 'Online' : 'Offline'}`}</div>}
          </Mala3dExperience>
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
            <div className="aside-card diya-card"><div className="diya-scene"><div className="diya-halo"><span className="diya-flame" /></div><div className="diya-bowl" /><div className="diya-reflection" /></div><div className="aside-card-copy"><span className="section-kicker">ONE MALA · ONE LIGHT</span><h3>{t.jyoti}</h3><p>{t.jyotiDesc}</p><div className="diya-count"><Flame size={16} />{formatNumber(state.totalJyoti, language)} <span>{t.illuminatedLabel}</span></div></div></div>
            <div className="aside-card practice-card"><div className="practice-icon"><Heart size={19} /></div><h3>{t.valuesTitle}</h3><p>{t.value1t}</p><p>{t.value2t}</p><p>{t.value3t}</p></div>
          </aside>
        </div>
      </section>

      <section className="section history-section" id="history">
        <div className="section-heading compact-heading"><span className="section-kicker">YOUR PERSONAL JOURNEY</span><h2>{t.history}</h2><p>{t.historyText}</p></div>
        <div className="history-card"><div className="history-title"><div><CalendarDays size={18} /><strong>{t.last7Days}</strong></div><span>{formatNumber(state.totalJaap, language)} {t.totalNaamLabel}</span></div><div className="week-chart">{recentDays.map((day) => <div className="chart-day" key={day.key}><div className="chart-bar-wrap"><div className="chart-bar" style={{ height: `${Math.max(day.count > 0 ? 7 : 2, (day.count / maxRecent) * 100)}%` }} title={`${day.count} Jaap`} /></div><small>{day.label}</small><b>{formatNumber(day.count, language)}</b></div>)}</div></div>
        <p className="privacy-note"><ShieldCheck size={14} />{registeredSession ? (language === 'gu' ? 'તમારો જાપ ઇતિહાસ તમારા એકાઉન્ટમાં સુરક્ષિત છે અને ફક્ત તમને જ દેખાય છે.' : language === 'hi' ? 'आपका जाप इतिहास आपके खाते में सुरक्षित है और केवल आपको दिखाई देता है।' : 'Your Jaap history is securely saved to your account and visible only to you.') : isGuestCloud ? (language === 'gu' ? 'ગેસ્ટ જાપ આ બ્રાઉઝર સેશન માટે ક્લાઉડમાં રહે છે; બ્રાઉઝર ડેટા ભૂંસાય તો તે પાછો નહીં મળે. કાયમી સુરક્ષા માટે સાઇન ઇન કરો.' : language === 'hi' ? 'अतिथि जाप इस ब्राउज़र सत्र के लिए क्लाउड में सहेजे गए हैं; ब्राउज़र डेटा हटने पर यह खो सकते हैं। स्थायी सुरक्षा के लिए लॉग इन करें।' : 'Guest Jaap are stored in this browser cloud session only and may not be recoverable if browser data is lost. Sign in to protect progress across devices.') : t.privacy}</p>
      </section>

      <section className="values-section" id="about"><div className="section section-inner"><div className="section-heading"><span className="section-kicker">THE HEART OF THIS SEVA</span><h2>{t.aboutTitle}</h2><p className="about-description">{t.aboutText}</p></div><div className="values-grid"><article className="value-card"><span><Sun /></span><h3>{t.value1}</h3><p>{t.value1t}</p></article><article className="value-card"><span><Heart /></span><h3>{t.value2}</h3><p>{t.value2t}</p></article><article className="value-card"><span><Leaf /></span><h3>{t.value3}</h3><p>{t.value3t}</p></article></div></div></section>

      <MaharajDarshan language={language} />
      <HanumanBhakti language={language} />

      <PhaseFourSeva language={language} jaapState={state} />
      <PhaseFiveTools language={language} session={registeredSession} jaapState={state} />
      <PhaseSixAdmin language={language} session={registeredSession} />
      <PhaseSevenLibrary language={language} />
      <PhaseEightJournal language={language} />
      <PhaseNineAudio language={language} />

      <section className="closing-section"><div className="closing-lamp"><Flame size={29} /></div><p className="closing-mantra">श्री राम जय राम जय जय राम</p><h2>{t.closingTitle}</h2><p>प्रेम करो · सेवा करो · राम नाम लो</p><button className="button button-light" onClick={() => scrollTo('jaap')}>{t.start}<span>↑</span></button></section>

      {accountMessage && <div className="account-alert" role="status"><ShieldCheck size={15} />{accountMessage}<button onClick={() => setAccountMessage('')} aria-label="Dismiss">×</button></div>}
      <footer className="site-footer">
        <a className="footer-brand" href="#home">
          <BrandLogo variant="footer" showTagline={true} />
        </a>
        <p>{t.footer}</p>
        <nav className="footer-links" aria-label="Legal and privacy">
          <Link href="/privacy">{t.privacyPolicy}</Link>
          <a href="#privacy-controls">{language === 'gu' ? 'ડેટા અને ગોપનીયતા નિયંત્રણ' : language === 'hi' ? 'डेटा और गोपनीयता नियंत्रण' : 'Data & Privacy Controls'}</a>
        </nav>
        <div className="footer-bottom"><span>© {mountedYear ?? 2026} Maharaj Ji Ram Jyoti · {t.made}</span><span>राम राम 🙏</span></div>
      </footer>

      {showComplete && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowComplete(false); }}><div className="completion-modal" role="dialog" aria-modal="true" aria-labelledby="complete-title"><button className="modal-close" onClick={() => setShowComplete(false)} aria-label={t.close}><X size={18} /></button><div className="completion-glow"><Flame size={54} /></div><span className="section-kicker">108 · MALA COMPLETED</span><h2 id="complete-title">{t.completeTitle}</h2><p>{t.completeText}</p><div className="completion-total"><span>{formatNumber(state.totalJyoti, language)}</span><small>{t.jyoti}</small></div><button className="button button-primary" onClick={() => setShowComplete(false)}>{t.continue}</button></div></div>}
      {transferModalOpen && registeredSession && pendingTransfer && (() => {
        const mergedPreview = computeMergedJaapPreview(transferAccountSnapshot, pendingTransfer.snapshot);
        const hasConflict = transferAccountSnapshot.totalJaap > 0;
        return (
          <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !cloudBusy) void resolveTransferDecision('later'); }}>
            <div ref={transferModalRef} className="transfer-modal" role="dialog" aria-modal="true" aria-labelledby="transfer-title">
              <button type="button" className="modal-close" onClick={() => void resolveTransferDecision('later')} aria-label={t.close}><X size={18} /></button>
              <span className="section-kicker">{hasConflict ? 'CONFLICT RESOLUTION' : 'GUEST JAAP TRANSFER'}</span>
              <h2 id="transfer-title">
                {hasConflict
                  ? (language === 'gu' ? 'ગેસ્ટ અને એકાઉન્ટ બંનેમાં જાપ પ્રગતિ છે' : language === 'hi' ? 'अतिथि और खाते दोनों में जाप प्रगति है' : 'Both guest and account hold Jaap progress')
                  : (language === 'gu' ? 'તમારા ગેસ્ટ જાપ એકાઉન્ટમાં ઉમેરો' : language === 'hi' ? 'अतिथि जाप अपने खाते में जोड़ें' : 'Transfer guest Jaap to your account')}
              </h2>
              <p className="transfer-modal-desc">
                {hasConflict
                  ? (language === 'gu'
                    ? 'તમારા ખાતાનો હાલનો ડેટા ક્યારેય આપમેળે ઓવરરાઇટ થશે નહીં. કયો વિકલ્પ પસંદ કરવો તે પસંદ કરો.'
                    : language === 'hi'
                      ? 'आपके खाते का मौजूदा डेटा कभी भी स्वतः ओवरराइट नहीं होगा। कृपया आगे बढ़ने का सुरक्षित विकल्प चुनें।'
                      : 'Your existing account progress is never overwritten silently. Choose how to proceed safely.')
                  : (language === 'gu'
                    ? 'આ બ્રાઉઝરમાં રહેલા ગેસ્ટ જાપને તમારા એકાઉન્ટમાં સુરક્ષિત રીતે જોડવા છે?'
                    : language === 'hi'
                      ? 'क्या इस ब्राउज़र में सहेजे गए अतिथि जाप को आपके खाते में सुरक्षित रूप से जोड़ना है?'
                      : 'Would you like to safely add the saved guest Jaap from this browser into your registered account?')}
              </p>
              <div className="transfer-compare-grid">
                <div className="transfer-box">
                  <small>{language === 'gu' ? 'ગેસ્ટ સેશન' : language === 'hi' ? 'अतिथि सत्र' : 'Guest session'}</small>
                  <strong>{formatNumber(pendingTransfer.snapshot.totalJaap, language)} Jaap</strong>
                  <span>{formatNumber(pendingTransfer.snapshot.totalMala, language)} Mala · {formatNumber(pendingTransfer.snapshot.currentMalaCount, language)}/108</span>
                </div>
                <div className="transfer-box">
                  <small>{language === 'gu' ? 'રજિસ્ટર્ડ એકાઉન્ટ' : language === 'hi' ? 'पंजीकृत खाता' : 'Registered account'}</small>
                  <strong>{formatNumber(transferAccountSnapshot.totalJaap, language)} Jaap</strong>
                  <span>{formatNumber(transferAccountSnapshot.totalMala, language)} Mala · {formatNumber(transferAccountSnapshot.currentMalaCount, language)}/108</span>
                </div>
              </div>
              <div className="transfer-preview-note">
                {language === 'gu'
                  ? `જોડ્યા પછી કુલ: ${formatNumber(mergedPreview.totalJaap, language)} જાપ · ${formatNumber(mergedPreview.totalMala, language)} માળા (${formatNumber(mergedPreview.currentMalaCount, language)}/108)`
                  : language === 'hi'
                    ? `जोड़ने पर कुल: ${formatNumber(mergedPreview.totalJaap, language)} जाप · ${formatNumber(mergedPreview.totalMala, language)} माला (${formatNumber(mergedPreview.currentMalaCount, language)}/108)`
                    : `Combined total: ${formatNumber(mergedPreview.totalJaap, language)} Jaap · ${formatNumber(mergedPreview.totalMala, language)} Mala (${formatNumber(mergedPreview.currentMalaCount, language)}/108)`}
              </div>
              <div className="transfer-actions">
                <button type="button" className="button button-primary" disabled={cloudBusy} onClick={() => void resolveTransferDecision('merge')}>
                  {hasConflict
                    ? (language === 'gu' ? 'બંને જોડો (સુરક્ષિત મર્જ)' : language === 'hi' ? 'दोनों जोड़ें (सुरक्षित विलय)' : 'Combine both (safe merge)')
                    : (language === 'gu' ? 'હા, એકાઉન્ટમાં ઉમેરો' : language === 'hi' ? 'हाँ, खाते में जोड़ें' : 'Transfer into account')}
                </button>
                {hasConflict && (
                  <button type="button" className="button button-secondary" disabled={cloudBusy} onClick={() => void resolveTransferDecision('keep_account')}>
                    {language === 'gu' ? 'ફક્ત એકાઉન્ટ ડેટા રાખો' : language === 'hi' ? 'केवल खाते का डेटा रखें' : 'Keep account data only'}
                  </button>
                )}
                <button type="button" className="text-action" disabled={cloudBusy} onClick={() => void resolveTransferDecision('later')}>
                  {language === 'gu' ? 'પછી નક્કી કરો (ગેસ્ટ ડેટા સાચવો)' : language === 'hi' ? 'बाद में तय करें (अतिथि डेटा सुरक्षित रखें)' : 'Decide later (preserve guest data)'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
      <div className="mobile-bottom-bar"><button onClick={() => scrollTo('jaap')}><Flame size={17} />{t.navJaap}</button><button onClick={() => scrollTo('history')}><History size={17} />{t.history}</button></div>
    </main>
  );
}
