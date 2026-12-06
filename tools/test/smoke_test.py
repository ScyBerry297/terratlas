"""
Browser smoke test: opens Terratlas in headless Chromium and clicks through it,
failing if any page shows a JavaScript error.

Setup (once):
    pip install -r requirements-dev.txt
    python -m playwright install chromium

Run against the dev server or the built site:
    npm run dev                      # in one terminal
    python tools/test/smoke_test.py  # in another

    python tools/test/smoke_test.py --url http://127.0.0.1:8000 --all --screenshots shots/

Options:
    --url URL           where the site is served (default http://127.0.0.1:8000)
    --all               visit every country, not a sample of 25
    --screenshots DIR   save a screenshot of each main view
"""
import argparse
import asyncio
import random
import sys
from pathlib import Path

from playwright.async_api import async_playwright

# Messages that come from the network rather than the app (e.g. web fonts blocked offline).
IGNORED = ("fonts.googleapis", "fonts.gstatic", "net::ERR_", "Failed to load resource")


class Run:
    def __init__(self, shots):
        self.errors = []
        self.checks = 0
        self.shots = Path(shots) if shots else None
        if self.shots:
            self.shots.mkdir(parents=True, exist_ok=True)

    def watch(self, page, where):
        page.on("pageerror", lambda e: self.errors.append(f"[{where()}] page error: {e}"))
        page.on(
            "console",
            lambda m: self.errors.append(f"[{where()}] console {m.type}: {m.text}")
            if m.type == "error" and not any(s in m.text for s in IGNORED)
            else None,
        )

    def fail(self, msg):
        self.errors.append(msg)

    async def shot(self, page, name):
        if self.shots:
            await page.screenshot(path=str(self.shots / f"{name}.png"))


async def open_hash(page, base, h, wait=900):
    await page.goto(f"{base}/#{h}")
    await page.wait_for_selector("#loading", state="detached", timeout=20000)
    await page.wait_for_timeout(wait)


async def click_all_tabs(page, run, label):
    tabs = await page.eval_on_selector_all(".tabs button[data-tab]", "els => els.map(e => e.dataset.tab)")
    if not tabs:
        run.fail(f"[{label}] no tabs rendered")
    for t in tabs:
        await page.click(f'.tabs button[data-tab="{t}"]')
        await page.wait_for_timeout(120)
        text = (await page.inner_text("#panel")).strip()
        run.checks += 1
        if len(text) < 40:
            run.fail(f"[{label}:{t}] tab looks empty")
    return tabs


async def country_codes(page, base):
    """Read the list of guides from the manifest (dev) or the content bundle (dist)."""
    return await page.evaluate(
        """async (base) => {
          const r = await fetch(base + '/content/countries/index.json');
          if (r.ok) return Object.values(await r.json()).flat().map(c => c.toUpperCase());
          const b = await (await fetch(base + '/data/content.bundle.json')).json();
          return b.countries.map(c => c.code);
        }""",
        base,
    )


async def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--url", default="http://127.0.0.1:8000")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--screenshots")
    args = ap.parse_args()
    base = args.url.rstrip("/").removesuffix("/index.html")
    run = Run(args.screenshots)
    here = {"v": "start"}

    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={"width": 1400, "height": 900})
        run.watch(page, lambda: here["v"])

        # World level
        here["v"] = "world"
        await open_hash(page, base, "world", 1500)
        await run.shot(page, "world")
        await click_all_tabs(page, run, "world")

        # Continents
        for slug in ["europe", "asia", "africa", "north-america", "south-america", "oceania"]:
            here["v"] = slug
            await open_hash(page, base, slug)
            await click_all_tabs(page, run, slug)
        await run.shot(page, "continent")

        # Countries and their first region
        codes = await country_codes(page, base)
        sample = codes if args.all else random.sample(codes, min(25, len(codes)))
        for code in sample:
            here["v"] = code
            await open_hash(page, base, code.lower(), 400)
            await click_all_tabs(page, run, code)
            if await page.query_selector("[data-reg]"):
                here["v"] = f"{code} region"
                await open_hash(page, base, f"{code.lower()}-r0", 300)
                run.checks += 1
        print(f"Visited {len(sample)} of {len(codes)} countries")

        # Search
        here["v"] = "search"
        await open_hash(page, base, "world")
        await page.fill("#q", "japan")
        await page.keyboard.press("Enter")
        await page.wait_for_timeout(600)
        if "jp" not in await page.evaluate("location.hash"):
            run.fail("[search] typing 'japan' + Enter did not open Japan")
        run.checks += 1
        await run.shot(page, "country")

        # Map lenses
        here["v"] = "lenses"
        for lens in await page.eval_on_selector_all("#lens button[data-l]", "els => els.map(e => e.dataset.l)"):
            await page.click(f'#lens button[data-l="{lens}"]')
            await page.wait_for_timeout(150)
            run.checks += 1

        # Practice quiz: every question type, a few rounds each
        here["v"] = "quiz"
        await open_hash(page, base, "world")
        await page.click('.tabs button[data-tab="practice"]')
        await page.wait_for_timeout(300)
        for kind in await page.eval_on_selector_all("#quiz [data-qk]", "els => els.map(e => e.dataset.qk)"):
            await page.click(f'#quiz [data-qk="{kind}"]')
            for _ in range(3):
                await page.wait_for_timeout(120)
                if not await page.query_selector("#quiz [data-ans]"):
                    run.fail(f"[quiz:{kind}] no answer buttons")
                    break
                await page.click("#quiz [data-ans] >> nth=0")
                await page.click("#quiz [data-next]")
                run.checks += 1
        await run.shot(page, "quiz")

        # Photo lightbox
        here["v"] = "lightbox"
        await open_hash(page, base, "no")
        if await page.query_selector(".phb"):
            await page.click(".phb >> nth=0")
            await page.wait_for_timeout(300)
            if await page.is_hidden(".lb"):
                run.fail("[lightbox] did not open")
            await page.keyboard.press("ArrowRight")
            await run.shot(page, "lightbox")
            await page.keyboard.press("Escape")
            run.checks += 1

        # Phone layout: nothing wider than the screen
        here["v"] = "mobile"
        phone = await browser.new_page(viewport={"width": 390, "height": 844})
        run.watch(phone, lambda: here["v"])
        for h in ["world", "fr", "us-r0"]:
            await open_hash(phone, base, h)
            width = await phone.evaluate("document.documentElement.scrollWidth")
            if width > 392:
                run.fail(f"[mobile #{h}] page is {width}px wide on a 390px screen")
            run.checks += 1
        await run.shot(phone, "mobile")
        await browser.close()

    if run.errors:
        print(f"\n{len(run.errors)} problem(s):")
        for e in dict.fromkeys(run.errors):
            print("  ✖", e)
        sys.exit(1)
    print(f"Smoke test passed: {run.checks} checks, no errors.")


if __name__ == "__main__":
    asyncio.run(main())
