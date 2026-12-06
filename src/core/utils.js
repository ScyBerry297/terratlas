/**
 * Small, dependency-free helpers shared across the app.
 */

/** querySelector shorthand. */
export const $ = (sel, root = document) => root.querySelector(sel);

/** Escape text for safe use inside HTML or SVG strings. */
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

/** Escape, then allow **bold** and __italic__ in content strings. */
export const fmt = (s) =>
  esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/__(.+?)__/g, '<i>$1</i>');

/** URL-friendly slug ("Côte d'Ivoire" -> "cote-d-ivoire"). */
export const slug = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Random sample of n items (Fisher–Yates on a copy). */
export function sample(arr, n) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

/** Pick one random item. */
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/** Great-circle distance in km between two [lat, lon] points (uses d3-geo). */
export const distanceKm = (a, b) => d3.geoDistance([a[1], a[0]], [b[1], b[0]]) * 6371;

/** localStorage that never throws (it can be missing in sandboxed frames). */
export const safeStorage = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* ignore */
    }
  },
};
