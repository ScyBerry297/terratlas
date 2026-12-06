/**
 * Road sign drawings: warning, stop, speed limit and direction signs.
 */
import { color, svg, FONT } from './palette.js';
import { esc } from '../core/utils.js';

/** Warning sign kinds accepted in content files. */
export const WARNING_KINDS = {
  'triangle-white-red': 'White triangle with a red border',
  'triangle-yellow-red': 'Yellow triangle with a red border',
  'triangle-yellow-black': 'Yellow triangle with a black border',
  'triangle-orange-red': 'Orange triangle with a red border',
  'diamond-yellow': 'Yellow diamond',
};

export function warningSignSVG(kind) {
  const tri = (fill, stroke) =>
    `<path d="M60 10L110 96H10z" fill="${fill}" stroke="${stroke}" stroke-width="10" stroke-linejoin="round"/><rect x="56" y="38" width="8" height="34" rx="3" fill="#1c1c1c"/><circle cx="60" cy="82" r="5" fill="#1c1c1c"/>`;
  switch (kind) {
    case 'diamond-yellow':
      return svg(
        '0 0 120 120',
        `<rect x="22" y="22" width="76" height="76" rx="6" transform="rotate(45 60 60)" fill="#f5c400" stroke="#1c1c1c" stroke-width="4"/><path d="M48 80c0-18 24-18 24-36" fill="none" stroke="#1c1c1c" stroke-width="7" stroke-linecap="round"/><path d="M62 42l12-4-2 13" fill="none" stroke="#1c1c1c" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`,
        WARNING_KINDS[kind],
      );
    case 'triangle-yellow-red':
      return svg('0 0 120 110', tri('#f5c400', '#d52b1e'), WARNING_KINDS[kind]);
    case 'triangle-yellow-black':
      return svg('0 0 120 110', tri('#f5c400', '#1c1c1c'), WARNING_KINDS[kind]);
    case 'triangle-orange-red':
      return svg('0 0 120 110', tri('#ff9a1a', '#d52b1e'), WARNING_KINDS[kind]);
    default:
      return svg('0 0 120 110', tri('#ffffff', '#d52b1e'), WARNING_KINDS['triangle-white-red']);
  }
}

/** Stop sign. Text may contain "|" for a second line, e.g. "정지|STOP". "止まれ" draws Japan's triangle. */
export function stopSignSVG(text = 'STOP') {
  const lines = String(text).split('|');
  if (text === '止まれ') {
    return svg(
      '0 0 120 110',
      `<path d="M10 12H110L60 100z" fill="#d52b1e" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><text x="60" y="48" text-anchor="middle" font-family="'Noto Sans JP',sans-serif" font-weight="700" font-size="24" fill="#fff">止まれ</text>`,
      'Japanese stop sign',
    );
  }
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 8 + (i * Math.PI) / 4;
    pts.push(`${(60 + 48 * Math.cos(a)).toFixed(1)},${(60 + 48 * Math.sin(a)).toFixed(1)}`);
  }
  const size = lines.length > 1 ? 17 : Math.min(30, (120 / Math.max(3, [...lines[0]].length)) * 1.15);
  const txt = lines
    .map((l, i) => {
      const y = 60 + (i - (lines.length - 1) / 2) * (size + 3) + size * 0.36;
      return `<text x="60" y="${y.toFixed(1)}" text-anchor="middle" font-family="${FONT.signs}" font-weight="700" font-size="${size.toFixed(1)}" fill="#fff">${esc(l)}</text>`;
    })
    .join('');
  return svg(
    '0 0 120 120',
    `<polygon points="${pts.join(' ')}" fill="#d52b1e" stroke="#fff" stroke-width="4"/>${txt}`,
    'stop sign reading ' + lines.join(' / '),
  );
}

/**
 * Speed limit sign. Spec: { value, style: ring | ring-yellow | us | ca, unit?: 'mph', caption? }
 */
export function speedSignSVG(spec = {}) {
  const v = spec.value || 50;
  if (spec.style === 'us' || spec.style === 'ca') {
    const top = spec.style === 'us' ? ['SPEED', 'LIMIT'] : ['MAXIMUM'];
    const head = top
      .map(
        (l, i) =>
          `<text x="45" y="${28 + i * 15}" text-anchor="middle" font-family="${FONT.ui}" font-weight="700" font-size="14" fill="#1c1c1c">${l}</text>`,
      )
      .join('');
    return svg(
      '0 0 90 120',
      `<rect x="5" y="4" width="80" height="112" rx="6" fill="#fff" stroke="#1c1c1c" stroke-width="3"/>${head}<text x="45" y="${top.length > 1 ? 96 : 88}" text-anchor="middle" font-family="${FONT.ui}" font-weight="700" font-size="44" fill="#1c1c1c">${v}</text>`,
      'speed limit ' + v,
    );
  }
  const fill = spec.style === 'ring-yellow' ? '#f5c400' : '#fff';
  const caption = spec.caption
    ? `<text x="60" y="92" text-anchor="middle" font-family="${FONT.ui}" font-weight="600" font-size="12" fill="#1c1c1c">${esc(spec.caption)}</text>`
    : '';
  return svg(
    '0 0 120 120',
    `<circle cx="60" cy="60" r="50" fill="${fill}" stroke="#d52b1e" stroke-width="11"/><text x="60" y="73" text-anchor="middle" font-family="${FONT.ui}" font-weight="700" font-size="${String(v).length > 2 ? 36 : 44}" fill="#1c1c1c">${v}</text>${caption}`,
    'speed limit ' + v,
  );
}

/** Direction sign. Spec: { background, foreground, text: "Line 1|Line 2" } */
export function directionSignSVG(spec = {}) {
  const bg = color(spec.background || 'g');
  const fg = color(spec.foreground || 'w');
  const lines = String(spec.text || 'City 12').split('|');
  const txt = lines
    .map(
      (l, i) =>
        `<text x="34" y="${36 + i * 24}" font-family="${FONT.signs}" font-weight="600" font-size="19" fill="${fg}">${esc(l)}</text>`,
    )
    .join('');
  const h = 22 + lines.length * 24;
  return svg(
    `0 0 200 ${h + 8}`,
    `<rect x="3" y="3" width="194" height="${h}" rx="8" fill="${bg}" stroke="${fg}" stroke-width="3"/><path d="M12 ${14 + lines.length * 12}h12m-6-6l6 6-6 6" fill="none" stroke="${fg}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>${txt}`,
    'direction sign',
  );
}
