/**
 * Loads every data file into the store.
 *
 * Development: content is read file by file (content/countries/index.json lists them).
 * Production build: tools/build.mjs writes one bundle and sets window.TERRATLAS_CONFIG.contentBundle.
 */
import { store } from './store.js';

const config = Object.assign({ base: '', contentBundle: null }, window.TERRATLAS_CONFIG || {});
const url = (path) => config.base + path;

async function getJSON(path) {
  const res = await fetch(url(path));
  if (!res.ok) throw new Error(`Could not load ${path} (${res.status})`);
  return res.json();
}

/** Fetch JSON while reporting kilobytes received. */
async function getJSONWithProgress(path, label, onProgress) {
  const res = await fetch(url(path));
  if (!res.ok) throw new Error(`Could not load ${path} (${res.status})`);
  if (!res.body) return res.json();
  const reader = res.body.getReader();
  const chunks = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onProgress?.(`${label} ${(received / 1024).toFixed(0)} KB…`);
  }
  const all = new Uint8Array(received);
  let offset = 0;
  for (const c of chunks) {
    all.set(c, offset);
    offset += c.length;
  }
  return JSON.parse(new TextDecoder().decode(all));
}

/** Read guide content from individual source files. */
async function loadContentSources() {
  const manifest = await getJSON('content/countries/index.json');
  const entries = Object.entries(manifest).flatMap(([continent, codes]) => codes.map((c) => [continent, c]));
  const [countries, world, photos, ...continents] = await Promise.all([
    Promise.all(
      entries.map(([continent, c]) =>
        getJSON(`content/countries/${continent}/${c}.json`).then((g) => Object.assign(g, { continent })),
      ),
    ),
    getJSON('content/world.json'),
    getJSON('content/photos.json'),
    ...Object.keys(manifest).map((id) => getJSON(`content/continents/${id}.json`)),
  ]);
  return { countries, world, photos, continents };
}

/** Load everything the app needs. */
export async function loadAll(onProgress) {
  const [meta, worldTopo, flags, content] = await Promise.all([
    getJSON('data/countries-meta.json'),
    getJSONWithProgress('data/geo/world.json', 'Loading map', onProgress),
    getJSON('data/flags.json').catch(() => ({})),
    config.contentBundle ? getJSON(config.contentBundle) : loadContentSources(),
  ]);

  store.meta = meta;
  meta.forEach((m) => {
    store.metaByCode[m.c] = m;
  });
  store.worldTopo = worldTopo;
  store.flags = flags;
  content.countries.forEach((g) => {
    store.countries[g.code] = g;
  });
  content.continents.forEach((c) => {
    store.continents[c.id] = c;
  });
  store.world = content.world;
  store.photos = content.photos;

  // Guides for places missing from the metadata still need a minimal record.
  for (const g of content.countries) {
    if (!store.metaByCode[g.code]) {
      const m = {
        c: g.code,
        n: g.name,
        ll: g.center || [0, 0],
        l: [],
        b: [],
        cur: [],
        m: 0,
        a: 0,
        ind: 0,
        r: '',
        s: '',
      };
      store.metaByCode[g.code] = m;
      store.meta.push(m);
    }
  }
}

/** Path helper for asset URLs (photos, logo). */
export const assetUrl = (path) => url(path);
