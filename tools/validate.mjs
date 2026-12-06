#!/usr/bin/env node
/**
 * Checks every content file before it ships.
 *
 *   npm run validate            errors fail the run, warnings are printed
 *   npm run validate -- --strict   warnings fail the run too
 *
 * 1. Shape: each file against its JSON Schema in schemas/.
 * 2. Links: manifest <-> files, country codes, look-alike codes, photo files.
 * 3. Sense checks: swapped coordinates, history order, unbalanced **bold**, drafting notes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = (p) => path.relative(ROOT, p);
const readJSON = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const STRICT = process.argv.includes('--strict');

const errors = [];
const warnings = [];
const error = (file, msg) => errors.push(`${file}: ${msg}`);
const warn = (file, msg) => warnings.push(`${file}: ${msg}`);

/* ---------- schemas ---------- */
const ajv = new Ajv2020({ allErrors: true, strict: false });
for (const f of fs.readdirSync(path.join(ROOT, 'schemas'))) ajv.addSchema(readJSON(path.join(ROOT, 'schemas', f)));
const validators = {
  country: ajv.getSchema('https://terratlas.app/schemas/country.schema.json'),
  continent: ajv.getSchema('https://terratlas.app/schemas/continent.schema.json'),
  world: ajv.getSchema('https://terratlas.app/schemas/world.schema.json'),
  photos: ajv.getSchema('https://terratlas.app/schemas/photos.schema.json'),
};

function checkSchema(kind, file, data) {
  const validate = validators[kind];
  if (validate(data)) return;
  // if/then schemas report the same problem twice; keep the most specific messages.
  const seen = new Set();
  for (const e of validate.errors) {
    if (e.keyword === 'if' || e.keyword === 'anyOf') continue;
    const where = e.instancePath || '(root)';
    const extra = e.params?.additionalProperty
      ? ` "${e.params.additionalProperty}"`
      : e.params?.allowedValues
        ? ` (${e.params.allowedValues.join(', ')})`
        : '';
    const msg = `${where} ${e.message}${extra}`;
    if (!seen.has(msg)) {
      seen.add(msg);
      error(file, msg);
    }
  }
}

/** Load a JSON file, recording a parse error instead of crashing. */
function load(p) {
  try {
    return readJSON(p);
  } catch (e) {
    error(rel(p), `invalid JSON: ${e.message}`);
    return null;
  }
}

/* ---------- reference data ---------- */
const meta = load(path.join(ROOT, 'data/countries-meta.json')) || [];
const metaByCode = Object.fromEntries(meta.map((m) => [m.c, m]));
const known = (code) => Boolean(metaByCode[code]);

const CONTINENTS = ['europe', 'asia', 'africa', 'namerica', 'samerica', 'oceania'];
const countriesDir = path.join(ROOT, 'content/countries');
const manifest = load(path.join(countriesDir, 'index.json')) || {};

/* ---------- helpers for sense checks ---------- */
const toRad = (d) => (d * Math.PI) / 180;
function distanceKm([lat1, lon1], [lat2, lon2]) {
  const a =
    Math.sin(toRad(lat2 - lat1) / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(toRad(lon2 - lon1) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

const DRAFT_MARKERS = [/\bTODO\b/, /\bFIXME\b/, /\?\?/, /\? —/, /\bcheck\b\s*$/i, /\bTBD\b/];

/** Walk every string in a value, calling fn(text, jsonPath). */
function eachString(value, fn, at = '') {
  if (typeof value === 'string') fn(value, at);
  else if (Array.isArray(value)) value.forEach((v, i) => eachString(v, fn, `${at}/${i}`));
  else if (value && typeof value === 'object')
    for (const [k, v] of Object.entries(value))
      if (k !== '$schema' && k !== '$comment') eachString(v, fn, `${at}/${k}`);
}

function checkText(file, data) {
  eachString(data, (text, at) => {
    if ((text.match(/\*\*/g) || []).length % 2) warn(file, `${at} has an unclosed **bold**`);
    if ((text.match(/__/g) || []).length % 2) warn(file, `${at} has an unclosed __italic__`);
    for (const re of DRAFT_MARKERS)
      if (re.test(text)) {
        warn(file, `${at} looks like a drafting note: "${text.slice(0, 60)}"`);
        break;
      }
  });
}

/** Collect every country code a block list mentions (countries blocks, flag figures). */
function codesInBlocks(blocks, out = []) {
  for (const b of blocks || []) {
    if (b.type === 'countries') out.push(...(b.codes || []));
    if (b.type === 'figures') for (const f of b.items || []) if (f.kind === 'flag') out.push(f.spec);
  }
  return out;
}

function checkCodes(file, codes, what) {
  for (const c of codes) if (!known(c)) error(file, `${what} uses unknown country code "${c}"`);
}

/* ---------- 1. manifest and country files ---------- */
const guides = {};
const listed = new Set();
for (const [continent, codes] of Object.entries(manifest)) {
  if (!CONTINENTS.includes(continent)) error('content/countries/index.json', `unknown continent folder "${continent}"`);
  for (const code of codes) {
    if (code !== code.toLowerCase()) error('content/countries/index.json', `"${code}" should be lower case`);
    if (listed.has(code)) error('content/countries/index.json', `"${code}" is listed twice`);
    listed.add(code);
    const p = path.join(countriesDir, continent, `${code}.json`);
    if (!fs.existsSync(p)) {
      error('content/countries/index.json', `lists ${continent}/${code}.json, which does not exist`);
      continue;
    }
    const g = load(p);
    if (g) guides[g.code] = { g, file: rel(p) };
  }
}
for (const continent of fs.readdirSync(countriesDir)) {
  const dir = path.join(countriesDir, continent);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json')) continue;
    const code = f.replace(/\.json$/, '');
    if (!(manifest[continent] || []).includes(code))
      error(
        rel(path.join(dir, f)),
        'is not listed in content/countries/index.json (run npm run new-country, or add it by hand)',
      );
  }
}

for (const [code, { g, file }] of Object.entries(guides)) {
  checkSchema('country', file, g);
  checkText(file, g);
  const expected = path.basename(file, '.json').toUpperCase();
  if (g.code !== expected) error(file, `code "${g.code}" does not match the file name (${expected})`);
  const m = metaByCode[code];
  if (!m) warn(file, `"${code}" is not in data/countries-meta.json, so it has no map shape or facts`);
  else if (m.n !== g.name && m.of !== g.name)
    warn(file, `name "${g.name}" differs from the metadata name "${m.n}" (fine if intended)`);

  for (const cw of g.confusedWith || []) {
    if (!known(cw.code)) error(file, `confusedWith uses unknown code "${cw.code}"`);
    if (cw.code === code) error(file, 'confusedWith lists the country itself');
  }
  checkCodes(file, codesInBlocks(g.language?.blocks), 'language.blocks');
  checkCodes(file, codesInBlocks(g.peopleBlocks), 'peopleBlocks');
  checkCodes(file, codesInBlocks(g.historyBlocks), 'historyBlocks');

  // Region pins: catch [lon, lat] mix-ups by comparing with the country's centre.
  const home = g.center || m?.ll;
  (g.regions || []).forEach((r, i) => {
    if (!home || !Array.isArray(r.center) || r.center.length !== 2) return;
    const d = distanceKm(home, r.center);
    const swapped = Math.abs(r.center[1]) <= 90 ? distanceKm(home, [r.center[1], r.center[0]]) : Infinity;
    if (swapped < d / 4 && swapped < 1500)
      warn(file, `regions/${i} "${r.name}" centre looks like [lon, lat]; Terratlas uses [lat, lon]`);
  });

  // History: years in range and in order.
  const thisYear = new Date().getFullYear();
  let last = -Infinity;
  (g.history || []).forEach((h, i) => {
    if (typeof h.year !== 'number') return;
    if (h.year > thisYear + 10 || h.year < -5000) error(file, `history/${i} year ${h.year} is out of range`);
    if (h.year < last) warn(file, `history/${i} (${h.year}) is out of order`);
    last = h.year;
  });
}

/* ---------- 2. continents and world ---------- */
for (const continent of Object.keys(manifest)) {
  const p = path.join(ROOT, 'content/continents', `${continent}.json`);
  if (!fs.existsSync(p)) {
    error(rel(p), 'is missing (every continent in the manifest needs one)');
    continue;
  }
  const c = load(p);
  if (!c) continue;
  checkSchema('continent', rel(p), c);
  checkText(rel(p), c);
  if (c.id !== continent) error(rel(p), `id "${c.id}" does not match the file name`);
  for (const blocks of Object.values(c.tabs || {})) checkCodes(rel(p), codesInBlocks(blocks), 'a tab');
  for (const grp of c.groups || []) checkCodes(rel(p), grp.countries, `group "${grp.name}"`);
}

const worldFile = path.join(ROOT, 'content/world.json');
const world = load(worldFile);
if (world) {
  checkSchema('world', rel(worldFile), world);
  checkText(rel(worldFile), world);
  for (const blocks of Object.values(world.tabs || {})) checkCodes(rel(worldFile), codesInBlocks(blocks), 'a tab');
}

/* ---------- 3. photos ---------- */
const photosFile = path.join(ROOT, 'content/photos.json');
const photos = load(photosFile) || [];
checkSchema('photos', rel(photosFile), photos);
const photoDir = path.join(ROOT, 'assets/photos');
const onDisk = new Set(fs.existsSync(photoDir) ? fs.readdirSync(photoDir) : []);
const seenFiles = new Set();
const seenSources = new Set();
photos.forEach((p, i) => {
  const at = `${rel(photosFile)} [${i}] ${p.file}`;
  if (seenFiles.has(p.file)) error(at, 'file is listed twice');
  seenFiles.add(p.file);
  if (!onDisk.has(p.file)) error(at, 'image is missing from assets/photos/');
  if (p.country && !known(p.country)) error(at, `unknown country "${p.country}"`);
  if (p.sourceId) {
    if (seenSources.has(p.sourceId)) warn(at, `sourceId ${p.sourceId} appears twice (duplicate photo?)`);
    seenSources.add(p.sourceId);
  }
  const m = metaByCode[p.country];
  if (
    m &&
    Array.isArray(p.ll) &&
    distanceKm(m.ll, p.ll) > 5000 &&
    !guides[p.country]?.g.regions?.some((r) => distanceKm(r.center, p.ll) < 1500)
  ) {
    warn(
      at,
      `is ${Math.round(distanceKm(m.ll, p.ll))} km from the centre of ${p.country}; check the country or coordinates`,
    );
  }
});
for (const f of onDisk)
  if (/\.(jpe?g|png|webp)$/i.test(f) && !seenFiles.has(f))
    warn(`assets/photos/${f}`, 'is not listed in content/photos.json (it will never be shown)');

/* ---------- 4. generated data ---------- */
for (const f of ['data/countries-meta.json', 'data/flags.json', 'data/geo/world.json', 'data/geo/admin1-index.json']) {
  if (!fs.existsSync(path.join(ROOT, f))) error(f, 'is missing (run npm run data:geo)');
}
const a1Index = fs.existsSync(path.join(ROOT, 'data/geo/admin1-index.json'))
  ? load(path.join(ROOT, 'data/geo/admin1-index.json'))
  : {};
for (const bundle of new Set(Object.values(a1Index || {}))) {
  if (!fs.existsSync(path.join(ROOT, `data/geo/admin1-${bundle}.json`)))
    error('data/geo/admin1-index.json', `points to admin1-${bundle}.json, which does not exist`);
}

/* ---------- report ---------- */
const countryCount = Object.keys(guides).length;
const regionCount = Object.values(guides).reduce((n, { g }) => n + (g.regions?.length || 0), 0);
if (warnings.length) {
  console.log(`\n\x1b[33m${warnings.length} warning(s)\x1b[0m`);
  for (const w of warnings) console.log(`  ⚠ ${w}`);
}
if (errors.length) {
  console.log(`\n\x1b[31m${errors.length} error(s)\x1b[0m`);
  for (const e of errors) console.log(`  ✖ ${e}`);
}
console.log(
  `\nChecked ${countryCount} countries, ${regionCount} regions, ${Object.keys(manifest).length} continents and ${photos.length} photos.`,
);
if (errors.length || (STRICT && warnings.length)) {
  console.log('\x1b[31mValidation failed.\x1b[0m');
  process.exit(1);
}
console.log('\x1b[32mAll content is valid.\x1b[0m');
