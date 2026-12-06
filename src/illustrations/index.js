/**
 * Figure registry. A figure in content looks like { kind, spec, title?, caption? }.
 * To add a new kind of drawing, write a renderer and register it in FIGURE_RENDERERS.
 */
import { esc, fmt } from '../core/utils.js';
import { meta, nameOf, flagSrc } from '../core/lookup.js';
import { bollardSVG } from './bollard.js';
import { roadSVG, lineCaption } from './roadLines.js';
import { warningSignSVG, stopSignSVG, speedSignSVG, directionSignSVG } from './signs.js';
import { plateSVG } from './plate.js';
import { poleSVG } from './pole.js';
import { skySVG } from './sky.js';

export {
  bollardSVG,
  roadSVG,
  lineCaption,
  warningSignSVG,
  stopSignSVG,
  speedSignSVG,
  directionSignSVG,
  plateSVG,
  poleSVG,
};
export { skySVG, skyText } from './sky.js';

export const FIGURE_RENDERERS = {
  bollard: (spec) => bollardSVG(spec),
  roadLines: (spec) => roadSVG(spec),
  warningSign: (spec) => warningSignSVG(spec),
  stopSign: (spec) => stopSignSVG(spec),
  speedSign: (spec) => speedSignSVG(spec),
  directionSign: (spec) => directionSignSVG(spec),
  plate: (spec) => plateSVG(spec),
  pole: (spec) => poleSVG(spec),
  sky: (lat) => skySVG(lat),
  flag: (code) =>
    `<img src="${flagSrc(code)}" alt="Flag of ${esc(nameOf(code))}" style="width:100%;max-width:150px;border-radius:4px;box-shadow:0 0 0 1px #0002" loading="lazy">`,
};

/** Default captions when a figure has none. */
const DEFAULT_CAPTION = { roadLines: (spec) => lineCaption(spec) };

/** Render one figure as a captioned plate. A two-letter title that is a country code links to it. */
export function figureHTML(fig) {
  const render = FIGURE_RENDERERS[fig.kind];
  const art = render ? render(fig.spec) : '';
  const caption = fig.caption ?? (DEFAULT_CAPTION[fig.kind]?.(fig.spec) || '');
  const isCode = fig.title && fig.title.length === 2 && meta(fig.title);
  const title = fig.title ? `<b class="h">${esc(isCode ? nameOf(fig.title) : fig.title)}</b>` : '';
  const link = isCode ? ` data-go="${fig.title}" style="cursor:pointer"` : '';
  return `<figure class="pl"${link}>${art}<figcaption>${title}${fmt(caption)}</figcaption></figure>`;
}

/** A grid of figures. */
export const figureGridHTML = (figs, wide = false) =>
  figs?.length ? `<div class="plates${wide ? ' wide' : ''}">${figs.map(figureHTML).join('')}</div>` : '';

/** A script specimen card: large sample text, caption and highlighted letters. */
export function scriptSampleHTML({ text, caption, letters, lang }) {
  return `<div class="spec"><div class="big" lang="${esc(lang || '')}">${esc(text)}</div>${caption ? `<div class="cap">${fmt(caption)}</div>` : ''}${letters?.length ? `<div class="chars">${letters.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}</div>`;
}
