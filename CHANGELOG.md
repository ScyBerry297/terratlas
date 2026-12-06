# Changelog

All notable changes to Terratlas. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the
project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [2.0.0] — 2026-12-07

A restructure for long-term development. The site looks and works the same for players.

### Added
- Modular source: `src/` split into core, map, views, illustrations and features, with registries for drawings, content
  blocks, map lenses, country tabs and quiz questions.
- Content as one JSON file per country, grouped by continent, with JSON Schemas for editor autocomplete and validation.
- Tools: dev server (`npm run dev`), validator (`npm run validate`), production build with esbuild (`npm run build`),
  country scaffolding (`npm run new-country`), data rebuild (`npm run data:geo`), photo pipeline
  (`tools/photos/process_photos.py`), credits generator (`npm run credits`) and a browser smoke test.
- GitHub Actions for CI and GitHub Pages deployment; issue and pull request templates.
- Documentation: README, architecture, content guide, contributing guide, credits.
- State and province borders for Armenia, Belarus, Cuba, Ethiopia, Iran, Kuwait, Morocco, Mali, Myanmar, Saudi Arabia,
  Tanzania, Venezuela and Kosovo.

### Changed
- Region `zoom` is now `span` (half-width of the view in degrees), which says what it does.
- Photo credits are read from each photo's `source` and `license`, so photos from other sources can be added.
- The script badge no longer reads "Arabic script script"; the web-domain badge shows one domain.
- Smaller state-border files.

## [1.1.0] — 2026-12-06

### Added
- Renamed to **Terratlas**, with the tagline "Travel to Unravel" and a new logo.
- 304 real street photos from 172 countries (Mapillary contributors via OpenStreetView-5M, CC BY-SA 4.0), shown in
  galleries, on the map and in a lightbox with links to the original and to Street View.
- A real-photo round in the practice quiz.

## [1.0.0] — 2026-12-06

### Added
- Interactive world map with continent, country and region levels, and map lenses for driving side, script, centre-line
  colour and Street View coverage.
- Guides for 135 countries and territories with almost 700 regions: language and script, people, environment, roads
  (lines, bollards, poles, signs, plates), coverage notes, look-alikes and history.
- World and continent guides, Olympic and World Cup timelines, and a practice quiz.
