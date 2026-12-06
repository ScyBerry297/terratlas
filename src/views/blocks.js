/**
 * Renders content blocks (used by world, continent and some country fields).
 * A block is { type, ... }. To add a new block type, register a renderer in BLOCK_RENDERERS.
 */
import { esc, fmt } from '../core/utils.js';
import { figureGridHTML, scriptSampleHTML } from '../illustrations/index.js';
import { listHTML, chipsHTML, timelineHTML } from './components.js';

export const BLOCK_RENDERERS = {
  heading: (b) => `<h3 style="margin-top:22px">${fmt(b.text)}</h3>`,
  subheading: (b) => `<h4>${fmt(b.text)}</h4>`,
  paragraph: (b) => `<p>${fmt(b.text)}</p>`,
  list: (b) => listHTML(b.items),
  figures: (b) => figureGridHTML(b.items, b.wide),
  scriptSample: (b) => scriptSampleHTML(b),
  countries: (b) => chipsHTML(b.codes),
  timeline: (b) => timelineHTML(b.items),
  callout: (b) =>
    `<div class="callout">${b.title ? `<h3>${fmt(b.title)}</h3>` : ''}${b.text ? `<p>${fmt(b.text)}</p>` : ''}${listHTML(b.items)}</div>`,
  contrast: (b) => `<div class="vs">${fmt(b.text)}</div>`,
  note: (b) => `<p class="note">${fmt(b.text)}</p>`,
  table: (b) =>
    `<div class="scroll"><table class="t${b.stacked ? ' stack' : ''}"><thead><tr>${b.headers.map((h) => `<th>${fmt(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${fmt(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
};

export function blocksHTML(blocks) {
  return (blocks || [])
    .map((b) => {
      const render = BLOCK_RENDERERS[b.type];
      if (!render) {
        console.warn('Unknown content block type:', b.type);
        return '';
      }
      return render(b);
    })
    .join('');
}

export { esc };
