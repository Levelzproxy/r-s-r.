"""Add pupils to the AltiWyre face PNGs.

The AltiWyre pack is line art, so the eye whites are empty. This script finds
the eye white in each face image and paints a dark pupil inside it. Run it once;
the PNGs are the source of truth.

    python3 scripts/add_pupils.py
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
FACES = ROOT / "public" / "faces"

PUPIL = (18, 20, 26, 255)


def is_white(p) -> bool:
    r, g, b, a = p
    return a > 200 and r > 235 and g > 235 and b > 235


def eye_band(px, x0: int, x1: int, h: int):
    """Topmost band of white pixels in one half of the face = the eye white."""
    rows: dict[int, int] = {}
    for y in range(0, int(h * 0.55)):
        n = 0
        for x in range(x0, x1):
            if is_white(px[x, y]):
                n += 1
        if n >= 4:
            rows[y] = n
    if not rows:
        return None
    ys = sorted(rows)
    start = ys[0]
    end = start
    for y in ys[1:]:
        if y - end <= 3:
            end = y
        else:
            break
    xs = [x for y in range(start, end + 1) for x in range(x0, x1) if is_white(px[x, y])]
    if not xs or (end - start) < 30 or (max(xs) - min(xs)) < 30:
        return None
    return min(xs), start, max(xs), end


def add_pupils(path: Path) -> str:
    img = Image.open(path).convert("RGBA")
    w, h = img.size
    px = img.load()

    boxes = [b for b in (eye_band(px, 0, w // 2, h), eye_band(px, w // 2, w, h)) if b]
    if len(boxes) < 2:
        return "skipped (closed eyes)"

    pupil = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(pupil)
    for (minx, miny, maxx, maxy) in boxes:
        cx = (minx + maxx) / 2.0
        cy = (miny + maxy) / 2.0
        r = min(maxx - minx, maxy - miny) * 0.29
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=PUPIL)
        d.ellipse([cx - r * 0.35, cy - r * 0.42, cx - r * 0.02, cy - r * 0.10], fill=(255, 255, 255, 255))

    # Paint only where the eye white is, so the black outline stays on top.
    mask = Image.new("L", (w, h), 0)
    mpx = mask.load()
    for (minx, miny, maxx, maxy) in boxes:
        for y in range(miny - 3, maxy + 4):
            for x in range(minx - 3, maxx + 4):
                if 0 <= x < w and 0 <= y < h and is_white(px[x, y]):
                    mpx[x, y] = 255
    img.alpha_composite(Image.composite(pupil, Image.new("RGBA", (w, h), (0, 0, 0, 0)), mask))
    img.save(path)
    return "pupils added", boxes


def main():
    if not FACES.exists():
        raise SystemExit(f"missing folder {FACES}")
    for path in sorted(FACES.glob("*.png")):
        res = add_pupils(path)
        print(path.name, "->", res)


if __name__ == "__main__":
    main()
