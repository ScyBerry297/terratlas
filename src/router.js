/**
 * Navigation: URL hash <-> state, rendering the panel, and delegated clicks.
 *
 * Hashes: #world, #europe (continent slug), #ke (country), #ke-r2 (region index 2).
 */
import { $ } from './core/utils.js';
import { state } from './core/state.js';
import { CONTINENTS } from './core/config.js';
import { guide, meta, continentOf } from './core/lookup.js';
import { paint, zoomToView, drawOverlay } from './map/map.js';
import { worldView } from './views/world.js';
import { continentView } from './views/continent.js';
import { countryView } from './views/country.js';
import { regionView } from './views/region.js';
import { openLightbox } from './features/photos.js';
import { handleQuizClick } from './features/quiz.js';

const VIEWS = { world: worldView, continent: continentView, country: countryView, region: regionView };
let panel;
let ignoreNextHash = false;

function setHash(hash) {
  if (location.hash.slice(1) !== hash) {
    ignoreNextHash = true;
    location.hash = hash;
  }
}

/** Render the current state. move=true also animates the map and scrolls the panel. */
export function render(move = false) {
  // A view returns an HTML string, or { html, after } when it needs to run code once the HTML is in place.
  const out = VIEWS[state.level]();
  const { html, after } = typeof out === 'string' ? { html: out } : out;
  panel.innerHTML = html;
  after?.();
  paint();
  drawOverlay();
  if (move) {
    zoomToView(750);
    if (window.innerWidth <= 900 && state.level !== 'world')
      panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/** Open a country (region = -1) or one of its regions. */
export function go(code, region = -1, tab) {
  if (!meta(code)) return;
  const isRegion = region >= 0;
  Object.assign(state, {
    country: code,
    continent: continentOf(code),
    level: isRegion ? 'region' : 'country',
    region: isRegion ? region : -1,
  });
  if (!isRegion) state.tab = tab || (state.previousCountry === code ? state.tab : 'snap');
  state.previousCountry = code;
  setHash(isRegion ? `${code.toLowerCase()}-r${region}` : code.toLowerCase());
  render(true);
}

/** Open the world view or a continent by slug. */
export function nav(where) {
  if (where === 'world') {
    Object.assign(state, { level: 'world', continent: null, country: null, region: -1, tab: 'start' });
    setHash('world');
  } else {
    const id = Object.keys(CONTINENTS).find((k) => CONTINENTS[k].slug === where);
    if (!id) return;
    Object.assign(state, { level: 'continent', continent: id, country: null, region: -1, tab: 'overview' });
    setHash(where);
  }
  render(true);
}

function fromHash() {
  const h = location.hash.slice(1).toLowerCase();
  if (!h || h === 'world') return nav('world');
  if (Object.values(CONTINENTS).some((c) => c.slug === h)) return nav(h);
  const m = h.match(/^([a-z]{2})(?:-r(\d+))?$/);
  if (m && meta(m[1].toUpperCase())) {
    const code = m[1].toUpperCase();
    const region = m[2] !== undefined && guide(code)?.regions?.[+m[2]] ? +m[2] : -1;
    return go(code, region);
  }
  return nav('world');
}

function onPanelClick(e) {
  const t = e.target.closest('[data-ph],[data-go],[data-nav],[data-tab],[data-reg],[data-ans],[data-next],[data-qk]');
  if (!t) return;
  if (t.dataset.ph) {
    const [g, i] = t.dataset.ph.split(':');
    openLightbox(+g, +i);
    return;
  }
  if (handleQuizClick(t)) return;
  if (t.dataset.tab) {
    state.tab = t.dataset.tab;
    render(false);
    const tabs = panel.querySelector('.tabs');
    if (tabs && tabs.getBoundingClientRect().top < 0) tabs.scrollIntoView({ block: 'start' });
    return;
  }
  if (t.dataset.reg !== undefined && !t.dataset.go) {
    go(state.country, +t.dataset.reg);
    return;
  }
  if (t.dataset.go) {
    go(t.dataset.go, -1, t.dataset.t);
    return;
  }
  if (t.dataset.nav) nav(t.dataset.nav);
}

function onKeydown(e) {
  if (e.target.closest('input') || !e.target.closest('.tabs')) return;
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  const tabs = [...panel.querySelectorAll('.tabs button')];
  const i = tabs.findIndex((b) => b.classList.contains('on'));
  state.tab = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length].dataset.tab;
  render(false);
  panel.querySelector(`.tabs button[data-tab="${state.tab}"]`)?.focus();
}

export function initRouter() {
  panel = $('#panel');
  panel.addEventListener('click', onPanelClick);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('hashchange', () => {
    if (ignoreNextHash) {
      ignoreNextHash = false;
      return;
    }
    fromHash();
  });
}

/** Show whatever the URL asks for. */
export const startRouting = () => fromHash();
