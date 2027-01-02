'use client';

import { memo } from 'react';
import { Flame, Globe2, RefreshCw, ShieldCheck, UserRound } from 'lucide-react';
import { DUAL_COUNTER_COPY, formatIndianNumber } from '@/lib/dual-jaap-counters.js';

type Language = 'en' | 'hi' | 'gu';

type GlobalView = {
  kind: 'loading' | 'ready' | 'stale-error' | 'error' | 'not-configured' | 'soft-launch';
  totalJaap: number | null;
  totalMala: number | null;
  totalJyoti: number | null;
  todayJaap: number | null;
  participants: number | null;
  isStale: boolean;
};

type PersonalView = {
  kind: 'loading' | 'ready' | 'stale-error' | 'error';
  modeBadge: 'My Account Jaap' | 'Guest Personal Jaap';
  totalJaap: number | null;
  totalMala: number | null;
  totalJyoti: number | null;
  currentMalaCount: number | null;
  todayJaap: number | null;
  isStale: boolean;
};

type Props = {
  language: Language;
  isRegistered: boolean;
  isOnline: boolean;
  pendingOfflineJaap: number;
  globalView: GlobalView;
  personalView: PersonalView;
  onRetryGlobal: () => void;
  onRetryPersonal: () => void;
  onScrollToJaap: () => void;
};

const localizedCopy = {
  en: {
    sectionLabel: 'Global and personal Ram Naam Jaap statistics',
    scopeGlobal: 'Platform-Wide · Synced',
    loading: 'Loading verified total…',
    loadingPersonal: 'Loading your Jaap count…',
    retry: 'Retry',
    refresh: 'Refresh',
    staleGlobal: 'Showing last verified total · Refresh failed.',
    errorGlobal: 'Shared total is temporarily unavailable.',
    notConfiguredGlobal: 'Shared total activates when cloud connection is ready.',
    softLaunchGlobal: 'Community count is paused during soft launch verification.',
    errorPersonal: 'Could not load your saved cloud total.',
    stalePersonal: 'Showing last saved count · Could not refresh.',
    todayLabel: 'Today',
    devoteesLabel: 'Contributing accounts',
    malaLabel: 'Completed Mala',
    currentMalaLabel: 'Current Mala',
    globalPrivacy: 'Real server-backed aggregate from registered devotees. Guest local Jaap remains private on your device.',
    personalGuestHint: 'Saved privately on this device. Sign in optionally to sync or merge.',
    personalAccountHint: 'Synced privately to your authenticated account across devices.',
    offlinePending: (count: number, online: boolean) =>
      `${count} Jaap pending sync · ${online ? 'Syncing' : 'Offline'}`,
    chantCta: 'Continue Ram Naam Jaap',
  },
  hi: {
    sectionLabel: 'वैश्विक एवं व्यक्तिगत राम नाम जाप आँकड़े',
    scopeGlobal: 'संपूर्ण प्लेटफॉर्म · सर्वर आधारित',
    loading: 'प्रमाणित आँकड़े लोड हो रहे हैं…',
    loadingPersonal: 'आपका जाप विवरण लोड हो रहा है…',
    retry: 'पुनः प्रयास करें',
    refresh: 'रिफ्रेश',
    staleGlobal: 'अंतिम प्रमाणित कुल दिख रहा है · अभी रिफ्रेश नहीं हो सका।',
    errorGlobal: 'साझा कुल अभी अस्थायी रूप से उपलब्ध नहीं है।',
    notConfiguredGlobal: 'क्लाउड कनेक्शन तैयार होने पर साझा कुल सक्रिय होगा।',
    softLaunchGlobal: 'सॉफ्ट लॉन्च सत्यापन के दौरान सामुदायिक गणना रुकी हुई है।',
    errorPersonal: 'आपका सहेजा गया क्लाउड जाप लोड नहीं हो सका।',
    stalePersonal: 'अंतिम सहेजा गया आँकड़ा दिख रहा है · रिफ्रेश नहीं हो सका।',
    todayLabel: 'आज',
    devoteesLabel: 'योगदानकर्ता खाते',
    malaLabel: 'पूर्ण माला',
    currentMalaLabel: 'वर्तमान माला',
    globalPrivacy: 'पंजीकृत भक्तों के वास्तविक सर्वर रिकॉर्ड का सामूहिक योग। अतिथि जाप आपके डिवाइस पर निजी रहता है।',
    personalGuestHint: 'आपके इस डिवाइस पर निजी रूप से सहेजा गया। सिंक करने के लिए वैकल्पिक रूप से साइन इन करें।',
    personalAccountHint: 'आपके प्रमाणित खाते में सुरक्षित रूप से सिंक किया गया।',
    offlinePending: (count: number, online: boolean) =>
      `${count} जाप सिंक के लिए बाकी · ${online ? 'ऑनलाइन' : 'ऑफलाइन'}`,
    chantCta: 'राम नाम जाप आगे बढ़ाएँ',
  },
  gu: {
    sectionLabel: 'વૈશ્વિક અને વ્યક્તિગત રામ નામ જાપ આંકડા',
    scopeGlobal: 'સંપૂર્ણ પ્લેટફોર્મ · સર્વર આધારિત',
    loading: 'પ્રમાણિત કુલ લોડ થઈ રહ્યો છે…',
    loadingPersonal: 'તમારી જાપ ગણતરી લોડ થઈ રહી છે…',
    retry: 'ફરી પ્રયાસ કરો',
    refresh: 'રિફ્રેશ',
    staleGlobal: 'છેલ્લો પ્રમાણિત કુલ બતાવાય છે · રિફ્રેશ થઈ શક્યું નથી.',
    errorGlobal: 'સામૂહિક કુલ હાલ અસ્થાયી રૂપે ઉપલબ્ધ નથી.',
    notConfiguredGlobal: 'ક્લાઉડ જોડાણ તૈયાર થતાં સામૂહિક કુલ સક્રિય થશે.',
    softLaunchGlobal: 'સૉફ્ટ લૉન્ચ ચકાસણી દરમિયાન સામૂહિક ગણતરી બંધ છે.',
    errorPersonal: 'તમારો સાચવેલો ક્લાઉડ જાપ લોડ થઈ શક્યો નથી.',
    stalePersonal: 'છેલ્લો સાચવેલો આંકડો બતાવાય છે · રિફ્રેશ થઈ શક્યું નથી.',
    todayLabel: 'આજે',
    devoteesLabel: 'યોગદાન આપતા એકાઉન્ટ',
    malaLabel: 'પૂર્ણ માળા',
    currentMalaLabel: 'ચાલુ માળા',
    globalPrivacy: 'નોંધાયેલા ભક્તોના વાસ્તવિક સર્વર રેકોર્ડનો સંયુક્ત સરવાળો. ગેસ્ટ જાપ તમારા ડિવાઇસમાં ખાનગી રહે છે.',
    personalGuestHint: 'તમારા આ ડિવાઇસમાં ખાનગી રીતે સાચવેલ છે. સિંક કરવા વૈકલ્પિક રીતે સાઇન ઇન કરો.',
    personalAccountHint: 'તમારા પ્રમાણિત એકાઉન્ટ સાથે સુરક્ષિત રીતે સિંક થયેલ છે.',
    offlinePending: (count: number, online: boolean) =>
      `${count} જાપ સિંક માટે બાકી · ${online ? 'ઑનલાઇન' : 'ઑફલાઇન'}`,
    chantCta: 'રામ નામ જાપ આગળ વધારો',
  },
} as const;

function DualJaapCounters({
  language,
  isRegistered,
  isOnline,
  pendingOfflineJaap,
  globalView,
  personalView,
  onRetryGlobal,
  onRetryPersonal,
  onScrollToJaap,
}: Props) {
  const c = localizedCopy[language];
  const hasGlobalNumber = globalView.totalJaap !== null;
  const hasPersonalNumber = personalView.totalJaap !== null;

  return (
    <section
      className="dual-counters-section"
      id="dual-jaap-stats"
      aria-label={c.sectionLabel}
    >
      <div className="dual-counters-grid">
        {/* COUNTER A — GLOBAL RAM NAAM JAAP */}
        <article
          className="dual-counter-card is-global"
          aria-labelledby="global-counter-heading"
          aria-busy={globalView.kind === 'loading'}
        >
          <div className="dual-counter-top">
            <span className="dual-counter-eyebrow">
              <span className="dual-counter-icon is-global" aria-hidden="true">
                <Globe2 size={16} />
              </span>
              {DUAL_COUNTER_COPY.global.kicker}
            </span>
            <span className="dual-counter-pill is-global">{c.scopeGlobal}</span>
          </div>

          <h2 id="global-counter-heading" className="dual-counter-title">
            {DUAL_COUNTER_COPY.global.label}
          </h2>

          <div className="dual-counter-number-slot" data-testid="global-counter-value">
            {globalView.kind === 'loading' ? (
              <span className="dual-counter-loading-text" role="status">
                {c.loading}
              </span>
            ) : hasGlobalNumber ? (
              <strong className="dual-counter-value">
                {formatIndianNumber(globalView.totalJaap, language)}
              </strong>
            ) : (
              <span className="dual-counter-unavailable">—</span>
            )}
          </div>

          <p className="dual-counter-gu" lang="gu">
            {DUAL_COUNTER_COPY.global.supportingGu}
          </p>
          {language !== 'gu' && (
            <p className="dual-counter-sub">
              {language === 'hi'
                ? DUAL_COUNTER_COPY.global.supportingHi
                : DUAL_COUNTER_COPY.global.supportingEn}
            </p>
          )}

          {globalView.kind === 'error' && (
            <div className="dual-counter-alert is-error" role="status">
              <span>{c.errorGlobal}</span>
              <button type="button" className="dual-counter-retry" onClick={onRetryGlobal}>
                <RefreshCw size={12} />
                {c.retry}
              </button>
            </div>
          )}
          {globalView.kind === 'stale-error' && (
            <div className="dual-counter-alert is-warn" role="status">
              <span>{c.staleGlobal}</span>
              <button type="button" className="dual-counter-retry" onClick={onRetryGlobal}>
                <RefreshCw size={12} />
                {c.refresh}
              </button>
            </div>
          )}
          {(globalView.kind === 'not-configured' || globalView.kind === 'soft-launch') && (
            <div className="dual-counter-alert is-info" role="status">
              <span>{globalView.kind === 'soft-launch' ? c.softLaunchGlobal : c.notConfiguredGlobal}</span>
            </div>
          )}

          <div className="dual-counter-meta-row">
            <div>
              <span>{c.todayLabel}</span>
              <strong>{hasGlobalNumber ? formatIndianNumber(globalView.todayJaap, language) : '—'}</strong>
            </div>
            <div>
              <span>{c.devoteesLabel}</span>
              <strong>{hasGlobalNumber ? formatIndianNumber(globalView.participants, language) : '—'}</strong>
            </div>
          </div>

          <p className="dual-counter-footnote">
            <ShieldCheck size={13} aria-hidden="true" />
            <span>{c.globalPrivacy}</span>
          </p>
        </article>

        {/* COUNTER B — MY PERSONAL JAAP */}
        <article
          className="dual-counter-card is-personal"
          aria-labelledby="personal-counter-heading"
          aria-busy={personalView.kind === 'loading'}
        >
          <div className="dual-counter-top">
            <span className="dual-counter-eyebrow">
              <span className="dual-counter-icon is-personal" aria-hidden="true">
                <Flame size={16} />
              </span>
              {DUAL_COUNTER_COPY.personal.kicker}
            </span>
            <span
              className={`dual-counter-pill ${isRegistered ? 'is-account' : 'is-guest'}`}
              data-testid="personal-mode-badge"
            >
              <UserRound size={12} aria-hidden="true" />
              {personalView.modeBadge}
            </span>
          </div>

          <h2 id="personal-counter-heading" className="dual-counter-title">
            {DUAL_COUNTER_COPY.personal.label}
          </h2>

          <div className="dual-counter-number-slot" data-testid="personal-counter-value">
            {personalView.kind === 'loading' ? (
              <span className="dual-counter-loading-text" role="status">
                {c.loadingPersonal}
              </span>
            ) : hasPersonalNumber ? (
              <strong className="dual-counter-value">
                {formatIndianNumber(personalView.totalJaap, language)}
              </strong>
            ) : (
              <span className="dual-counter-unavailable">—</span>
            )}
          </div>

          <p className="dual-counter-gu" lang="gu">
            {DUAL_COUNTER_COPY.personal.supportingGu}
          </p>
          {language !== 'gu' && (
            <p className="dual-counter-sub">
              {language === 'hi'
                ? DUAL_COUNTER_COPY.personal.supportingHi
                : DUAL_COUNTER_COPY.personal.supportingEn}
            </p>
          )}

          {personalView.kind === 'error' && (
            <div className="dual-counter-alert is-error" role="status">
              <span>{c.errorPersonal}</span>
              <button type="button" className="dual-counter-retry" onClick={onRetryPersonal}>
                <RefreshCw size={12} />
                {c.retry}
              </button>
            </div>
          )}
          {personalView.kind === 'stale-error' && (
            <div className="dual-counter-alert is-warn" role="status">
              <span>{c.stalePersonal}</span>
              <button type="button" className="dual-counter-retry" onClick={onRetryPersonal}>
                <RefreshCw size={12} />
                {c.refresh}
              </button>
            </div>
          )}

          <div className="dual-counter-meta-row is-three">
            <div>
              <span>{c.todayLabel}</span>
              <strong>{hasPersonalNumber ? formatIndianNumber(personalView.todayJaap, language) : '—'}</strong>
            </div>
            <div>
              <span>{c.malaLabel}</span>
              <strong>{hasPersonalNumber ? formatIndianNumber(personalView.totalMala, language) : '—'}</strong>
            </div>
            <div>
              <span>{c.currentMalaLabel}</span>
              <strong>
                {hasPersonalNumber && personalView.currentMalaCount !== null
                  ? `${formatIndianNumber(personalView.currentMalaCount, language)} / 108`
                  : '—'}
              </strong>
            </div>
          </div>

          {(!isOnline || pendingOfflineJaap > 0) && (
            <div className="dual-counter-offline-pill" role="status">
              <span className={isOnline ? 'online-dot' : 'offline-dot'} aria-hidden="true" />
              <span>{c.offlinePending(pendingOfflineJaap, isOnline)}</span>
            </div>
          )}

          <div className="dual-counter-actions">
            <p className="dual-counter-footnote">
              <ShieldCheck size={13} aria-hidden="true" />
              <span>{isRegistered ? c.personalAccountHint : c.personalGuestHint}</span>
            </p>
            <button type="button" className="dual-counter-cta" onClick={onScrollToJaap}>
              {c.chantCta}
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}

export default memo(DualJaapCounters);
