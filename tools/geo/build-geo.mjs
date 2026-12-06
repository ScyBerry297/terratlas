#!/usr/bin/env node
/**
 * Rebuilds the generated files in data/ from open datasets.
 *
 *   npm run data:geo                                  everything (downloads Natural Earth admin-1, ~40 MB)
 *   npm run data:geo -- --only world,meta,flags       skip the state/province borders
 *   npm run data:geo -- --admin1 ./ne_10m_admin_1_states_provinces.geojson   use a local copy
 *
 * Outputs
 *   data/geo/world.json          country shapes (world-atlas 50m TopoJSON, ids = ISO alpha-2)
 *   data/countries-meta.json     facts per country (world-countries)
 *   data/flags.json              optimised SVG flags keyed by lower-case code (flag-icons)
 *   data/geo/admin1-<continent>.json + admin1-index.json
 *                                state/province borders for every country with a guide (Natural Earth)
 *
 * The dependencies live in tools/geo/package.json; `npm run data:geo` installs them first.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const DATA = path.join(ROOT, 'data');
const ADMIN1_URL =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';

const args = process.argv.slice(2);
const opt = (name) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : null);
const only = new Set((opt('only') || 'world,meta,flags,admin1').split(','));
const write = (file, data) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data));
  console.log(`  wrote ${path.relative(ROOT, file)} (${(fs.statSync(file).size / 1024).toFixed(0)} KB)`);
};

const countries = require('world-countries');
const alpha3to2 = Object.fromEntries(countries.map((c) => [c.cca3, c.cca2]));

/* ---------- world shapes ---------- */
// Shapes that world-countries has no numeric code for.
const SHAPE_FIXES = {
  Somaliland: 'SO',
  Kosovo: 'XK',
  'N. Cyprus': 'CY',
  'Indian Ocean Ter.': 'CX',
  'Siachen Glacier': 'IN',
};
let onMap = new Set();
if (only.has('world') || only.has('meta')) {
  const topo = JSON.parse(fs.readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8'));
  const byNumeric = Object.fromEntries(countries.map((c) => [c.ccn3, c]));
  for (const g of topo.objects.countries.geometries) {
    g.id = byNumeric[g.id]?.cca2 || SHAPE_FIXES[g.properties?.name];
    delete g.properties;
  }
  onMap = new Set(topo.objects.countries.geometries.map((g) => g.id));
  if (only.has('world')) {
    console.log('World shapes');
    write(path.join(DATA, 'geo/world.json'), topo);
  }
}

/* ---------- country facts ---------- */
if (only.has('meta')) {
  console.log('Country facts');
  // Short keys keep the file small; see docs/ARCHITECTURE.md for what each one means.
  const meta = countries.map((c) => ({
    c: c.cca2,
    n: c.name.common,
    of: c.name.official,
    cap: (c.capital || []).join(', '),
    r: c.region,
    s: c.subregion,
    l: Object.values(c.languages || {}),
    ll: c.latlng.map((x) => +x.toFixed(2)),
    a: c.area,
    tld: (c.tld || []).join(' '),
    idd: c.idd?.root ? c.idd.root + ((c.idd.suffixes || []).length === 1 ? c.idd.suffixes[0] : '') : '',
    b: (c.borders || []).map((x) => alpha3to2[x]).filter(Boolean),
    dm: c.demonyms?.eng?.m || '',
    cur: Object.entries(c.currencies || {}).map(([k, v]) => `${v.name} (${k})`),
    ind: c.independent ? 1 : 0,
    ll2: c.landlocked ? 1 : 0,
    m: onMap.has(c.cca2) ? 1 : 0,
  }));
  write(path.join(DATA, 'countries-meta.json'), meta);
  const missing = meta.filter((m) => !m.m).map((m) => m.c);
  if (missing.length) console.log(`  no map shape (shown as dots if a guide sets showDot): ${missing.join(' ')}`);
}

/* ---------- flags ---------- */
if (only.has('flags')) {
  console.log('Flags');
  const { optimize } = await import('svgo');
  const dir = path.join(path.dirname(require.resolve('flag-icons/package.json')), 'flags/4x3');
  const flags = {};
  for (const c of countries) {
    const file = path.join(dir, `${c.cca2.toLowerCase()}.svg`);
    if (!fs.existsSync(file)) continue;
    const { data } = optimize(fs.readFileSync(file, 'utf8'), {
      multipass: true,
      plugins: ['preset-default', 'removeDimensions', { name: 'removeAttrs', params: { attrs: 'id' } }],
    });
    flags[c.cca2.toLowerCase()] = data;
  }
  write(path.join(DATA, 'flags.json'), flags);
}

/* ---------- state / province borders ---------- */
if (only.has('admin1')) {
  console.log('State and province borders');
  const mapshaper = (await import('mapshaper')).default;
  let source = opt('admin1');
  if (!source) {
    source = path.join(HERE, '.cache', 'ne_10m_admin_1_states_provinces.geojson');
    if (!fs.existsSync(source)) {
      console.log(`  downloading Natural Earth admin-1 (about 40 MB)…`);
      const res = await fetch(ADMIN1_URL);
      if (!res.ok) throw new Error(`Download failed (${res.status}). Pass --admin1 <file> with a local copy.`);
      fs.mkdirSync(path.dirname(source), { recursive: true });
      fs.writeFileSync(source, Buffer.from(await res.arrayBuffer()));
    }
  }
  const all = JSON.parse(fs.readFileSync(source, 'utf8'));

  // Only countries with a guide need borders, grouped by the guide's continent folder.
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/countries/index.json'), 'utf8'));
  const continentOf = {};
  for (const [continent, codes] of Object.entries(manifest))
    for (const c of codes) continentOf[c.toUpperCase()] = continent;

  const byCountry = {};
  for (const f of all.features) {
    const code = f.properties.iso_a2;
    if (continentOf[code])
      (byCountry[code] ||= []).push({
        type: 'Feature',
        properties: { n: f.properties.name || '' },
        geometry: f.geometry,
      });
  }

  const bundles = {};
  const index = {};
  for (const [code, features] of Object.entries(byCountry).sort()) {
    if (features.length < 2) continue; // one province draws no inner borders
    const out = await mapshaper.applyCommands(
      '-i a1.json -simplify 7% weighted keep-shapes -o format=topojson quantization=10000',
      {
        'a1.json': { type: 'FeatureCollection', features },
      },
    );
    const topo = JSON.parse(Object.values(out)[0]);
    (bundles[continentOf[code]] ||= {})[code] = topo;
    index[code] = continentOf[code];
  }
  // Remove bundles for continents that no longer have any borders.
  for (const f of fs.readdirSync(path.join(DATA, 'geo'))) {
    const m = f.match(/^admin1-(.+)\.json$/);
    if (m && m[1] !== 'index' && !bundles[m[1]]) fs.rmSync(path.join(DATA, 'geo', f));
  }
  for (const [continent, bundle] of Object.entries(bundles))
    write(path.join(DATA, `geo/admin1-${continent}.json`), bundle);
  write(path.join(DATA, 'geo/admin1-index.json'), index);
  console.log(`  ${Object.keys(index).length} countries have state/province borders`);
}

console.log('Done. Run npm run validate to check the content against the new data.');
