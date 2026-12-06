/**
 * World view: global patterns, scripts, roads, history and the practice quiz.
 */
import { esc, fmt } from '../core/utils.js';
import { state } from '../core/state.js';
import { store } from '../core/store.js';
import { CONTINENTS, OLYMPICS, WORLD_CUPS } from '../core/config.js';
import { meta, nameOf, flagSrc } from '../core/lookup.js';
import { blocksHTML } from './blocks.js';
import { crumbsHTML, tabsHTML, sectionHTML } from './components.js';
import { photoGalleryHTML, pickPhotosAcrossCountries, countriesWithPhotos, creditsHTML } from '../features/photos.js';
import { practiceView } from '../features/quiz.js';

export const WORLD_TABS = [
  ['start', 'Start here'],
  ['scripts', 'Scripts & languages'],
  ['roads', 'Roads & lines'],
  ['furniture', 'Bollards & poles'],
  ['signs', 'Signs & plates'],
  ['sky', 'Sky, climate & nature'],
  ['history', 'History & TimeGuessr'],
  ['practice', 'Practice'],
];

function eventsHTML() {
  const olympics = `<div class="scroll"><table class="t"><thead><tr><th>Year</th><th>Games</th><th>City</th><th>Country</th></tr></thead><tbody>${OLYMPICS.map(([y, kind, city, cc]) => `<tr><td>${y}</td><td>${kind === 'S' ? 'Summer' : 'Winter'}</td><td>${esc(city)}</td><td><button class="chip" data-go="${cc}" style="min-height:32px"><img src="${flagSrc(cc)}" alt="">${esc(nameOf(cc))}</button></td></tr>`).join('')}</tbody></table></div>`;
  const cups = `<div class="chipset">${WORLD_CUPS.map(([y, hosts, note]) => `<span class="bdg">${y} · ${esc(hosts.split(' ').filter(meta).map(nameOf).join(' + '))}${note ? ` (${esc(note)})` : ''}</span>`).join('')}</div>`;
  return sectionHTML('Olympic Games hosts (dating anchors)', olympics) + sectionHTML('FIFA World Cup hosts', cups);
}

export function worldView() {
  if (!WORLD_TABS.some(([id]) => id === state.tab)) state.tab = 'start';
  const W = store.world;
  let html =
    crumbsHTML() +
    `<h2 style="font-size:clamp(32px,4vw,46px)">${fmt(W.title)}</h2><p class="lead">${fmt(W.intro)}</p>` +
    `<div class="chipset">${Object.entries(CONTINENTS)
      .map(
        ([, c]) =>
          `<button class="chip" data-nav="${c.slug}" style="padding-left:10px"><i style="width:12px;height:12px;border-radius:3px;background:${c.color};display:inline-block"></i>${esc(c.name)}</button>`,
      )
      .join('')}</div>` +
    tabsHTML(WORLD_TABS);

  if (state.tab === 'practice') {
    const quiz = practiceView(null);
    return { html: html + quiz.html, after: quiz.after };
  }
  if (state.tab === 'history') html += blocksHTML(W.tabs.history) + eventsHTML();
  else if (state.tab === 'start') {
    html += sectionHTML(
      'From the road: real street photos',
      `<p>A random handful from ${countriesWithPhotos().length} countries — tap one to enlarge, or open the Practice tab for a real-photo quiz.</p>` +
        photoGalleryHTML(
          pickPhotosAcrossCountries(() => true, 8),
          { showCountry: true },
        ),
    );
    html += blocksHTML(W.tabs.start) + creditsHTML();
  } else html += blocksHTML(W.tabs[state.tab]);
  return { html };
}
