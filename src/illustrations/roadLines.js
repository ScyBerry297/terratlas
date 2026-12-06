/**
 * Top-down drawings of road markings.
 *
 * Spec: { centre, edge, edgeRight?, verge?, surface?, label? }
 * Line tokens (see LINE_TOKENS): n, w, wd, wsd, wld, ww, wwd, y, yd, yy, yyd, r, b, wg, wy, dm
 */
import { color, svg } from './palette.js';

export const LINE_TOKENS = {
  n: 'none',
  w: 'solid white',
  wd: 'dashed white',
  wsd: 'short-dashed white',
  wld: 'long-dashed white',
  ww: 'double white',
  wwd: 'white solid + dashed',
  y: 'solid yellow',
  yd: 'dashed yellow',
  yy: 'double yellow',
  yyd: 'yellow solid + dashed',
  r: 'red',
  b: 'blue',
  wg: 'double white with green',
  wy: 'white dashed inside yellow',
  dm: 'diamond dots',
};

function lineAt(x, token) {
  const W = color('w');
  const Y = color('y');
  const solid = (xx, c, w = 3.6) => `<rect x="${xx - w / 2}" y="0" width="${w}" height="150" fill="${c}"/>`;
  const dash = (xx, c, len = 20, gap = 14, w = 3.6) => {
    let s = '';
    for (let y = -6; y < 150; y += len + gap)
      s += `<rect x="${xx - w / 2}" y="${y}" width="${w}" height="${len}" fill="${c}"/>`;
    return s;
  };
  switch (token) {
    case 'w':
      return solid(x, W);
    case 'wd':
      return dash(x, W);
    case 'wsd':
      return dash(x, W, 6, 9);
    case 'wld':
      return dash(x, W, 30, 8);
    case 'ww':
      return solid(x - 3.4, W) + solid(x + 3.4, W);
    case 'wwd':
      return solid(x - 3.4, W) + dash(x + 3.4, W);
    case 'y':
      return solid(x, Y);
    case 'yd':
      return dash(x, Y);
    case 'yy':
      return solid(x - 3.4, Y) + solid(x + 3.4, Y);
    case 'yyd':
      return solid(x - 3.4, Y) + dash(x + 3.4, Y);
    case 'r':
      return solid(x, color('r'), 3);
    case 'b':
      return solid(x, color('b'), 3);
    case 'wg':
      return (
        `<rect x="${x - 6}" y="0" width="12" height="150" fill="${color('g')}"/>` +
        solid(x - 6, W, 2.6) +
        solid(x + 6, W, 2.6)
      );
    case 'wy':
      return solid(x - 5, Y, 2.4) + dash(x, W, 20, 14, 3) + solid(x + 5, Y, 2.4);
    case 'dm': {
      let s = '';
      for (let y = 0; y < 150; y += 16)
        s += `<rect x="${x - 2}" y="${y}" width="4" height="4" transform="rotate(45 ${x} ${y + 2})" fill="${W}"/>`;
      return s;
    }
    default:
      return '';
  }
}

export function roadSVG(spec = {}) {
  const verge = spec.verge || '#7c8b57';
  const surface = spec.surface || '#3b3f43';
  const grain = `<defs><pattern id="grain" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="#fff"/><circle cx="4" cy="4" r=".5" fill="#000"/></pattern></defs>`;
  const inner =
    `<rect width="120" height="150" fill="${verge}"/><rect x="16" width="88" height="150" fill="${surface}"/>` +
    `<rect x="16" width="88" height="150" fill="url(#grain)" opacity=".25"/>` +
    lineAt(21, spec.edge || 'n') +
    lineAt(99, spec.edgeRight || spec.edge || 'n') +
    lineAt(60, spec.centre || 'n');
  return svg('0 0 120 150', grain + inner, 'road markings seen from above');
}

/** Plain-language caption for a line spec. */
export const lineCaption = (spec) =>
  `Centre: ${LINE_TOKENS[spec.centre] || '—'} · Edge: ${LINE_TOKENS[spec.edge] || '—'}`;
