/**
 * Terratlas entry point: load data, then start the map, search, photo viewer and router.
 */
import { $ } from './core/utils.js';
import { loadAll } from './core/loader.js';
import { initStackedTables } from './core/tables.js';
import { indexPhotos, initLightbox } from './features/photos.js';
import { initSearch } from './features/search.js';
import { initMap } from './map/map.js';
import { initRouter, startRouting } from './router.js';

async function boot() {
  const status = $('#loading');
  try {
    await loadAll((message) => {
      status.textContent = message;
    });
    status.remove();
    indexPhotos();
    initStackedTables();
    initLightbox();
    initMap();
    initSearch();
    initRouter();
    startRouting();
  } catch (err) {
    status.textContent = 'Terratlas could not load its data. Reload the page to try again.';
    console.error(err);
  }
}

boot();
