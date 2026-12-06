#!/usr/bin/env node
/**
 * Builds the static site into dist/.
 *
 *   npm run build                 validate, then build
 *   node tools/build.mjs --sourcemap   also write source maps
 *
 * What it does:
 *   1. Bundles src/main.js (ES modules) into one minified script: dist/assets/app.<hash>.js
 *   2. Bundles styles/index.css and its @imports into dist/assets/app.<hash>.css
 *   3. Merges every content file into dist/data/content.bundle.json (one request instead of ~150)
 *   4. Copies data/, assets/ and vendor/ (JSON is minified on the way)
 *   5. Rewrites index.html between the build:css and build:app markers
 *
 * The output is plain static files: host it on GitHub Pages, Netlify, any web server,
 * or open it with `npm run preview`.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SOURCEMAP = process.argv.includes('--sourcemap');
const CONTENT_BUNDLE = 'data/content.bundle.json';

const readJSON = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const hash = (buf) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8);
const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
const started = Date.now();

/* ---------- 0. clean ---------- */
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
fs.mkdirSync(path.join(DIST, 'data'), { recursive: true });

/* ---------- 1 & 2. script and styles ---------- */
const js = await esbuild.build({
  entryPoints: [path.join(ROOT, 'src/main.js')],
  bundle: true,
  format: 'iife',
  minify: true,
  target: ['es2020'],
  sourcemap: SOURCEMAP,
  write: false,
  outfile: 'app.js',
  legalComments: 'none',
  // The built site reads all content from one file. Pages can still override this.
  banner: {
    js: `window.TERRATLAS_CONFIG=Object.assign({contentBundle:${JSON.stringify(CONTENT_BUNDLE)}},window.TERRATLAS_CONFIG);`,
  },
  logLevel: 'warning',
});
const css = await esbuild.build({
  entryPoints: [path.join(ROOT, 'styles/index.css')],
  bundle: true,
  minify: true,
  sourcemap: SOURCEMAP,
  write: false,
  outfile: 'app.css',
  logLevel: 'warning',
});

/** Write esbuild output under a content-hashed name so browsers never use a stale copy. */
function writeHashed(result, ext) {
  const main = result.outputFiles.find((f) => f.path.endsWith(`.${ext}`));
  const name = `app.${hash(main.contents)}.${ext}`;
  let text = main.text;
  const map = result.outputFiles.find((f) => f.path.endsWith(`.${ext}.map`));
  if (map) {
    fs.writeFileSync(path.join(DIST, 'assets', `${name}.map`), map.contents);
    text = text.replace(/sourceMappingURL=app\.(js|css)\.map/, `sourceMappingURL=${name}.map`);
  }
  fs.writeFileSync(path.join(DIST, 'assets', name), text);
  return { name, size: Buffer.byteLength(text) };
}
const appJs = writeHashed(js, 'js');
const appCss = writeHashed(css, 'css');

/* ---------- 3. content bundle ---------- */
const strip = ({ $schema, $comment, ...rest }) => rest;
const manifest = readJSON('content/countries/index.json');
const bundle = {
  builtAt: new Date().toISOString(),
  countries: Object.entries(manifest).flatMap(([continent, codes]) =>
    codes.map((c) => ({ ...strip(readJSON(`content/countries/${continent}/${c}.json`)), continent })),
  ),
  continents: Object.keys(manifest).map((id) => strip(readJSON(`content/continents/${id}.json`))),
  world: strip(readJSON('content/world.json')),
  photos: readJSON('content/photos.json'),
};
const bundleText = JSON.stringify(bundle);
fs.writeFileSync(path.join(DIST, CONTENT_BUNDLE), bundleText);

/* ---------- 4. static files ---------- */
let copied = 0;
function copyDir(from, to, { minifyJson = false } = {}) {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dest, { minifyJson });
    else if (minifyJson && entry.name.endsWith('.json')) {
      fs.writeFileSync(dest, JSON.stringify(JSON.parse(fs.readFileSync(src, 'utf8'))));
      copied++;
    } else {
      fs.copyFileSync(src, dest);
      copied++;
    }
  }
}
copyDir(path.join(ROOT, 'data'), path.join(DIST, 'data'), { minifyJson: true });
copyDir(path.join(ROOT, 'assets'), path.join(DIST, 'assets'));
copyDir(path.join(ROOT, 'vendor'), path.join(DIST, 'vendor'));
fs.writeFileSync(path.join(DIST, '.nojekyll'), ''); // GitHub Pages: serve files as they are

/* ---------- 5. index.html ---------- */
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const swap = (marker, replacement) => {
  const re = new RegExp(`([ \\t]*)<!-- build:${marker} -->[\\s\\S]*?<!-- /build:${marker} -->`);
  if (!re.test(html)) throw new Error(`index.html is missing the <!-- build:${marker} --> markers`);
  html = html.replace(re, (_, indent) => `${indent}${replacement}`);
};
swap('css', `<link rel="stylesheet" href="assets/${appCss.name}">`);
swap('app', `<script src="assets/${appJs.name}"></script>`);
fs.writeFileSync(path.join(DIST, 'index.html'), html);

/* ---------- report ---------- */
const countFiles = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .reduce((n, e) => n + (e.isDirectory() ? countFiles(path.join(dir, e.name)) : 1), 0);
console.log(`\x1b[32mBuilt dist/ in ${Date.now() - started} ms\x1b[0m`);
console.log(`  assets/${appJs.name.padEnd(22)} ${kb(appJs.size)}`);
console.log(`  assets/${appCss.name.padEnd(22)} ${kb(appCss.size)}`);
console.log(`  ${CONTENT_BUNDLE.padEnd(29)} ${kb(bundleText.length)} (${bundle.countries.length} countries)`);
console.log(`  ${copied} static files copied · ${countFiles(DIST)} files in total`);
console.log('Preview it with: npm run preview');
