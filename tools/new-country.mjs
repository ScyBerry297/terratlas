#!/usr/bin/env node
/**
 * Creates a starter guide for a country and adds it to the manifest.
 *
 *   npm run new-country -- pt
 *   npm run new-country -- pt --continent europe     (override the continent folder)
 *
 * The new file is filled from data/countries-meta.json and marked with TODO notes,
 * which `npm run validate` lists as warnings until they are replaced.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const code = (args.find((a) => !a.startsWith('--')) || '').toUpperCase();
const continentArg = args.includes('--continent') ? args[args.indexOf('--continent') + 1] : null;
const CONTINENTS = ['europe', 'asia', 'africa', 'namerica', 'samerica', 'oceania'];

function fail(msg) {
  console.error(`\x1b[31m${msg}\x1b[0m`);
  process.exit(1);
}

if (!/^[A-Z]{2}$/.test(code))
  fail('Usage: npm run new-country -- <two-letter code> [--continent europe|asia|africa|namerica|samerica|oceania]');

const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/countries-meta.json'), 'utf8'));
const m = meta.find((x) => x.c === code);
if (!m)
  console.warn(
    `\x1b[33m${code} is not in data/countries-meta.json. The guide will be created, but the map has no shape for it.\x1b[0m`,
  );

/** Same rule as continentOf() in src/core/lookup.js. */
function continentFromMeta(x) {
  if (!x) return null;
  if (x.r === 'Americas') return x.s === 'South America' ? 'samerica' : 'namerica';
  return { Europe: 'europe', Asia: 'asia', Africa: 'africa', Oceania: 'oceania' }[x.r] || null;
}

const continent = continentArg || continentFromMeta(m);
if (!CONTINENTS.includes(continent))
  fail(`Cannot tell which continent ${code} belongs to. Pass --continent <${CONTINENTS.join('|')}>.`);

const manifestPath = path.join(ROOT, 'content/countries/index.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const lower = code.toLowerCase();
for (const [c, codes] of Object.entries(manifest))
  if (codes.includes(lower)) fail(`${code} already exists in content/countries/${c}/${lower}.json`);

const languages = m?.l?.length ? m.l.join(', ') : 'TODO';
const guide = {
  $schema: '../../../schemas/country.schema.json',
  code,
  name: m?.n || 'TODO',
  streetView: 'official',
  tells: ['TODO: the single quickest clue (driving side, line colours, script…)', 'TODO: a second strong clue'],
  language: {
    summary: `${languages}.`,
    sample: 'TODO: a few words you would see on signs',
    notes: ['TODO: letters or spellings that give it away'],
  },
  people: ['TODO: clothing, vehicles, daily life'],
  environment: ['TODO: landscape, vegetation, soil, sky'],
  roads: {
    lines: [{ centre: 'wd', edge: 'w', label: 'TODO: describe the usual markings' }],
    bollards: [],
    poles: [],
    notes: [],
  },
  coverageNotes: [],
  confusedWith: [],
  history: [],
  regions: [],
};
if (m?.ll) guide.center = m.ll;

const dir = path.join(ROOT, 'content/countries', continent);
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, `${lower}.json`);
fs.writeFileSync(file, `${JSON.stringify(guide, null, 2)}\n`);

manifest[continent] = [...(manifest[continent] || []), lower].sort();
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

console.log(`\x1b[32mCreated content/countries/${continent}/${lower}.json\x1b[0m and added it to the manifest.`);
console.log('Next: fill in the TODOs (see docs/CONTENT_GUIDE.md), then run npm run validate.');
