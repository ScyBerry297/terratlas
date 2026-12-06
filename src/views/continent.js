/**
 * Continent view: shared patterns for a continent, its sub-regions and country list.
 */
import { esc, fmt } from '../core/utils.js';
import { state } from '../core/state.js';
import { store } from '../core/store.js';
import { CONTINENTS } from '../core/config.js';
import { guide, nameOf, continentOf, drivesLeft } from '../core/lookup.js';
import { blocksHTML } from './blocks.js';
import { crumbsHTML, tabsHTML, sectionHTML, chipHTML } from './components.js';
import { photoGalleryHTML, pickPhotosAcrossCountries } from '../features/photos.js';
import { practiceView } from '../features/quiz.js';

export const CONTINENT_TABS = [
  ['overview', 'Overview'],
  ['language', 'Language & script'],
  ['people', 'People & culture'],
  ['climate', 'Climate & sky'],
  ['roads', 'Roads'],
  ['history', 'History'],
  ['countries', 'Countries'],
  ['practice', 'Practice'],
];

export function continentView() {
  if (!CONTINENT_TABS.some(([id]) => id === state.tab)) state.tab = 'overview';
  const id = state.continent;
  const C = store.continents[id] || { tabs: {}, groups: [] };
  const members = store.meta.filter((m) => continentOf(m.c) === id);
  const detailed = members.filter((m) => guide(m.c)).sort((a, b) => nameOf(a.c).localeCompare(nameOf(b.c)));
  const others = members.filter((m) => !guide(m.c) && m.ind).sort((a, b) => a.n.localeCompare(b.n));

  let html =
    crumbsHTML() +
    `<h2 style="font-size:clamp(32px,4vw,46px)">${esc(CONTINENTS[id].name)}</h2><p class="lead">${fmt(C.intro || '')}</p>` +
    `<div class="badges"><span class="bdg k">${detailed.length} detailed guides</span><span class="bdg">${detailed.filter((m) => guide(m.c).streetView === 'official').length} with official coverage</span><span class="bdg">${members.filter((m) => drivesLeft(m.c)).length} drive on the left</span></div>` +
    tabsHTML(CONTINENT_TABS);

  switch (state.tab) {
    case 'countries':
      html += sectionHTML(
        'Detailed country guides',
        `<div class="chipset">${detailed.map((m) => chipHTML(m.c)).join('')}</div>`,
      );
      if (C.groups?.length)
        html += sectionHTML(
          'Sub-regions',
          C.groups
            .map(
              (g) =>
                `<h4>${fmt(g.name)}</h4><p>${fmt(g.description)}</p><div class="chipset">${g.countries.map(chipHTML).join('')}</div>`,
            )
            .join(''),
        );
      if (others.length)
        html += sectionHTML(
          'Other countries (basic facts)',
          `<div class="chipset">${others.map((m) => chipHTML(m.c)).join('')}</div>`,
        );
      break;
    case 'practice': {
      const quiz = practiceView(id);
      return { html: html + quiz.html, after: quiz.after };
    }
    case 'overview':
      html += sectionHTML(
        `Real street photos from ${esc(CONTINENTS[id].name)}`,
        photoGalleryHTML(
          pickPhotosAcrossCountries((c) => continentOf(c) === id, 8),
          { showCountry: true },
        ),
      );
      html += blocksHTML(C.tabs.overview);
      break;
    default:
      html += blocksHTML(C.tabs[state.tab]);
  }
  return { html };
}
