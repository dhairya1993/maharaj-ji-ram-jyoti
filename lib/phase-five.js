export function buildPersonalExport(input) {
  return {
    product: 'Maharaj Ji Ram Jyoti',
    exportVersion: 1,
    exportedAt: input.exportedAt,
    notice: 'Personal data export. Keep this file private. This export does not include authentication credentials.',
    jaap: input.jaap,
    sankalp: input.sankalp,
    wallSubmissions: input.wallSubmissions,
  };
}

export function isValidSankalpTarget(value) {
  return [27, 54, 108, 216].includes(value);
}

export function isSafeWallEntry(value) {
  if (typeof value !== 'string') return false;
  const clean = value.trim();
  return clean.length > 0 && clean.length <= 80 && !/[<>\u0000-\u001f\u007f]/.test(clean);
}
