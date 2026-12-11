/** @typedef {{ totalJaap:number, totalMala:number, totalJyoti:number, currentMalaCount:number, dailyCounts:Record<string,number>, lastUpdated:string|null }} JaapState */

export const JAAP_PER_MALA = 108;

/** @type {JaapState} */
export const EMPTY_JAAP_STATE = {
  totalJaap: 0,
  totalMala: 0,
  totalJyoti: 0,
  currentMalaCount: 0,
  dailyCounts: {},
  lastUpdated: null,
};

export function localDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  const get = (type) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** @param {JaapState} state @param {Date} [date] @returns {JaapState} */
export function addOneJaap(state, date = new Date()) {
  const key = localDateKey(date);
  const nextCurrent = state.currentMalaCount + 1;
  const completed = nextCurrent === JAAP_PER_MALA;
  return {
    ...state,
    totalJaap: state.totalJaap + 1,
    totalMala: state.totalMala + (completed ? 1 : 0),
    totalJyoti: state.totalJyoti + (completed ? 1 : 0),
    currentMalaCount: completed ? 0 : nextCurrent,
    dailyCounts: { ...state.dailyCounts, [key]: (state.dailyCounts[key] ?? 0) + 1 },
    lastUpdated: date.toISOString(),
  };
}

/** @param {unknown} value @returns {JaapState} */
export function sanitizeJaapState(value) {
  if (!value || typeof value !== 'object') return EMPTY_JAAP_STATE;
  const raw = /** @type {Partial<JaapState>} */ (value);
  const safeInt = (n) => Number.isSafeInteger(n) && Number(n) >= 0 ? Number(n) : 0;
  const dailyCounts = {};
  if (raw.dailyCounts && typeof raw.dailyCounts === 'object') {
    for (const [key, count] of Object.entries(raw.dailyCounts)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key)) dailyCounts[key] = safeInt(count);
    }
  }
  return {
    totalJaap: safeInt(raw.totalJaap),
    totalMala: safeInt(raw.totalMala),
    totalJyoti: safeInt(raw.totalJyoti),
    currentMalaCount: Math.min(JAAP_PER_MALA - 1, safeInt(raw.currentMalaCount)),
    dailyCounts,
    lastUpdated: typeof raw.lastUpdated === 'string' ? raw.lastUpdated : null,
  };
}
