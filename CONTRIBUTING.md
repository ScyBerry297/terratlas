# Contributing to Terratlas

Thanks for helping people read the world from the roadside. There are three ways to help, from easiest to most involved.

## 1. Report a wrong clue or a bug

Open an issue with the **Clue correction** or **Bug report** template. A Street View link or photo that shows the
correct answer is the most useful thing you can add.

## 2. Improve the guides

Guides are JSON files. No coding needed.

1. Fork the repository and run it locally (see the [README](README.md#quick-start)).
2. Edit a file in `content/`, or create a country with `npm run new-country -- <code>`.
3. Run `npm run validate` and check the page in your browser.
4. Open a pull request.

[docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md) explains every field, the drawing specs and the photo rules.

Guidelines:

- Write in your own words. Do not copy text or images from other guides (Plonk It, GeoMastr, GeoHints…); link to them
  instead. Clues themselves are facts, but their wording and pictures belong to their authors.
- Photos need an open licence and a credit. See [Photos](docs/CONTENT_GUIDE.md#photos).
- Keep clues visual and checkable. If a clue is rare or uncertain, say so, or leave it out.

## 3. Work on the code

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) first: most features are one entry in a registry (drawings, blocks,
map lenses, country tabs, quiz questions).

```bash
npm install
npm run dev            # http://127.0.0.1:8000 — edit, save, reload
npm run format         # Prettier
npm run validate
npm run build && npm run preview   # check the production build
```

Optional browser test (Python):

```bash
pip install -r requirements-dev.txt
python -m playwright install chromium
python tools/test/smoke_test.py --url http://127.0.0.1:8000
```

Code conventions:

- Plain ES modules, no framework. d3 and topojson are globals from `vendor/`.
- Escape every piece of content that goes into HTML with `esc()`; use `fmt()` for text that may contain **bold**.
- Views return HTML strings. Interaction goes through `data-*` attributes and the delegated listener in `router.js`.
- New content fields belong in the JSON Schema too, so the validator and editors know about them.
- Keep the site static: no server, no secrets, no tracking.

## Commit messages

Short and descriptive, in the imperative: `Add Portugal guide`, `Fix Kenyan plate colours`, `Add pole quiz`.
Update [CHANGELOG.md](CHANGELOG.md) under "Unreleased" for anything a player would notice.
