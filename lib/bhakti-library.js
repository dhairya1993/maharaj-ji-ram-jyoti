export const BHAKTI_LIBRARY_STORAGE_KEY = 'mrj-bhakti-bookmarks-v1';

/** @param {unknown} value @param {string[]} validIds @returns {string[]} */
export function sanitizeBookmarks(value, validIds) {
  if (!Array.isArray(value)) return [];
  const allowed = new Set(validIds);
  return [...new Set(value.filter((id) => typeof id === 'string' && allowed.has(id)))].slice(0, 100);
}

/**
 * @template {{ id: string, category: string, title: string, text: string, meaning: string, note?: string, keywords?: string[] }} T
 * @param {T[]} entries
 * @param {string} query
 * @param {string} category
 * @param {boolean} [favoritesOnly]
 * @param {string[]} [bookmarks]
 * @returns {T[]}
 */
export function filterBhaktiEntries(entries, query, category, favoritesOnly = false, bookmarks = []) {
  const needle = String(query ?? '').trim().toLocaleLowerCase();
  return entries.filter((entry) => {
    const matchesCategory = category === 'all' || entry.category === category;
    const matchesFavorite = !favoritesOnly || bookmarks.includes(entry.id);
    const searchable = [entry.title, entry.text, entry.meaning, entry.note, ...(entry.keywords ?? [])].join(' ').toLocaleLowerCase();
    return matchesCategory && matchesFavorite && (!needle || searchable.includes(needle));
  });
}
