<div align="center">

<img src="docs/images/logo-badge.png" width="112" alt="Terratlas logo">

# Terratlas

### Travel to Unravel

**An interactive world atlas for reading a place from the roadside.**<br>
Built for [GeoGuessr](https://www.geoguessr.com/) and [TimeGuessr](https://timeguessr.com/) players who want to *know* where they are, not guess.

![135 country guides](https://img.shields.io/badge/country_guides-135-ffc414?style=flat-square)
![694 regions](https://img.shields.io/badge/regions-694-5b8def?style=flat-square)
![304 street photos](https://img.shields.io/badge/street_photos-304-4caf50?style=flat-square)
![No build needed to develop](https://img.shields.io/badge/dev-no_build_step-202428?style=flat-square)
![MIT](https://img.shields.io/badge/license-MIT-lightgrey?style=flat-square)

<img src="docs/images/world.jpg" alt="Terratlas: world map coloured by continent beside the world guide with real street photos" width="900">

</div>

---

## What it does

Pick anywhere on the map and Terratlas teaches you how to recognise it, level by level:

**World → continent → country → region**

| | |
| --- | --- |
| 🔤 **Language & script** | Writing systems side by side, sample words from signs, the letters that give a language away |
| 🛣️ **Roads** | Centre and edge lines, bollards, utility poles, warning and stop signs, speed limits, direction signs and number plates, drawn to compare at a glance |
| 👥 **People & culture** | Clothing, vehicles, architecture, daily life |
| 🌤️ **Climate & sky** | Landscape, vegetation and soil, plus where the midday sun sits at that latitude |
| 🏛️ **History** | Wars, independence, colonial ties, Olympics and World Cups: the anchors that date a TimeGuessr photo |
| 📷 **Real photos** | 304 openly licensed street photos from 172 countries, on the map and in every guide |
| 🎯 **Practice** | A quiz with real photos, bollards, road lines, scripts, plates, flags and driving side |
| 🗺️ **Map lenses** | Recolour the world by driving side, script, centre-line colour or Street View coverage |

<table>
  <tr>
    <td width="50%"><img src="docs/images/roads.jpg" alt="France: region pins on the map and real road photos in the guide"></td>
    <td width="50%"><img src="docs/images/lens.jpg" alt="Centre-line lens: countries coloured by yellow or white centre lines"></td>
  </tr>
  <tr>
    <td align="center"><sub>Country guide with regions, photos and road drawings</sub></td>
    <td align="center"><sub>The centre-line lens</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/region.jpg" alt="New England region view with clues and a sun diagram"></td>
    <td width="50%"><img src="docs/images/quiz.jpg" alt="Practice quiz asking which country uses a bollard"></td>
  </tr>
  <tr>
    <td align="center"><sub>Region level: local clues and the sun's position</sub></td>
    <td align="center"><sub>Practice quiz</sub></td>
  </tr>
</table>

## Quick start

You need [Node.js](https://nodejs.org/) 18 or newer. That's all.

```bash
git clone https://github.com/<your-username>/terratlas.git
cd terratlas
npm install
npm run dev
```

Open **http://127.0.0.1:8000**. The site runs straight from the source files, so edit, save and reload.

> **No Node?** Any static server works for development, e.g. `python -m http.server 8000`.
> Opening `index.html` directly from disk does not, because browsers block `fetch()` on `file://` pages.

To change the port, copy `.env.example` to `.env` and edit it. Terratlas needs no API keys or secrets.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Serve the source at http://127.0.0.1:8000 |
| `npm run validate` | Check every guide, photo and data file (add `-- --strict` to fail on warnings) |
| `npm run build` | Validate, then build an optimised site into `dist/` |
| `npm run preview` | Serve `dist/` to check the build |
| `npm run new-country -- pt` | Create a starter guide for a country and add it to the manifest |
| `npm run credits` | Regenerate `CREDITS.md` from the photo list |
| `npm run format` | Format the code with Prettier |
| `npm run data:geo` | Rebuild map shapes, borders, flags and country facts from open data |

Python tools (optional, `pip install -r requirements.txt`):

| Command | What it does |
| --- | --- |
| `python tools/photos/process_photos.py add photos.json` | Import, resize and credit new street photos |
| `python tools/photos/process_photos.py sheets` | Contact sheets to review photos at a glance |
| `python tools/test/smoke_test.py` | Click through the whole site in a headless browser (needs `requirements-dev.txt`) |

## Project structure

```
terratlas/
├── index.html            page shell
├── src/                  the app (plain ES modules, no framework)
│   ├── main.js           boot
│   ├── router.js         URL ⇄ state, panel rendering, clicks
│   ├── core/             config tables, data loading, state, helpers
│   ├── map/              d3 world map and map lenses
│   ├── views/            world, continent, country and region pages
│   ├── illustrations/    SVG bollards, road lines, signs, plates, poles, sky
│   └── features/         photos and lightbox, quiz, search
├── styles/               CSS split by area, imported by index.css
├── content/              ✏️  the guides: one JSON file per country, plus continents, world and photo credits
├── schemas/              JSON Schemas for the content (autocomplete in VS Code)
├── data/                 generated reference data: shapes, borders, flags, country facts
├── assets/               logo, favicon and street photos
├── vendor/               d3 and topojson-client
├── tools/                dev server, validator, build, scaffolding, data and photo pipelines, smoke test
└── docs/                 architecture, content guide, screenshots
```

**Want to add or fix a clue?** You only need `content/`. See the [content guide](docs/CONTENT_GUIDE.md).<br>
**Want to add a feature?** See the [architecture guide](docs/ARCHITECTURE.md). Drawings, content blocks, map lenses,
country tabs and quiz questions are each one entry in a registry.

## Deploying

`npm run build` writes a fully static site to `dist/`. Host it anywhere that serves files.

- **GitHub Pages (automatic):** push to GitHub, then go to *Settings → Pages → Source* and choose **GitHub Actions**.
  Every push to `main` is validated, built and published by `.github/workflows/pages.yml`.
- **Netlify / Cloudflare Pages / Vercel:** build command `npm run build`, output folder `dist`.
- **Any web server:** upload the contents of `dist/`.

## Roadmap

Ideas for what comes next. Contributions welcome!

- [ ] Guides for the 79 independent countries that only have basic facts so far (Côte d'Ivoire, Zambia, Uzbekistan, Fiji…)
- [ ] More regions per country, with region-level drawings
- [ ] Photos of bollards, poles and signs up close (Wikimedia Commons, Mapillary)
- [ ] Spaced-repetition practice that remembers what you get wrong
- [ ] Meta clues: Google car generations, camera blur, follow cars
- [ ] A TimeGuessr mode: date a photo from cars, fashion, signage and technology
- [ ] Translations of the interface

## Contributing

Corrections, new guides, photos and features are all welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) to get started,
and open an issue if something is wrong.

## Credits

- Street photos: Mapillary contributors via the [OpenStreetView-5M](https://huggingface.co/datasets/osv5m/osv5m) dataset,
  CC BY-SA 4.0. Every author is named in the app and in [CREDITS.md](CREDITS.md).
- Map data: [Natural Earth](https://www.naturalearthdata.com/) (public domain) via [world-atlas](https://github.com/topojson/world-atlas).
- Country facts: [world-countries](https://github.com/mledoze/countries) (ODbL). Flags: [flag-icons](https://github.com/lipis/flag-icons) (MIT).
- Built with [d3](https://d3js.org/) and [topojson-client](https://github.com/topojson/topojson-client).
- Inspired by the GeoGuessr community's guides, especially [Plonk It](https://www.plonkit.net/) and
  [GeoMastr](https://geomastr.com/). Go and read them.

## License

The code and guide text are [MIT licensed](LICENSE). Photos and third-party data keep their own licences; see
[CREDITS.md](CREDITS.md).

<div align="center"><sub>Terratlas is a fan-made study tool and is not affiliated with GeoGuessr or TimeGuessr.</sub></div>
