/**
 * Derived lookups over the store: names, continents, scripts, flags, driving side.
 */
import { store } from './store.js';
import { LEFT_HAND_TRAFFIC, SCRIPT_BY_COUNTRY } from './config.js';

/** Detailed guide for a country, or undefined. */
export const guide = (code) => store.countries[code];

/** Basic metadata for a country, or undefined. */
export const meta = (code) => store.metaByCode[code];

/** Display name: guide name, then metadata name, then the code. */
export const nameOf = (code) => guide(code)?.name || meta(code)?.n || code;

/** Continent id for any country (guide folder wins, else derived from metadata). */
export function continentOf(code) {
  const g = guide(code);
  if (g?.continent) return g.continent;
  const m = meta(code);
  if (!m) return null;
  switch (m.r) {
    case 'Europe':
      return 'europe';
    case 'Asia':
      return 'asia';
    case 'Africa':
      return 'africa';
    case 'Oceania':
      return 'oceania';
    case 'Americas':
      return m.s === 'South America' ? 'samerica' : 'namerica';
    default:
      return null;
  }
}

export const drivesLeft = (code) => LEFT_HAND_TRAFFIC.has(code);
export const scriptOf = (code) => SCRIPT_BY_COUNTRY[code] || 'lat';

/** 'y' (yellow), 'w' (white), 'm' (both common) or null — from the guide's road lines. */
export function centreLineKind(code) {
  const lines = guide(code)?.roads?.lines;
  if (!lines?.length) return null;
  const kinds = new Set(lines.map((l) => (l.centre || 'n')[0]).filter((k) => k === 'y' || k === 'w'));
  if (kinds.size === 2) return 'm';
  return [...kinds][0] || null;
}

/** Street View coverage key for a country: 'official' | 'limited' | 'none'. */
export const coverageOf = (code) => guide(code)?.streetView || 'none';

const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
const flagUrls = {};
/** Image URL for a flag (a cached blob: URL built from the bundled SVG). */
export function flagSrc(code) {
  const c = String(code).toLowerCase();
  if (flagUrls[c]) return flagUrls[c];
  const svg = store.flags[c];
  if (!svg) return BLANK;
  try {
    flagUrls[c] = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  } catch {
    flagUrls[c] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  return flagUrls[c];
}
