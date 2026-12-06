/**
 * Colour tokens used by every drawing. Content files may use a token
 * (w, y, r, k, o, b, g, gr, br, t) or any CSS colour such as "#ff5a1f".
 */
import { esc } from '../core/utils.js';

export const COLORS = {
  w: '#f6f6f2', // white
  y: '#f5b800', // marking yellow
  r: '#d52b1e', // sign red
  k: '#1c1c1c', // black
  o: '#ff7a1a', // orange
  b: '#1f5fbf', // blue
  g: '#1d8a4e', // green
  gr: '#9aa0a6', // grey
  br: '#7a5230', // brown (wood)
  t: '#c9b48a', // tan
};

/** Resolve a colour token or pass a CSS colour through. */
export const color = (x, fallback = COLORS.w) => COLORS[x] || x || fallback;

/** Wrap SVG markup in an accessible <svg>. */
export const svg = (viewBox, inner, label) =>
  `<svg viewBox="${viewBox}" role="img" aria-label="${esc(label || 'illustration')}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

/** Font stacks used inside drawings. */
export const FONT = {
  ui: "Barlow,'Noto Sans',sans-serif",
  plate:
    "'Barlow Semi Condensed',Barlow,'Noto Sans','Noto Sans Bengali','Noto Sans Devanagari','Noto Sans Arabic',sans-serif",
  signs:
    "Barlow,'Noto Sans','Noto Sans Arabic','Noto Sans Hebrew','Noto Sans Thai','Noto Sans Lao','Noto Sans Khmer','Noto Sans KR','Noto Sans TC','Noto Sans JP','Noto Sans Bengali',sans-serif",
};
