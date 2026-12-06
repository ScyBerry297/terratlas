/**
 * Small HTML building blocks shared by the views.
 */
import { esc, fmt, slug } from '../core/utils.js';
import { state } from '../core/state.js';
import { CONTINENTS, COVERAGE } from '../core/config.js';
import { guide, nameOf, flagSrc } from '../core/lookup.js';

/** Bulleted list of formatted strings. */
export const listHTML = (items) =>
  items?.length ? `<ul class="cl">${items.map((x) => `<li>${fmt(x)}</li>`).join('')}</ul>` : '';

/** Section with an optional heading; returns '' when there is no body. */
export const sectionHTML = (heading, body) =>
  body ? `<div class="sec">${heading ? `<h3>${fmt(heading)}</h3>` : ''}${body}</div>` : '';

/** Clickable country chip with its flag. Countries without a detailed guide look lighter. */
export function chipHTML(code) {
  return `<button class="chip${guide(code) ? '' : ' nd'}" data-go="${code}"><img src="${flagSrc(code)}" alt="" loading="lazy">${esc(nameOf(code))}</button>`;
}

export const chipsHTML = (codes) => `<div class="chipset">${codes.map(chipHTML).join('')}</div>`;

/** Vertical timeline. Items: { year, event, tag? } */
export function timelineHTML(items) {
  const sorted = items.slice().sort((a, b) => a.year - b.year);
  return `<ul class="tl">${sorted.map((e) => `<li><span class="yr">${esc(e.year < 0 ? `${-e.year} BCE` : e.year)}</span>${fmt(e.event)}${e.tag ? `<span class="tag">${esc(e.tag)}</span>` : ''}</li>`).join('')}</ul>`;
}

/** Row of tab buttons for the current view. tabs: [[id, label], ...] */
export function tabsHTML(tabs) {
  return `<div class="tabs" role="tablist">${tabs.map(([id, label]) => `<button role="tab" data-tab="${id}" class="${state.tab === id ? 'on' : ''}" aria-selected="${state.tab === id}">${esc(label)}</button>`).join('')}</div>`;
}

/** Breadcrumb trail: World › Continent › Country › Region. */
export function crumbsHTML() {
  const parts = ['<button data-nav="world">World</button>'];
  if (state.continent)
    parts.push(
      `<button data-nav="${CONTINENTS[state.continent].slug}">${esc(CONTINENTS[state.continent].name)}</button>`,
    );
  if (state.country && state.level !== 'continent')
    parts.push(`<button data-go="${state.country}">${esc(nameOf(state.country))}</button>`);
  if (state.level === 'region' && state.region >= 0)
    parts.push(`<span>${esc(guide(state.country).regions[state.region].name)}</span>`);
  return `<nav class="crumbs" aria-label="Breadcrumb">${parts.join('<span class="sep">›</span>')}</nav>`;
}

/** Coverage badge for a country. */
export function coverageBadge(key) {
  const c = COVERAGE[key] || COVERAGE.none;
  return `<span class="bdg ${c.badge}">${esc(c.label)}</span>`;
}

/** External links for studying a country with real imagery. */
export function studyLinksHTML(code) {
  const name = nameOf(code);
  const q = encodeURIComponent;
  const commons = (s) =>
    `https://commons.wikimedia.org/w/index.php?search=${q(s)}&title=Special:MediaSearch&type=image`;
  const links = [
    ['Plonkit guide', `https://www.plonkit.net/${slug(name)}`],
    ['Geomastr page', `https://geomastr.com/country/${slug(name)}/`],
    ['Wikipedia', `https://en.wikipedia.org/wiki/${q(name.replace(/ /g, '_'))}`],
    ['Photos: roads', commons(`road ${name}`)],
    ['Photos: poles', commons(`utility pole ${name}`)],
    ['Photos: signs', commons(`road sign ${name}`)],
    ['Photos: streets', commons(`street ${name}`)],
  ];
  return `<div class="links">${links.map(([label, href]) => `<a href="${href}" target="_blank" rel="noopener">${esc(label)}</a>`).join('')}</div>`;
}
