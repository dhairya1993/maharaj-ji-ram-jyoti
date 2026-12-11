export const SANKALP_DAYS = 40;
export const WALL_STORAGE_KEY = 'mrj-ram-naam-wall-v1';
export const SANKALP_STORAGE_KEY = 'mrj-40-day-sankalp-v1';

export function addCalendarDays(dateKey, days) {
  const [year, month, day] = String(dateKey).split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

export function calculateSankalpProgress(plan, dailyCounts, todayKey) {
  if (!plan || !/^\d{4}-\d{2}-\d{2}$/.test(plan.startDate) || !Number.isInteger(plan.dailyTarget) || plan.dailyTarget < 1) {
    return { elapsedDays: 0, completedDays: 0, todayCount: 0, todayComplete: false, finished: false, percent: 0 };
  }
  const endDate = addCalendarDays(plan.startDate, SANKALP_DAYS - 1);
  const effectiveToday = todayKey < plan.startDate ? plan.startDate : todayKey > endDate ? endDate : todayKey;
  const elapsedDays = todayKey < plan.startDate ? 0 : Math.min(SANKALP_DAYS, Math.floor((Date.parse(`${effectiveToday}T00:00:00Z`) - Date.parse(`${plan.startDate}T00:00:00Z`)) / 86400000) + 1);
  let completedDays = 0;
  for (let offset = 0; offset < elapsedDays; offset += 1) {
    const dayKey = addCalendarDays(plan.startDate, offset);
    const rawCount = dailyCounts[dayKey] || 0;
    const effectiveCount = Math.max(0, rawCount - (dayKey === plan.startDate ? (plan.baselineDailyCount || 0) : 0));
    if (effectiveCount >= plan.dailyTarget) completedDays += 1;
  }
  const rawTodayCount = dailyCounts[todayKey] || 0;
  const todayCount = Math.max(0, rawTodayCount - (todayKey === plan.startDate ? (plan.baselineDailyCount || 0) : 0));
  return {
    elapsedDays,
    completedDays,
    todayCount,
    todayComplete: todayCount >= plan.dailyTarget,
    finished: elapsedDays === SANKALP_DAYS,
    percent: Math.round((completedDays / SANKALP_DAYS) * 100),
  };
}

export function sanitizeWallEntry(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 80);
}

export function getDailySevaIndex(dateKey, length) {
  if (!length) return 0;
  const digits = String(dateKey).replace(/-/g, '').split('').reduce((sum, digit) => sum + Number(digit), 0);
  return digits % length;
}
