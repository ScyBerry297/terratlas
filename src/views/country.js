/**
 * Country view: tells, language, culture, climate, roads, coverage, history and regions.
 * Each tab is a function in COUNTRY_TABS, so new tabs can be added in one place.
 */
import { esc, fmt } from '../core/utils.js';
import { state } from '../core/state.js';
import { CONTINENTS, SCRIPT_FAMILIES, OLYMPICS, WORLD_CUPS, EU_ACCESSION, EURO_ADOPTION } from '../core/config.js';
import {
  guide,
  meta,
  nameOf,
  continentOf,
  drivesLeft,
  scriptOf,
  centreLineKind,
  coverageOf,
  flagSrc,
} from '../core/lookup.js';
import { figureHTML, figureGridHTML, scriptSampleHTML, skySVG, skyText, lineCaption } from '../illustrations/index.js';
import { blocksHTML } from './blocks.js';
import {
  crumbsHTML,
  tabsHTML,
  sectionHTML,
  listHTML,
  chipHTML,
  timelineHTML,
  coverageBadge,
  studyLinksHTML,
} from './components.js';
import { photosForCountry, photoGalleryHTML } from '../features/photos.js';

/** "Latin" -> "Latin script"; names that already say script or characters stay as they are. */
const scriptLabel = (id) => {
  const name = SCRIPT_FAMILIES[id][0];
  return /script|characters|Hangul|Brahmic|Japanese/i.test(name) ? name : `${name} script`;
};

/** Timeline entries generated from global lists (Olympics, World Cups, EU, euro). */
export function automaticHistory(code) {
  const out = [];
  OLYMPICS.filter((o) => o[3] === code).forEach(([year, kind, city]) =>
    out.push({ year, event: `Hosts the ${kind === 'S' ? 'Summer' : 'Winter'} Olympics in ${city}`, tag: 'Olympics' }),
  );
  WORLD_CUPS.filter((w) => w[1].split(' ').includes(code)).forEach(([year]) =>
    out.push({ year, event: 'Hosts (or co-hosts) the FIFA World Cup', tag: 'World Cup' }),
  );
  if (EU_ACCESSION[code])
    out.push({
      year: EU_ACCESSION[code],
      event:
        code === 'GB'
          ? 'Joins the European Communities (leaves the EU in 2020)'
          : 'Joins the European Communities / EU',
      tag: 'EU',
    });
  if (EURO_ADOPTION[code])
    out.push({
      year: EURO_ADOPTION[code],
      event: 'Euro notes and coins replace the old currency — prices on signs change',
      tag: 'Euro',
    });
  return out;
}

/** Up to six drawings summarising a country's road furniture. */
function quickFigures(g) {
  const r = g.roads || {};
  const figs = [];
  (r.lines || []).slice(0, 2).forEach((spec) => figs.push({ kind: 'roadLines', spec, caption: spec.label || '' }));
  (r.bollards || [])
    .slice(0, 2)
    .forEach((spec) => figs.push({ kind: 'bollard', spec, caption: spec.label || 'Bollard' }));
  if (r.warningSign) figs.push({ kind: 'warningSign', spec: r.warningSign, caption: 'Warning sign' });
  if (r.stopSign) figs.push({ kind: 'stopSign', spec: r.stopSign, caption: 'Stop sign' });
  if (r.plate) figs.push({ kind: 'plate', spec: r.plate, caption: r.plate.label || 'Number plates' });
  (r.poles || [])
    .slice(0, 1)
    .forEach((spec) => figs.push({ kind: 'pole', spec, caption: spec.label || 'Utility pole' }));
  return figs.slice(0, 6);
}

const latitudeOf = (code) => (guide(code)?.center || meta(code)?.ll || [0])[0];

function snapshotTab(code, g, m) {
  let html = '';
  if (g?.tells) html += `<div class="callout"><h3>Five-second tells</h3>${listHTML(g.tells)}</div>`;
  const photos = photosForCountry(code);
  if (photos.length) html += sectionHTML('Real street photos', photoGalleryHTML(photos));
  if (g) html += sectionHTML('Drawn specimens', figureGridHTML(quickFigures(g)));
  if (!g) {
    const cont = continentOf(code);
    html += `<p class="lead">No detailed guide for ${esc(nameOf(code))} yet${cont ? ` — use the ${esc(CONTINENTS[cont].name)} guide for regional patterns` : ''}. The facts below still help: language, script, driving side, domain and phone code show up on signs and shopfronts.</p>`;
  }
  html += sectionHTML(
    'Quick facts',
    `<dl class="kv"><dt>Languages</dt><dd>${esc(g?.language?.summary || (m.l || []).join(', ') || '—')}</dd><dt>Currency</dt><dd>${esc((m.cur || []).join(', ') || '—')}</dd><dt>Web domain</dt><dd>${esc(m.tld || '—')}</dd><dt>Phone code</dt><dd>${esc(m.idd || '—')}</dd><dt>Area</dt><dd>${m.a ? `${Math.round(m.a).toLocaleString()} km²` : '—'}</dd></dl>`,
  );
  if (m.b?.length) html += sectionHTML('Neighbours', `<div class="chipset">${m.b.map(chipHTML).join('')}</div>`);
  if (g?.confusedWith?.length) {
    html += sectionHTML(
      'Often confused with',
      g.confusedWith
        .map(
          (v) =>
            `<div class="vs"><button class="chip" data-go="${v.code}" style="min-height:34px;margin-bottom:4px"><img src="${flagSrc(v.code)}" alt="">${esc(nameOf(v.code))}</button><div>${fmt(v.how)}</div></div>`,
        )
        .join(''),
    );
  }
  html += sectionHTML(
    'Look at real photos',
    `${studyLinksHTML(code)}<p class="note">Links open outside this page. Street View links for each region are on the Regions tab.</p>`,
  );
  return html;
}

function languageTab(code, g) {
  const L = g.language || {};
  let html = sectionHTML('Languages', `<p class="lead">${fmt(L.summary || '')}</p>`);
  if (L.sample)
    html += sectionHTML(
      'What the writing looks like',
      scriptSampleHTML({
        text: L.sample,
        caption: L.sampleCaption || 'Typical words you will see on signs and shopfronts',
        letters: L.letters,
      }),
    );
  if (L.notes) html += sectionHTML('How to recognise it', listHTML(L.notes));
  return html + blocksHTML(L.blocks);
}

const peopleTab = (code, g) =>
  sectionHTML('People, culture & daily life', listHTML(g.people)) + blocksHTML(g.peopleBlocks);

function climateTab(code, g) {
  const lat = latitudeOf(code);
  let html = g?.environment ? sectionHTML('Climate, landscape & vegetation', listHTML(g.environment)) : '';
  html += sectionHTML(
    'Sun & sky',
    `<div class="plates wide"><figure class="pl">${skySVG(lat)}<figcaption><b class="h">Midday sun at ${Math.abs(lat).toFixed(0)}°${lat >= 0 ? 'N' : 'S'}</b>Facing the equator side</figcaption></figure></div><p>${fmt(skyText(lat))}</p>`,
  );
  return html;
}

function roadsTab(code, g) {
  const r = g.roads || {};
  const photos = photosForCountry(code);
  let html = photos.length ? sectionHTML('On the road — real photos', photoGalleryHTML(photos)) : '';
  if (r.lines?.length)
    html += sectionHTML(
      'Road lines',
      figureGridHTML(
        r.lines.map((spec) => ({ kind: 'roadLines', spec, title: spec.label, caption: lineCaption(spec) })),
      ),
    );
  if (r.bollards?.length)
    html += sectionHTML(
      'Bollards',
      figureGridHTML(r.bollards.map((spec) => ({ kind: 'bollard', spec, title: spec.label || '' }))),
    );
  if (r.poles?.length)
    html += sectionHTML(
      'Utility poles',
      figureGridHTML(r.poles.map((spec) => ({ kind: 'pole', spec, title: spec.label || '' }))),
    );
  const signs = [];
  if (r.warningSign) signs.push({ kind: 'warningSign', spec: r.warningSign, caption: 'Warning sign' });
  if (r.stopSign) signs.push({ kind: 'stopSign', spec: r.stopSign, caption: 'Stop sign' });
  if (r.speedSign) signs.push({ kind: 'speedSign', spec: r.speedSign, caption: 'Speed limit' });
  (r.directionSigns || []).forEach((spec) =>
    signs.push({ kind: 'directionSign', spec, title: spec.label || 'Direction sign' }),
  );
  if (signs.length) html += sectionHTML('Signs', figureGridHTML(signs));
  if (r.plate)
    html += sectionHTML(
      'Number plates',
      figureGridHTML([{ kind: 'plate', spec: r.plate, title: r.plate.label || '' }], true),
    );
  if (r.notes) html += sectionHTML('Road notes', listHTML(r.notes));
  return (
    html +
    '<p class="note">Drawings are simplified specimens made from each country’s typical spec — variants exist, so treat them as a starting point and check the photo links on the Snapshot tab.</p>'
  );
}

const coverageTab = (code, g) =>
  sectionHTML('Google Street View coverage', listHTML(g.coverageNotes) || '<p>No notes.</p>') +
  '<p class="note">Car and camera details (“meta”) change whenever Google drives a new generation of imagery, so trust road furniture and language first.</p>';

function historyTab(code, g) {
  const items = (g?.history || []).concat(automaticHistory(code));
  let html = items.length
    ? sectionHTML('Timeline', timelineHTML(items))
    : `<p>No timeline for ${esc(nameOf(code))} yet — the continent’s History tab covers the regional story.</p>`;
  if (g?.historyBlocks) html += blocksHTML(g.historyBlocks);
  return html;
}

const regionsTab = (code, g) =>
  sectionHTML(
    'Regions — tap one or click a pin on the map',
    `<div class="regs">${g.regions.map((r, i) => `<button class="reg" data-reg="${i}"><h4><i></i>${esc(r.name)}</h4><p>${fmt(r.clues[0] || '')}</p></button>`).join('')}</div>`,
  );

/**
 * Tab registry: id, label, renderer, and whether it applies to a given guide.
 * `needsGuide` tabs only appear for countries with a detailed guide.
 */
export const COUNTRY_TABS = [
  { id: 'snap', label: 'Snapshot', render: snapshotTab },
  { id: 'lang', label: 'Language & script', render: languageTab, when: (g) => g?.language },
  { id: 'people', label: 'People & culture', render: peopleTab, when: (g) => g?.people },
  { id: 'climate', label: 'Climate & sky', render: climateTab },
  { id: 'roads', label: 'Roads', render: roadsTab, when: (g) => g?.roads },
  { id: 'cov', label: 'Coverage', render: coverageTab, when: (g) => g?.coverageNotes },
  { id: 'history', label: 'History', render: historyTab },
  { id: 'regions', label: 'Regions', render: regionsTab, when: (g) => g?.regions?.length },
];

export function countryView() {
  const code = state.country;
  const g = guide(code);
  const m = meta(code) || { n: code, l: [], b: [], cur: [] };
  const tabs = COUNTRY_TABS.filter((t) => !t.when || t.when(g));
  if (!tabs.some((t) => t.id === state.tab)) state.tab = 'snap';
  const line = centreLineKind(code);

  let html =
    crumbsHTML() +
    `<div class="hero"><img class="flag" src="${flagSrc(code)}" alt="Flag of ${esc(nameOf(code))}"><div><h2>${esc(nameOf(code))}</h2><p>${esc(m.cap ? `Capital: ${m.cap}` : '')}${m.s ? ` · ${esc(m.s)}` : ''}</p></div></div>` +
    `<div class="badges">${coverageBadge(coverageOf(code))}<span class="bdg ${drivesLeft(code) ? 'y' : ''}">Drives on the ${drivesLeft(code) ? 'left' : 'right'}</span><span class="bdg">${esc(scriptLabel(scriptOf(code)))}</span>${line ? `<span class="bdg">${line === 'y' ? 'Yellow' : line === 'w' ? 'White' : 'Mixed'} centre lines</span>` : ''}${m.tld ? `<span class="bdg">${esc(m.tld.split(' ')[0])}</span>` : ''}${m.idd ? `<span class="bdg">${esc(m.idd)}</span>` : ''}</div>` +
    tabsHTML(tabs.map((t) => [t.id, t.label]));
  html += tabs.find((t) => t.id === state.tab).render(code, g, m);
  return { html };
}

export { figureHTML };
