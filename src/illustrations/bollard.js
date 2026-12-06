/**
 * Bollard (delineator post) drawings.
 *
 * Spec fields (all optional):
 *   style          band | cap | stripes | rings | flat | disc | stick | block | solid | top
 *   body, accent, reflector   colours (tokens or CSS)
 *   reflectorShape rect | wide | strip | sq | dots | dot | circ | 2rect | side | none
 *   reflectorY     vertical centre of the reflector (default 42)
 *   slantedTop, diagonalBand, rounded   booleans
 *   bandHeight     height of the accent band/cap
 *   ringPositions  array of y positions for style "rings"; ringHeight
 *   stripeCount    number of bands for style "stripes"
 *   text           label printed on a kilometre stone (style "block")
 *   back           overrides drawn as a second post labelled "back"
 */
import { color, svg, FONT } from './palette.js';
import { esc } from '../core/utils.js';

function reflector(shape, cx, cy, right, fill) {
  const c = color(fill);
  switch (shape) {
    case 'dots':
      return `<circle cx="${cx}" cy="${cy - 6}" r="3.6" fill="${c}"/><circle cx="${cx}" cy="${cy + 6}" r="3.6" fill="${c}"/>`;
    case 'dot':
      return `<circle cx="${cx}" cy="${cy}" r="4.2" fill="${c}"/>`;
    case 'circ':
      return `<circle cx="${cx}" cy="${cy}" r="6.5" fill="${c}" stroke="#0004"/>`;
    case 'strip':
      return `<rect x="${cx - 2.5}" y="${cy - 10}" width="5" height="20" rx="1" fill="${c}"/>`;
    case 'sq':
      return `<rect x="${cx - 5.5}" y="${cy - 5.5}" width="11" height="11" rx="1" fill="${c}"/>`;
    case '2rect':
      return `<rect x="${cx - 6}" y="${cy - 10}" width="12" height="8" rx="1" fill="${c}"/><rect x="${cx - 6}" y="${cy + 2}" width="12" height="8" rx="1" fill="${c}"/>`;
    case 'wide':
      return `<rect x="${cx - 8}" y="${cy - 5}" width="16" height="10" rx="1" fill="${c}"/>`;
    case 'side':
      return `<rect x="${right - 8}" y="${cy - 9}" width="6" height="18" rx="1" fill="${c}"/>`;
    case 'none':
      return '';
    default:
      return `<rect x="${cx - 6}" y="${cy - 8}" width="12" height="16" rx="1" fill="${c}"/>`;
  }
}

function post(o, x0, caption) {
  const body = color(o.body || 'w');
  const accent = color(o.accent || 'k');
  const refl = o.reflector || 'w';
  const cx = x0 + 35;
  const style = o.style || 'band';
  let s = `<ellipse cx="${cx}" cy="131" rx="22" ry="4" fill="#0003"/>`;

  if (style === 'disc') {
    s += `<rect x="${cx - 2.5}" y="34" width="5" height="96" fill="${body}" stroke="#0003"/><circle cx="${cx}" cy="28" r="12" fill="${color(refl)}" stroke="${accent}" stroke-width="3"/><circle cx="${cx - 4}" cy="24" r="3" fill="#fff8"/>`;
  } else if (style === 'stick') {
    s += `<rect x="${cx - 4}" y="78" width="8" height="26" fill="${accent}"/><rect x="${cx - 4}" y="104" width="8" height="26" fill="${body}"/><rect x="${cx + 2}" y="78" width="2" height="52" fill="#0002"/>`;
  } else if (style === 'block') {
    const L = x0 + 24;
    s += `<path d="M${L - 4} 130V84a15 15 0 0 1 30 0v46z" fill="${body}" stroke="#0003"/><path d="M${L - 4} 84a15 15 0 0 1 30 0v6h-30z" fill="${accent}"/><rect x="${x0 + 40}" y="84" width="4" height="46" fill="#0001"/>`;
    if (o.text)
      s += `<text x="${cx}" y="112" text-anchor="middle" font-family="${FONT.ui}" font-weight="700" font-size="11" fill="#1c1c1c">${esc(o.text)}</text>`;
  } else {
    const narrow = style === 'flat';
    const l = narrow ? cx - 7 : x0 + 24;
    const r = narrow ? cx + 7 : x0 + 46;
    const top = 18;
    const w = r - l;
    const outline = o.slantedTop
      ? `M${l} ${top + 6}L${r} ${top}V130H${l}z`
      : o.rounded
        ? `M${l} 130V${top + 8}a${w / 2} 8 0 0 1 ${w} 0V130z`
        : `M${l} 130V${top}H${r}V130z`;
    s += `<path d="${outline}" fill="${body}" stroke="#0003"/>`;
    if (style === 'band') {
      s += o.diagonalBand
        ? `<path d="M${l} 34L${r} 26V48L${l} 56z" fill="${accent}"/>`
        : `<rect x="${l}" y="30" width="${w}" height="${o.bandHeight || 26}" fill="${accent}"/>`;
    }
    if (style === 'cap') {
      s += o.slantedTop
        ? `<path d="M${l} ${top + 6}L${r} ${top}V${top + 28}H${l}z" fill="${accent}"/>`
        : o.rounded
          ? `<path d="M${l} 52V${top + 8}a${w / 2} 8 0 0 1 ${w} 0V52z" fill="${accent}"/>`
          : `<rect x="${l}" y="${top}" width="${w}" height="${o.bandHeight || 30}" fill="${accent}"/>`;
    }
    if (style === 'stripes') {
      const n = o.stripeCount || 8;
      const h = 112 / n;
      for (let i = 0; i < n; i += 2)
        s += `<rect x="${l}" y="${18 + i * h}" width="${w}" height="${h}" fill="${accent}"/>`;
    }
    if (style === 'rings')
      (o.ringPositions || [36, 56]).forEach((y) => {
        s += `<rect x="${l}" y="${y}" width="${w}" height="${o.ringHeight || 9}" fill="${accent}"/>`;
      });
    if (style === 'top') s += `<path d="M${l} 46V${top + 8}a${w / 2} 8 0 0 1 ${w} 0V46z" fill="${accent}"/>`;
    s += reflector(o.reflectorShape || 'rect', cx, o.reflectorY || 42, r, refl);
    s += `<rect x="${r - 5}" y="${top + 2}" width="5" height="${128 - top}" fill="#0001"/><rect x="${l}" y="${top + 2}" width="2" height="${128 - top}" fill="#fff5"/>`;
  }
  if (caption)
    s += `<text x="${cx}" y="146" text-anchor="middle" font-family="${FONT.ui}" font-size="10" fill="currentColor" opacity=".7">${caption}</text>`;
  return s;
}

export function bollardSVG(spec = {}) {
  if (spec.back) {
    const back = Object.assign({}, spec, spec.back, { back: undefined });
    return svg(
      '0 0 140 150',
      `<line x1="0" y1="130" x2="140" y2="130" stroke="#0002"/>${post(spec, 0, 'front')}${post(back, 70, 'back')}`,
      'bollard front and back',
    );
  }
  return svg('0 0 70 150', `<line x1="0" y1="130" x2="70" y2="130" stroke="#0002"/>${post(spec, 0, '')}`, 'bollard');
}
