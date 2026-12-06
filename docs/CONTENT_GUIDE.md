# Content guide

Everything a player reads in Terratlas lives in `content/` as JSON. You can improve the atlas without touching any code.

- **Countries:** `content/countries/<continent>/<code>.json`, one file each, listed in `content/countries/index.json`
- **Continents:** `content/continents/<id>.json` (europe, asia, africa, namerica, samerica, oceania)
- **World:** `content/world.json`
- **Photos:** `content/photos.json` plus the images in `assets/photos/`

Each file has a JSON Schema in `schemas/`. In VS Code the schemas are already wired up (`.vscode/settings.json`), so you get
autocomplete, hover help and red underlines while you type. Run `npm run validate` before you commit.

## Adding a country

```bash
npm run new-country -- pt          # creates content/countries/europe/pt.json and lists it in the manifest
npm run dev                        # open http://127.0.0.1:8000/#pt
```

The new file is pre-filled from the country metadata and marked with `TODO` notes. `npm run validate` lists every TODO
as a warning until you replace it. Countries without a guide still show basic facts (languages, domain, phone code), so
a short guide is better than none: start with `tells`, `roads.lines` and a few `regions`.

## Writing style

- **Lead with what a player can see.** "Yellow rear plates", not "Vehicle registration regulations require…".
- **Bold the tell** with `**double asterisks**`; use `__double underscores__` for italics. Nothing else is formatted.
- **Short lines.** A clue is a phrase, not a paragraph. Five strong `tells` beat fifteen weak ones.
- **Most useful first.** Order lists by how often the clue decides a round.
- **Only what you can show.** If you are unsure, leave it out or ask in an issue. Never leave a question in the text.
- **Compare.** `confusedWith` is where players gain the most: say exactly how to tell two look-alikes apart.

## Country file reference

```jsonc
{
  "$schema": "../../../schemas/country.schema.json",
  "code": "FR",                       // ISO 3166-1 alpha-2, upper case, matches the file name
  "name": "France",
  "streetView": "official",           // official | limited | none
  "center": [46.6, 2.4],              // optional [lat, lon]; used for tiny places
  "showDot": true,                    // optional: draw a clickable dot (for islands too small to click)

  "tells": ["Drives on the **right**", "…"],

  "language": {
    "summary": "French.",
    "sample": "Rue · Sortie · Toutes directions",   // shown large, as seen on signs
    "sampleCaption": "Typical sign words",
    "letters": ["é", "è", "ç"],                     // distinctive letters, shown as chips
    "notes": ["…"],
    "blocks": []                                    // optional content blocks (see below)
  },

  "people": ["…"],             "peopleBlocks": [],
  "environment": ["…"],
  "coverageNotes": ["…"],

  "roads": {
    "lines": [ { "centre": "wd", "edge": "wld", "label": "Long edge dashes" } ],
    "bollards": [ { "style": "band", "body": "w", "accent": "k", "reflector": "#ff5a1f", "label": "…" } ],
    "poles": [ { "material": "wood", "marker": "bsq", "label": "…" } ],
    "warningSign": "triangle-white-red",
    "stopSign": "STOP",
    "speedSign": { "value": 80, "style": "ring" },
    "directionSigns": [ { "background": "b", "foreground": "w", "text": "Paris 120", "label": "Autoroute: blue" } ],
    "plate": { "front": "w", "euStrip": "F", "text": "AB-123-CD", "label": "…" },
    "notes": ["…"]
  },

  "confusedWith": [ { "code": "BE", "how": "Belgian plates have red text; Belgian roads are concrete or cobbled" } ],

  "history": [ { "year": 1789, "event": "French Revolution", "tag": "Revolution" } ],
  "historyBlocks": [],

  "regions": [
    {
      "name": "Paris",
      "center": [48.86, 2.35],        // [lat, lon] — latitude first!
      "span": 0.3,                    // optional: half-width of the view in degrees (default 2.2; 0.1 ≈ a city)
      "clues": ["Haussmann apartment blocks, zinc roofs, Métro signs"],
      "figures": []                   // optional drawings for this region
    }
  ]
}
```

Olympic Games, World Cups, EU accession and euro adoption are added to every country's history automatically from
`src/core/config.js`, so you do not need to repeat them.

Street photos are matched to the nearest region pin within 700 km, so good region pins also organise the photos.

## Drawings

Bollards, road lines, signs, plates and poles are drawn from small specs, so a guide never needs image files for them.
Every spec field is optional.

### Colours

Use a token or any CSS colour (`"#ff5a1f"`).

| Token | Colour | Token | Colour |
| --- | --- | --- | --- |
| `w` | white | `b` | blue |
| `y` | marking yellow | `g` | green |
| `r` | red | `gr` | grey |
| `k` | black | `br` | brown (wood) |
| `o` | orange | `t` | tan |

### Road lines — `{ centre, edge, edgeRight?, verge?, surface?, label? }`

| Token | Line | Token | Line |
| --- | --- | --- | --- |
| `n` | none | `y` | solid yellow |
| `w` | solid white | `yd` | dashed yellow |
| `wd` | dashed white | `yy` | double yellow |
| `wsd` | short-dashed white | `yyd` | yellow solid + dashed |
| `wld` | long-dashed white | `r` | red |
| `ww` | double white | `b` | blue |
| `wwd` | white solid + dashed | `wg` | double white with green between |
| `dm` | diamond dots | `wy` | white dashes inside yellow |

`edgeRight` draws a different right-hand edge; `verge` and `surface` are colours.

### Bollards

| Field | Values |
| --- | --- |
| `style` | `band` · `cap` · `stripes` · `rings` · `flat` · `disc` · `stick` · `block` (kilometre stone) · `solid` · `top` |
| `body`, `accent`, `reflector` | colours |
| `reflectorShape` | `rect` · `wide` · `strip` · `sq` · `dots` · `dot` · `circ` · `2rect` · `side` · `none` |
| `reflectorY` | vertical position of the reflector (default 42) |
| `slantedTop`, `diagonalBand`, `rounded` | true / false |
| `bandHeight` | height of the band or cap |
| `stripeCount` | bands for `stripes` |
| `ringPositions`, `ringHeight` | ring positions for `rings` |
| `text` | text on a kilometre stone (`block`) |
| `back` | `{ style, body, accent, reflector, reflectorShape }`: also draws the back of the post |

### Poles

| Field | Values |
| --- | --- |
| `material` | `wood` · `conc` · `metal` |
| `shape` | `taper` · `holes` · `ladder` · `A` · `H` · `stobie` · `oct` · `square` · `lattice` · `groove` |
| `marker` | `bolt` (yellow hazard tag) · `bsq` (blue square) · `stripe` · `tag` |
| `base` | painted base colours, e.g. `"w"` or `"w/r"` |
| `color`, `band` | colours |

### Signs and plates

| Field | Values |
| --- | --- |
| `warningSign` | `triangle-white-red` · `triangle-yellow-red` · `triangle-yellow-black` · `triangle-orange-red` · `diamond-yellow` |
| `stopSign` | the text; `"정지\|STOP"` makes two lines; `"止まれ"` draws Japan's triangle |
| `speedSign` | `{ value, style: ring \| ring-yellow \| us \| ca, unit?: "mph", caption? }` |
| `directionSigns[]` | `{ background, foreground, text: "line 1\|line 2", label }` |
| `plate` | `{ front, rear?, textColor?, rearTextColor?, euStrip?: true \| "CODE", border?, redBars?, text?, shape?: "us", topText?, label? }` — a different `rear` colour draws both plates |

## Content blocks

World and continent tabs, and the `*Blocks` fields of a country, are lists of blocks:

| Block | Fields |
| --- | --- |
| `heading`, `subheading`, `paragraph`, `note`, `contrast` | `text` |
| `list` | `items` (strings) |
| `callout` | `title?`, `text?`, `items?` |
| `figures` | `items` (figures, below), `wide?` |
| `scriptSample` | `text`, `caption?`, `letters?`, `lang?` |
| `countries` | `codes` (country chips that link to the guides) |
| `timeline` | `items`: `{ year, event, tag? }` |
| `table` | `headers`, `rows`, `stacked?` (stack cells on phones) |

A figure is `{ "kind": …, "spec": …, "title"?: …, "caption"?: … }`. Kinds: `bollard`, `roadLines`, `pole`, `plate`,
`speedSign`, `directionSign` (spec as above), `warningSign` and `stopSign` (spec is the kind or text), `sky` (spec is a
latitude) and `flag` (spec is a country code). A two-letter `title` that is a country code becomes a link.

```json
{ "type": "figures", "items": [
  { "kind": "bollard", "spec": { "style": "band", "body": "w", "accent": "k" }, "title": "DE", "caption": "Black band, white reflector" },
  { "kind": "roadLines", "spec": { "centre": "y", "edge": "w" }, "title": "US" }
] }
```

## Photos

Photos make the atlas. Every photo must:

1. have an **open licence** that allows reuse (CC BY, CC BY-SA, CC0 or public domain) — never copy images from other
   GeoGuessr guides or search results;
2. **credit its author** and say where it came from;
3. show **no readable faces or number plates** in close-up, and no watermarks or overlays;
4. teach something: a line, a bollard, a pole, a sign, vegetation, soil, architecture.

Good sources: [Mapillary](https://www.mapillary.com/) (CC BY-SA 4.0), [Wikimedia Commons](https://commons.wikimedia.org/)
(check each file's licence), the [OpenStreetView-5M](https://huggingface.co/datasets/osv5m/osv5m) dataset.

```bash
pip install -r requirements.txt
python tools/photos/process_photos.py add my_photos.json   # resize, strip metadata, credit, number
python tools/photos/process_photos.py sheets --country PT  # contact sheet to review them
python tools/photos/process_photos.py rotate p321          # fix an upside-down photo
npm run credits                                            # refresh CREDITS.md
npm run validate
```

The format of `my_photos.json` is described at the top of `tools/photos/process_photos.py`.

## Before you open a pull request

- [ ] `npm run validate` shows no errors (and ideally no warnings)
- [ ] the pages you changed look right in `npm run dev`
- [ ] coordinates are `[lat, lon]`
- [ ] new photos are credited, and `npm run credits` has been run
