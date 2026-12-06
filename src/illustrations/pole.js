/**
 * Utility pole drawings.
 *
 * Spec: { material: wood | conc | metal, shape: taper | holes | ladder | A | H | stobie | oct | square | lattice | groove,
 *         crossarm?: "none", insulators?, base?: "w" or "w/r" (painted base colours), band?, marker?: bolt | bsq | stripe | tag, color? }
 */
import { color, svg } from './palette.js';

export function poleSVG(spec = {}) {
  const m = spec.material || 'wood';
  const shape = spec.shape || 'taper';
  const c = spec.color || (m === 'wood' ? '#7a5230' : m === 'metal' ? '#a7adb3' : '#b9b7b0');
  const dk = spec.color ? 'rgba(0,0,0,.22)' : m === 'wood' ? '#5e3e23' : m === 'metal' ? '#80868c' : '#9a988f';
  let s = `<line x1="0" y1="160" x2="90" y2="160" stroke="#0003"/><ellipse cx="45" cy="160" rx="16" ry="3" fill="#0002"/>`;
  s += `<path d="M0 30Q45 40 90 30M0 46Q45 54 90 46" fill="none" stroke="#333" stroke-width="1.2"/>`;

  switch (shape) {
    case 'A':
      s += `<path d="M36 160L43 24h4L42 160z" fill="${c}"/><path d="M54 160L47 24h-4l5 136z" fill="${dk}"/>`;
      break;
    case 'H':
      s += `<rect x="30" y="26" width="8" height="134" fill="${c}"/><rect x="52" y="26" width="8" height="134" fill="${c}"/><rect x="30" y="70" width="30" height="5" fill="${dk}"/><rect x="30" y="110" width="30" height="5" fill="${dk}"/>`;
      break;
    case 'stobie':
      s += `<path d="M39 160L41 22h8l2 138z" fill="#b9b7b0"/><path d="M39 160L41 22h2l-1 138z" fill="#6f7479"/><path d="M51 160L49 22h-2l1 138z" fill="#6f7479"/>`;
      break;
    case 'oct':
    case 'square':
      s += `<path d="M39 160L42 22h6l3 138z" fill="${c}"/><path d="M45 160V22" stroke="${dk}" stroke-width="2"/>`;
      break;
    case 'lattice': {
      s += `<path d="M30 160L42 20h6l12 140z" fill="none" stroke="${c}" stroke-width="2.5"/>`;
      for (let y = 30; y < 160; y += 14) {
        const w = (y - 20) * 0.09;
        s += `<path d="M${42 - w} ${y}L${48 + w} ${y + 14}M${48 + w} ${y}L${42 - w} ${y + 14}" stroke="${c}" stroke-width="1.6"/>`;
      }
      break;
    }
    default:
      s += `<path d="M39 160L42 20h6l3 140z" fill="${c}"/><path d="M47 160L46 20h2l3 140z" fill="${dk}"/>`;
  }
  if (shape === 'holes') for (let y = 40; y < 150; y += 13) s += `<circle cx="45" cy="${y}" r="2.2" fill="#555"/>`;
  if (shape === 'ladder')
    for (let y = 34; y < 150; y += 10) s += `<rect x="42.5" y="${y}" width="5" height="5" fill="#666"/>`;
  if (shape === 'groove') s += `<rect x="44" y="30" width="2" height="125" fill="#777"/>`;

  if (spec.crossarm !== 'none') {
    s += `<rect x="20" y="30" width="50" height="5" fill="${m === 'wood' ? dk : '#6e747a'}"/>`;
    [24, 36, 54, 66].forEach((x) => {
      s += `<rect x="${x - 1.5}" y="24" width="3" height="7" fill="${spec.insulators || '#e9e9e2'}" stroke="#0004" stroke-width=".5"/>`;
    });
  }
  if (spec.base) {
    const parts = spec.base.split('/');
    const h = 26 / parts.length;
    parts.forEach((b, i) => {
      s += `<rect x="39.3" y="${134 + i * h}" width="11.4" height="${h}" fill="${color(b)}" opacity=".95"/>`;
    });
  }
  if (spec.band) s += `<rect x="40.6" y="96" width="9" height="10" fill="${color(spec.band)}"/>`;
  switch (spec.marker) {
    case 'bolt':
      s += `<path d="M38 82h14v14l-7 4-7-4z" fill="#f5c400" stroke="#1c1c1c"/><path d="M46 84l-4 6h4l-3 6" stroke="#1c1c1c" stroke-width="1.5" fill="none"/>`;
      break;
    case 'bsq':
      s += `<rect x="40" y="86" width="10" height="10" fill="#1f5fbf"/>`;
      break;
    case 'stripe':
      for (let i = 0; i < 4; i++)
        s += `<rect x="40" y="${80 + i * 7}" width="10" height="3.5" fill="${i % 2 ? '#f5c400' : '#1c1c1c'}"/>`;
      break;
    case 'tag':
      s += `<rect x="41" y="92" width="8" height="12" fill="#f5c400" stroke="#1c1c1c" stroke-width=".6"/>`;
      break;
    default:
      break;
  }
  return svg('0 0 90 166', s, 'utility pole');
}
