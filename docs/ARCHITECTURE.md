# Architecture

Terratlas is a static website: an HTML page, plain ES modules, CSS and JSON. There is no framework, no server-side code and
no database. The same source runs in two modes:

| Mode | Command | How it loads |
| --- | --- | --- |
| Development | `npm run dev` | The browser loads `src/main.js` as ES modules and fetches every content file one by one. Edit, save, reload. |
| Production | `npm run build` | esbuild bundles the modules into one script and one stylesheet, and all content into `data/content.bundle.json`. The result in `dist/` can be hosted anywhere. |

## Folder map

```
index.html                  page shell: header, map column, panel; loads vendor/ then src/main.js
src/
  main.js                   boot: load data → start map, search, lightbox, router
  router.js                 URL hash ⇄ state, renders the panel, handles clicks
  core/                     no DOM rendering here
    config.js               fixed reference tables: driving side, scripts, continents, Olympics, World Cups, EU…
    loader.js               fetches data and content into the store (source files or the built bundle)
    store.js                everything loaded, keyed for lookup
    state.js                what is on screen: level, continent, country, region, tab, lens
    lookup.js               helpers: guide(), meta(), nameOf(), continentOf(), drivesLeft(), flagSrc()…
    utils.js                $, esc (HTML escaping), fmt (**bold**/__italic__), sample, distanceKm, safeStorage
    tables.js               labels for tables that stack on phones
  map/
    map.js                  d3 map: projection, zoom, countries, dots, state borders, pins, photo markers
    lenses.js               LENSES registry (how the map is coloured)
  views/                    each returns HTML for the panel
    world.js  continent.js  country.js  region.js
    blocks.js               BLOCK_RENDERERS registry (content blocks)
    components.js           small shared pieces: lists, chips, tabs, breadcrumbs, timeline
  illustrations/            SVG drawings generated from a spec
    index.js                FIGURE_RENDERERS registry
    bollard.js  roadLines.js  signs.js  plate.js  pole.js  sky.js  palette.js
  features/
    photos.js               photo index, galleries, lightbox, credits, LICENSES registry
    quiz.js                 QUESTION_TYPES registry and the practice view
    search.js               the "Jump to a country" box
styles/                     index.css imports the rest in order (tokens first, responsive last)
content/                    the guides (see CONTENT_GUIDE.md)
data/                       generated reference data (see "Data files" below)
assets/                     logo, favicon, photos/
vendor/                     d3 7.9.0 and topojson-client 3.1.0, loaded as globals
schemas/                    JSON Schemas for every content file
tools/                      dev server, validator, build, scaffolding, data and photo pipelines, smoke test
```

## How a page is drawn

```mermaid
flowchart LR
  A[main.js boot] --> B[loader.loadAll]
  B -->|meta, world shapes, flags, content| C[(store)]
  A --> D[initMap / initSearch / initLightbox]
  A --> E[router.startRouting]
  E -->|reads location.hash| F[state]
  F --> G{level}
  G -->|world| V1[views/world.js]
  G -->|continent| V2[views/continent.js]
  G -->|country| V3[views/country.js]
  G -->|region| V4[views/region.js]
  V1 & V2 & V3 & V4 -->|HTML| P[#panel]
  F --> M[map.paint + zoomToView + drawOverlay]
```

1. **Load.** `loader.js` fetches `data/countries-meta.json`, `data/geo/world.json`, `data/flags.json` and the content, and
   fills `store`.
2. **Route.** The URL hash decides what is shown: `#world`, `#europe` (continent slug), `#ke` (country) or `#ke-r2` (region 2
   of Kenya). `router.js` turns the hash into `state`, calls the matching view and repaints the map.
3. **Render.** A view returns `{ html, after? }` or a string. The router puts the HTML in the panel and runs `after()` (used
   to start the quiz, for example).
4. **Interact.** One delegated click listener on the panel handles every `data-*` button: `data-go` (open a country),
   `data-nav` (world or continent), `data-tab`, `data-reg` (region), `data-ph` (photo), plus the quiz buttons.

Modules that import each other (`router` ⇄ `map`, `router` ⇄ `photos`) only call those functions after boot, so the
cycle is safe in both the browser and the bundle.

## Extension points

Most new features are one entry in a registry. The UI picks the entry up automatically.

### A new kind of drawing

```js
// src/illustrations/index.js
import { hydrantSVG } from './hydrant.js';

export const FIGURE_RENDERERS = {
  // …
  hydrant: (spec) => hydrantSVG(spec),
};
```

Content can then use `{ "kind": "hydrant", "spec": { … } }` in any `figures` block. Add the kind and its spec to
`schemas/country.schema.json` (`$defs.figure`) so the validator and your editor know about it.

### A new content block

```js
// src/views/blocks.js
export const BLOCK_RENDERERS = {
  // …
  quote: (b) => `<blockquote>${fmt(b.text)}</blockquote>`,
};
```

Then add `"quote"` to `$defs.block` in the schema.

### A new map lens

```js
// src/map/lenses.js
export const LENSES = {
  // …
  landlocked: {
    label: 'Landlocked',
    color: (code) => (meta(code)?.ll2 ? '#ffc414' : '#4f565c'),
    legend: () => [['Landlocked', '#ffc414'], ['Has a coast', '#4f565c']],
  },
};
```

A button appears above the map. The chosen lens is remembered per browser.

### A new country tab

```js
// src/views/country.js
export const COUNTRY_TABS = [
  // …
  { id: 'food', label: 'Food', render: (code, g) => sectionHTML('Food', listHTML(g.food)), when: (g) => g?.food },
];
```

`when` hides the tab for countries without that data. Add the new field (`food`) to the schema.

### A new quiz question type

```js
// src/features/quiz.js
export const QUESTION_TYPES = [
  // …
  {
    id: 'pole', label: 'Poles', weight: 1,
    make: fromGuide((code, g) => {
      const list = g.roads?.poles;
      if (!list?.length) return null;
      const p = pick(list);
      return { art: poleSVG(p), prompt: 'Which country has poles like this?', explain: p.label || '' };
    }),
  },
];
```

`fromGuide` picks a country from the guides in scope and builds four answer options. `weight` sets how often the type
appears in the mixed quiz.

### Photos from a new source or licence

Add the licence to `LICENSES` in `src/features/photos.js` and to `ALLOWED_LICENSES` in `tools/photos/process_photos.py`.
Photos with a `url` field link to that page; photos with a Mapillary `sourceId` link to Mapillary.

## Content and data files

| Path | Written by | Notes |
| --- | --- | --- |
| `content/countries/<continent>/<cc>.json` | people | One guide per country. The folder sets its continent. |
| `content/countries/index.json` | `npm run new-country` or people | Manifest: which guides exist and where. |
| `content/continents/<id>.json` | people | Continent tabs and look-alike groups. |
| `content/world.json` | people | World-level tabs. |
| `content/photos.json` | `process_photos.py` | Photo credits and coordinates. |
| `data/countries-meta.json` | `npm run data:geo` | Facts for every country, short keys (below). |
| `data/geo/world.json` | `npm run data:geo` | TopoJSON country shapes; feature ids are ISO alpha-2 codes. |
| `data/geo/admin1-<continent>.json` | `npm run data:geo` | State/province borders per country, one bundle per continent. |
| `data/geo/admin1-index.json` | `npm run data:geo` | Which bundle holds which country. |
| `data/flags.json` | `npm run data:geo` | Optimised SVG flags keyed by lower-case code. |

`countries-meta.json` keys: `c` code, `n` common name, `of` official name, `cap` capital, `r` region, `s` subregion,
`l` languages, `ll` [lat, lon], `a` area km², `tld` web domain, `idd` phone code, `b` neighbours, `dm` demonym,
`cur` currencies, `ind` independent (1/0), `ll2` landlocked (1/0), `m` has a map shape (1/0).

## The build

`tools/build.mjs`:

1. bundles `src/main.js` into `dist/assets/app.<hash>.js` (IIFE, minified, ES2020) with a banner that points the loader at
   the content bundle;
2. bundles `styles/index.css` into `dist/assets/app.<hash>.css`;
3. merges all content into `dist/data/content.bundle.json`;
4. copies `data/` (minified), `assets/` and `vendor/`;
5. swaps the `<!-- build:css -->` and `<!-- build:app -->` blocks in `index.html` for the bundled files.

The hashed file names mean browsers never run a stale script after a deploy.

To host Terratlas under a sub-path or a CDN, set `window.TERRATLAS_CONFIG = { base: 'https://cdn.example.com/terratlas/' }`
before the app script; every data and photo URL is prefixed with `base`.

## Quality checks

| Check | Command | Catches |
| --- | --- | --- |
| Content validation | `npm run validate` | Schema errors, unknown codes, manifest gaps, missing photos, swapped coordinates, unclosed `**bold**`, drafting notes |
| Formatting | `npm run format:check` | Code style drift (Prettier) |
| Browser smoke test | `python tools/test/smoke_test.py` | JavaScript errors on any page, empty tabs, broken search, quiz, lightbox or phone layout |

CI runs all three on every push and pull request (`.github/workflows/ci.yml`).
