import { sanitizeJaapState } from './jaap.js';

export const GLOBAL_REFRESH_COOLDOWN_MS = 15_000;

export const DUAL_COUNTER_COPY = {
  global: {
    kicker: 'GLOBAL RAM NAAM JAAP',
    label: 'Total Ram Naam Jaap',
    supportingGu: 'સંપૂર્ણ પ્લેટફોર્મ પર અત્યાર સુધી થયેલા કુલ શ્રી રામ નામ જાપ',
    supportingEn: 'Total Jaap by devotees across the platform',
    supportingHi: 'संपूर्ण प्लेटफॉर्म पर अब तक हुए कुल श्री राम नाम जाप',
  },
  personal: {
    kicker: 'MY PERSONAL JAAP',
    label: 'My Personal Jaap',
    supportingGu: 'તમારા દ્વારા અત્યાર સુધી થયેલા કુલ જાપ',
    supportingEn: 'Your individual Ram Naam Jaap',
    supportingHi: 'आपके द्वारा अब तक किए गए कुल जाप',
    guestBadge: 'Guest Personal Jaap',
    accountBadge: 'My Account Jaap',
  },
};

/**
 * Formats a non-negative integer using Indian numbering separators.
 * Never returns a fake zero when data is unavailable or loading.
 *
 * @param {number | null | undefined} value
 * @param {'en' | 'hi' | 'gu'} [lang]
 * @returns {string}
 */
export function formatIndianNumber(value, lang = 'hi') {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    return '—';
  }
  const locale = lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  return new Intl.NumberFormat(locale).format(value);
}

/**
 * Returns the explicit mode badge required on the Personal Jaap card.
 *
 * @param {boolean} isRegistered
 * @returns {'My Account Jaap' | 'Guest Personal Jaap'}
 */
export function resolvePersonalModeBadge(isRegistered) {
  return isRegistered
    ? DUAL_COUNTER_COPY.personal.accountBadge
    : DUAL_COUNTER_COPY.personal.guestBadge;
}

/**
 * Sanitizes aggregate global metrics defensively. Returns null for invalid objects.
 *
 * @param {unknown} raw
 * @returns {{ total_jaap: number, total_mala: number, total_jyoti: number, today_jaap: number, participants: number } | null}
 */
export function sanitizeGlobalTotals(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = /** @type {Record<string, unknown>} */ (raw);
  /** @param {string} key */
  const safeInt = (key) => {
    const num = Number(candidate[key]);
    return Number.isSafeInteger(num) && num >= 0 ? num : 0;
  };
  return {
    total_jaap: safeInt('total_jaap'),
    total_mala: safeInt('total_mala'),
    total_jyoti: safeInt('total_jyoti'),
    today_jaap: safeInt('today_jaap'),
    participants: safeInt('participants'),
  };
}

/**
 * Derives a safe Global Counter display model that never flashes fake zeros
 * during loading or errors and can retain the last known accurate total cleanly.
 *
 * @param {{
 *   status: 'loading' | 'ready' | 'error' | 'not-configured',
 *   totals?: unknown,
 *   lastKnownTotals?: unknown,
 *   softLaunch?: boolean,
 * }} input
 */
export function resolveGlobalCounterView({
  status,
  totals = null,
  lastKnownTotals = null,
  softLaunch = false,
}) {
  if (softLaunch) {
    return {
      kind: /** @type {const} */ ('soft-launch'),
      totalJaap: /** @type {number | null} */ (null),
      totalMala: /** @type {number | null} */ (null),
      totalJyoti: /** @type {number | null} */ (null),
      todayJaap: /** @type {number | null} */ (null),
      participants: /** @type {number | null} */ (null),
      isStale: false,
    };
  }

  const current = sanitizeGlobalTotals(totals);
  const cached = sanitizeGlobalTotals(lastKnownTotals);

  if (status === 'ready' && current) {
    return {
      kind: /** @type {const} */ ('ready'),
      totalJaap: current.total_jaap,
      totalMala: current.total_mala,
      totalJyoti: current.total_jyoti,
      todayJaap: current.today_jaap,
      participants: current.participants,
      isStale: false,
    };
  }

  if (status === 'error') {
    if (cached) {
      return {
        kind: /** @type {const} */ ('stale-error'),
        totalJaap: cached.total_jaap,
        totalMala: cached.total_mala,
        totalJyoti: cached.total_jyoti,
        todayJaap: cached.today_jaap,
        participants: cached.participants,
        isStale: true,
      };
    }
    return {
      kind: /** @type {const} */ ('error'),
      totalJaap: /** @type {number | null} */ (null),
      totalMala: /** @type {number | null} */ (null),
      totalJyoti: /** @type {number | null} */ (null),
      todayJaap: /** @type {number | null} */ (null),
      participants: /** @type {number | null} */ (null),
      isStale: false,
    };
  }

  if (status === 'not-configured') {
    return {
      kind: /** @type {const} */ ('not-configured'),
      totalJaap: /** @type {number | null} */ (null),
      totalMala: /** @type {number | null} */ (null),
      totalJyoti: /** @type {number | null} */ (null),
      todayJaap: /** @type {number | null} */ (null),
      participants: /** @type {number | null} */ (null),
      isStale: false,
    };
  }

  if (status === 'loading' && cached) {
    return {
      kind: /** @type {const} */ ('ready'),
      totalJaap: cached.total_jaap,
      totalMala: cached.total_mala,
      totalJyoti: cached.total_jyoti,
      todayJaap: cached.today_jaap,
      participants: cached.participants,
      isStale: false,
    };
  }

  return {
    kind: /** @type {const} */ ('loading'),
    totalJaap: /** @type {number | null} */ (null),
    totalMala: /** @type {number | null} */ (null),
    totalJyoti: /** @type {number | null} */ (null),
    todayJaap: /** @type {number | null} */ (null),
    participants: /** @type {number | null} */ (null),
    isStale: false,
  };
}

/**
 * Derives a safe Personal Counter display model that never flashes fake zeros
 * before localStorage/cloud hydration finishes and never confuses Guest vs Account.
 *
 * @param {{
 *   ready: boolean,
 *   status: 'loading' | 'ready' | 'error',
 *   state: unknown,
 *   lastKnownState?: unknown,
 *   isRegistered: boolean,
 *   mountedTodayKey?: string,
 * }} input
 */
export function resolvePersonalCounterView({
  ready,
  status,
  state,
  lastKnownState = null,
  isRegistered,
  mountedTodayKey = '',
}) {
  const modeBadge = resolvePersonalModeBadge(isRegistered);
  const current = sanitizeJaapState(state);
  const cached = lastKnownState ? sanitizeJaapState(lastKnownState) : null;

  if (!ready || (status === 'loading' && !cached)) {
    return {
      kind: /** @type {const} */ ('loading'),
      modeBadge,
      totalJaap: /** @type {number | null} */ (null),
      totalMala: /** @type {number | null} */ (null),
      totalJyoti: /** @type {number | null} */ (null),
      currentMalaCount: /** @type {number | null} */ (null),
      todayJaap: /** @type {number | null} */ (null),
      isStale: false,
    };
  }

  if (status === 'error') {
    if (cached) {
      return {
        kind: /** @type {const} */ ('stale-error'),
        modeBadge,
        totalJaap: cached.totalJaap,
        totalMala: cached.totalMala,
        totalJyoti: cached.totalJyoti,
        currentMalaCount: cached.currentMalaCount,
        todayJaap: mountedTodayKey ? (cached.dailyCounts[mountedTodayKey] ?? 0) : null,
        isStale: true,
      };
    }
    return {
      kind: /** @type {const} */ ('error'),
      modeBadge,
      totalJaap: /** @type {number | null} */ (null),
      totalMala: /** @type {number | null} */ (null),
      totalJyoti: /** @type {number | null} */ (null),
      currentMalaCount: /** @type {number | null} */ (null),
      todayJaap: /** @type {number | null} */ (null),
      isStale: false,
    };
  }

  const active = status === 'loading' && cached ? cached : current;
  return {
    kind: /** @type {const} */ ('ready'),
    modeBadge,
    totalJaap: active.totalJaap,
    totalMala: active.totalMala,
    totalJyoti: active.totalJyoti,
    currentMalaCount: active.currentMalaCount,
    todayJaap: mountedTodayKey ? (active.dailyCounts[mountedTodayKey] ?? 0) : null,
    isStale: false,
  };
}

/**
 * Prevents redundant global aggregate RPC traffic on focus/visibility changes
 * while allowing immediate invalidation after confirmed server mutations.
 *
 * @param {{ lastFetchedAt: number, now?: number, minIntervalMs?: number, force?: boolean, inFlight?: boolean }} input
 * @returns {boolean}
 */
export function shouldRefreshGlobalTotals({
  lastFetchedAt,
  now = Date.now(),
  minIntervalMs = GLOBAL_REFRESH_COOLDOWN_MS,
  force = false,
  inFlight = false,
}) {
  if (inFlight) return false;
  if (force) return true;
  if (!lastFetchedAt || lastFetchedAt <= 0) return true;
  return now - lastFetchedAt >= minIntervalMs;
}
