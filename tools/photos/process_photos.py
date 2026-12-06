"""
Photo pipeline for Terratlas: import, review, fix and check the street photos.

Every photo is a JPEG in assets/photos/ with an entry in content/photos.json
(country, coordinates, author, licence, caption). Only add photos whose licence
allows reuse (CC BY, CC BY-SA, CC0 or public domain) and always credit the author.

Setup (once):
    pip install -r requirements.txt

Commands:
    python tools/photos/process_photos.py add new_photos.json
        Import the photos listed in a JSON file (format below). Each image is
        rotated upright, resized to 600 px wide, saved as the next free pNNN.jpg
        and added to content/photos.json.

    python tools/photos/process_photos.py sheets [--country NO] [--out photo-sheets]
        Make numbered contact sheets so you can review many photos at a glance
        (look for upside-down images, faces, number plates, watermarks).

    python tools/photos/process_photos.py rotate p012 p045 [--degrees 180]
        Rotate photos in place.

    python tools/photos/process_photos.py remove p012
        Delete a photo and its entry.

    python tools/photos/process_photos.py check
        Report missing files, unlisted files and oversized images.

Format of the file passed to `add` (a JSON list):
    [
      {
        "path": "downloads/oslo.jpg",          # local image file
        "country": "NO",                       # ISO alpha-2
        "ll": [59.91, 10.75],                  # [latitude, longitude]
        "author": "jane_doe",
        "caption": "Yellow centre line below spruce slopes",
        "license": "CC BY-SA 4.0",
        "source": "Mapillary",                 # or "Wikimedia Commons", ...
        "sourceId": "123456789",               # optional: Mapillary image key
        "url": "https://…",                    # optional: link to the original
        "rotate": 180                          # optional: degrees clockwise
      }
    ]
"""
import argparse
import json
import re
import sys
from pathlib import Path

try:
    from PIL import Image, ImageDraw, ImageFont, ImageOps
except ImportError:
    sys.exit("Pillow is not installed. Run: pip install -r requirements.txt")

ROOT = Path(__file__).resolve().parents[2]
PHOTO_DIR = ROOT / "assets" / "photos"
CREDITS = ROOT / "content" / "photos.json"

MAX_WIDTH = 600  # matches the gallery and lightbox layout
MAX_HEIGHT = 640  # for portrait images
QUALITY = 80
ALLOWED_LICENSES = {"CC BY-SA 4.0", "CC BY-SA 3.0", "CC BY 4.0", "CC BY 2.0", "CC0", "Public domain"}
REQUIRED = ("path", "country", "ll", "author", "caption", "license", "source")


def load_credits():
    return json.loads(CREDITS.read_text(encoding="utf-8"))


def save_credits(entries):
    entries.sort(key=lambda p: p["file"])
    CREDITS.write_text(json.dumps(entries, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def next_name(existing):
    numbers = [int(m.group(1)) for f in existing if (m := re.match(r"p(\d+)\.jpg$", f))]
    n = max(numbers, default=-1) + 1
    return f"p{n:03d}.jpg"


def prepare(img, rotate=0):
    """Upright (from EXIF), rotated, RGB and no larger than the layout needs."""
    img = ImageOps.exif_transpose(img).convert("RGB")
    if rotate:
        img = img.rotate(-rotate, expand=True)
    img.thumbnail((MAX_WIDTH, MAX_HEIGHT), Image.LANCZOS)
    return img


def save(img, path):
    # No EXIF or GPS metadata is written: only the pixels.
    img.save(path, "JPEG", quality=QUALITY, optimize=True, progressive=True)


def cmd_add(args):
    items = json.loads(Path(args.file).read_text(encoding="utf-8"))
    credits = load_credits()
    taken = {p["file"] for p in credits} | {f.name for f in PHOTO_DIR.glob("*.jpg")}
    known_ids = {p.get("sourceId") for p in credits if p.get("sourceId")}
    added = 0
    for i, item in enumerate(items):
        missing = [k for k in REQUIRED if not item.get(k)]
        if missing:
            print(f"  skip #{i}: missing {', '.join(missing)}")
            continue
        if item["license"] not in ALLOWED_LICENSES:
            print(f"  skip #{i}: licence '{item['license']}' is not one of {sorted(ALLOWED_LICENSES)}")
            continue
        if item.get("sourceId") in known_ids:
            print(f"  skip #{i}: sourceId {item['sourceId']} is already in the collection")
            continue
        src = (Path(args.file).parent / item["path"]).resolve()
        if not src.exists():
            print(f"  skip #{i}: {src} not found")
            continue
        name = next_name(taken)
        taken.add(name)
        save(prepare(Image.open(src), item.get("rotate", 0)), PHOTO_DIR / name)
        entry = {
            "file": name,
            "country": item["country"].upper(),
            "ll": [round(float(item["ll"][0]), 4), round(float(item["ll"][1]), 4)],
            "author": item["author"],
            "caption": item["caption"],
            "license": item["license"],
            "source": item["source"],
        }
        for optional in ("sourceId", "url"):
            if item.get(optional):
                entry[optional] = str(item[optional])
        credits.append(entry)
        added += 1
        print(f"  {name}  {entry['country']}  {entry['caption']}")
    save_credits(credits)
    print(f"Added {added} photo(s). Review them with the 'sheets' command, then run npm run validate.")


def font(size):
    for name in ("DejaVuSans-Bold.ttf", "Arial Bold.ttf", "arialbd.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def cmd_sheets(args):
    credits = load_credits()
    if args.country:
        credits = [p for p in credits if p["country"] == args.country.upper()]
    out = Path(args.out) if Path(args.out).is_absolute() else ROOT / args.out
    out.mkdir(parents=True, exist_ok=True)
    cols, tile_w, tile_h, label_h, per_sheet = 5, 300, 200, 34, 30
    label_font = font(13)
    for s in range(0, len(credits), per_sheet):
        batch = credits[s : s + per_sheet]
        rows = (len(batch) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * tile_w, rows * (tile_h + label_h)), "#1c1c1c")
        draw = ImageDraw.Draw(sheet)
        for i, p in enumerate(batch):
            x, y = (i % cols) * tile_w, (i // cols) * (tile_h + label_h)
            path = PHOTO_DIR / p["file"]
            if path.exists():
                img = Image.open(path)
                img.thumbnail((tile_w - 6, tile_h - 6))
                sheet.paste(img, (x + (tile_w - img.width) // 2, y + (tile_h - img.height) // 2))
            draw.text((x + 6, y + tile_h + 2), f"{p['file'][:-4]} {p['country']}", fill="#ffc414", font=label_font)
            draw.text((x + 6, y + tile_h + 17), p["caption"][:40], fill="#dddddd", font=font(11))
        target = out / f"sheet-{s // per_sheet:02d}.jpg"
        sheet.save(target, quality=85)
        print(f"  {target}  ({len(batch)} photos)")
    print(f"{len(credits)} photo(s) on {(len(credits) + per_sheet - 1) // per_sheet} sheet(s).")


def _names(ids):
    return [i if i.endswith(".jpg") else f"{i}.jpg" for i in ids]


def cmd_rotate(args):
    for name in _names(args.ids):
        path = PHOTO_DIR / name
        if not path.exists():
            print(f"  {name}: not found")
            continue
        save(Image.open(path).rotate(-args.degrees, expand=True), path)
        print(f"  rotated {name} by {args.degrees}°")


def cmd_remove(args):
    names = set(_names(args.ids))
    credits = load_credits()
    kept = [p for p in credits if p["file"] not in names]
    for name in names:
        (PHOTO_DIR / name).unlink(missing_ok=True)
    save_credits(kept)
    print(f"Removed {len(credits) - len(kept)} entr(y/ies) and their files.")


def cmd_check(_args):
    credits = load_credits()
    listed = {p["file"] for p in credits}
    on_disk = {f.name for f in PHOTO_DIR.glob("*") if f.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp")}
    problems = 0
    for name in sorted(listed - on_disk):
        print(f"  missing file: {name}")
        problems += 1
    for name in sorted(on_disk - listed):
        print(f"  not listed in content/photos.json: {name}")
        problems += 1
    for name in sorted(listed & on_disk):
        with Image.open(PHOTO_DIR / name) as img:
            if img.width > MAX_WIDTH or img.height > MAX_HEIGHT:
                print(f"  {name} is {img.width}×{img.height}; run 'add' again or resize to {MAX_WIDTH} px wide")
                problems += 1
    for p in credits:
        if p.get("license") not in ALLOWED_LICENSES:
            print(f"  {p['file']}: unexpected licence '{p.get('license')}'")
            problems += 1
    print(f"{len(credits)} photos, {problems} problem(s).")
    sys.exit(1 if problems else 0)


def main():
    ap = argparse.ArgumentParser(description="Manage Terratlas street photos.")
    sub = ap.add_subparsers(dest="command", required=True)
    a = sub.add_parser("add", help="import photos listed in a JSON file")
    a.add_argument("file")
    a.set_defaults(run=cmd_add)
    s = sub.add_parser("sheets", help="make contact sheets for review")
    s.add_argument("--country")
    s.add_argument("--out", default="photo-sheets")
    s.set_defaults(run=cmd_sheets)
    r = sub.add_parser("rotate", help="rotate photos in place")
    r.add_argument("ids", nargs="+")
    r.add_argument("--degrees", type=int, default=180)
    r.set_defaults(run=cmd_rotate)
    d = sub.add_parser("remove", help="delete photos and their entries")
    d.add_argument("ids", nargs="+")
    d.set_defaults(run=cmd_remove)
    c = sub.add_parser("check", help="find missing, unlisted or oversized photos")
    c.set_defaults(run=cmd_check)
    args = ap.parse_args()
    args.run(args)


if __name__ == "__main__":
    main()
