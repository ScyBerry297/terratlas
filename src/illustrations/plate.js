/**
 * Number plate drawings.
 *
 * Spec: { front, rear?, textColor?, rearTextColor?, euStrip?: true | "CODE", border?, redBars?, text?, shape?: "us", topText? }
 * A different rear colour draws front and rear plates.
 */
import { color, svg, FONT } from './palette.js';
import { esc } from '../core/utils.js';

function plateRow(fill, ink, euStrip, text, y, border, redBars) {
  const w = 200;
  let s = `<rect x="2" y="${y + 2}" width="${w - 4}" height="44" rx="5" fill="${fill}" stroke="${border || '#1c1c1c'}" stroke-width="${border ? 3.5 : 2}"/>`;
  if (redBars)
    s += `<rect x="4" y="${y + 4}" width="${w - 8}" height="5" fill="#d52b1e"/><rect x="4" y="${y + 39}" width="${w - 8}" height="5" fill="#d52b1e"/>`;
  let tx = w / 2;
  if (euStrip) {
    s += `<rect x="4" y="${y + 4}" width="20" height="40" rx="3" fill="#1f4fbf"/>`;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      s += `<circle cx="${(14 + 7 * Math.cos(a)).toFixed(1)}" cy="${(y + 17 + 7 * Math.sin(a)).toFixed(1)}" r="1.1" fill="#ffd200"/>`;
    }
    if (typeof euStrip === 'string')
      s += `<text x="14" y="${y + 40}" text-anchor="middle" font-family="${FONT.ui}" font-weight="700" font-size="10" fill="#fff">${esc(euStrip)}</text>`;
    tx = (w + 24) / 2;
  }
  const size = [...text].length > 11 ? 22 : 28;
  s += `<text x="${tx}" y="${y + 35}" text-anchor="middle" font-family="${FONT.plate}" font-weight="700" font-size="${size}" letter-spacing="1" fill="${ink}">${esc(text)}</text>`;
  return s;
}

export function plateSVG(spec = {}) {
  const front = color(spec.front || 'w');
  const rear = color(spec.rear || spec.front || 'w');
  const ink = color(spec.textColor || 'k');
  const text = spec.text || 'AB 123 CD';
  const border = spec.border ? color(spec.border) : null;
  if (spec.shape === 'us') {
    return svg(
      '0 0 130 70',
      `<rect x="2" y="2" width="126" height="66" rx="7" fill="${front}" stroke="#1c1c1c" stroke-width="2"/><text x="65" y="18" text-anchor="middle" font-family="${FONT.ui}" font-size="10" font-weight="600" fill="${ink}" opacity=".7">${esc(spec.topText || 'STATE')}</text><text x="65" y="50" text-anchor="middle" font-family="${FONT.plate}" font-weight="700" font-size="28" fill="${ink}">${esc(text)}</text>`,
      'short number plate',
    );
  }
  if (spec.rear && spec.rear !== spec.front) {
    return svg(
      '0 0 200 112',
      plateRow(front, ink, spec.euStrip, text, 0, border, spec.redBars) +
        plateRow(
          rear,
          color(spec.rearTextColor || spec.textColor || 'k'),
          spec.euStrip,
          text,
          58,
          border,
          spec.redBars,
        ),
      'front and rear number plates',
    );
  }
  return svg('0 0 200 50', plateRow(front, ink, spec.euStrip, text, 0, border, spec.redBars), 'number plate');
}
