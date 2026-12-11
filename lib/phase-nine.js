export const PHASE_NINE_REPEAT_OPTIONS = Object.freeze([1, 3, 5, 11]);

export function sanitizeRepeatTarget(value) {
  const number = Number(value);
  return PHASE_NINE_REPEAT_OPTIONS.includes(number) ? number : 3;
}

export function getRepeatProgress(completed, target) {
  const safeTarget = sanitizeRepeatTarget(target);
  const safeCompleted = Number.isFinite(Number(completed)) ? Math.min(safeTarget, Math.max(0, Math.floor(Number(completed)))) : 0;
  return Math.round((safeCompleted / safeTarget) * 100);
}
