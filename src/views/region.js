/**
 * Region view: clues for one part of a country, nearby photos and Street View links.
 */
import { esc, fmt } from '../core/utils.js';
import { state } from '../core/state.js';
import { guide, nameOf, flagSrc } from '../core/lookup.js';
import { figureGridHTML, skySVG, skyText } from '../illustrations/index.js';
import { crumbsHTML, sectionHTML, listHTML } from './components.js';
import { photosForRegion, photoGalleryHTML } from '../features/photos.js';

export function regionView() {
  const code = state.country;
  const g = guide(code);
  const r = g.regions[state.region];
  const [lat, lon] = r.center;
  const streetView = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lon}`;
  const maps = `https://www.google.com/maps/@${lat},${lon},9z`;
  const commons = `https://commons.wikimedia.org/w/index.php?search=${encodeURIComponent(`${r.name} ${nameOf(code)}`)}&title=Special:MediaSearch&type=image`;

  let html =
    crumbsHTML() +
    `<div class="hero"><img class="flag" src="${flagSrc(code)}" alt=""><div><h2>${esc(r.name)}</h2><p>${esc(nameOf(code))} · ${lat.toFixed(2)}, ${lon.toFixed(2)}</p></div></div>` +
    sectionHTML('How to recognise it', listHTML(r.clues));
  const photos = photosForRegion(code, state.region);
  if (photos.length) html += sectionHTML('Real photos near here', photoGalleryHTML(photos));
  if (r.figures) html += figureGridHTML(r.figures);
  html += sectionHTML(
    'Sun & sky here',
    `<div class="plates wide"><figure class="pl">${skySVG(lat)}<figcaption><b class="h">Midday sun at ${Math.abs(lat).toFixed(0)}°${lat >= 0 ? 'N' : 'S'}</b></figcaption></figure></div><p>${fmt(skyText(lat))}</p>`,
  );
  if (g.tells)
    html += `<details class="sec"><summary style="cursor:pointer;font-weight:700;font-size:18px;min-height:40px">${esc(nameOf(code))}: country-wide tells</summary>${listHTML(g.tells)}</details>`;
  html += sectionHTML(
    'See it for real',
    `<div class="links"><a href="${streetView}" target="_blank" rel="noopener">Street View near here</a><a href="${maps}" target="_blank" rel="noopener">Google Maps</a><a href="${commons}" target="_blank" rel="noopener">Photos of ${esc(r.name)}</a></div>`,
  );

  const n = g.regions.length;
  const prev = (state.region - 1 + n) % n;
  const next = (state.region + 1) % n;
  html += sectionHTML(
    'Other regions',
    `<div class="chipset">${g.regions.map((x, i) => (i === state.region ? '' : `<button class="chip" data-reg="${i}" style="padding-left:12px">${esc(x.name)}</button>`)).join('')}</div>`,
  );
  html += `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:18px"><button class="btn alt" data-reg="${prev}">← ${esc(g.regions[prev].name)}</button><button class="btn alt" data-reg="${next}">${esc(g.regions[next].name)} →</button><button class="btn" data-go="${code}" data-t="regions">All regions</button></div>`;
  return { html };
}
