"""Fetch exact Roblox avatar clothing textures using the Open Cloud API key.

Uses ROBLOX_API_KEY (env) with the legacy-asset:manage scope. For each user:
  - fetch the public avatar.roblox.com v4 asset list (no auth)
  - for Shirt/Pants assets, download via apis.roblox.com/asset-delivery-api
    (parsing the XML wrapper to find the template image id)
  - for TShirt assets, download the image directly
  - save as public/avatars/<id>/shirt.png and pants.png

Missing assets leave the file absent; the renderer falls back to procedural
clothing in that case.
"""
from __future__ import annotations

import gzip
import json
import os
import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public" / "avatars"

API_KEY = os.environ.get("ROBLOX_API_KEY", "").strip()
MAIN_USER_ID = 11941217371
POOL_IDS = [1, 156, 1234, 2032622, 4504233, 8751769, 11500664, 32380558, 55338095, 100000000]

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"


def api_download(asset_id: int) -> bytes | None:
    if not API_KEY:
        print("ROBLOX_API_KEY not set; skipping")
        return None
    try:
        url = f"https://apis.roblox.com/asset-delivery-api/v1/assetId/{asset_id}"
        req = urllib.request.Request(url, headers={"x-api-key": API_KEY, "User-Agent": UA})
        with urllib.request.urlopen(req, timeout=30) as r:
            meta = json.loads(r.read().decode("utf-8"))
        loc = meta.get("location")
        if not loc:
            return None
        req2 = urllib.request.Request(loc, headers={"User-Agent": UA, "Accept-Encoding": "gzip"})
        with urllib.request.urlopen(req2, timeout=60) as r:
            raw = r.read()
        # The CDN sends gzip even for PNG bytes. Decompress it, or a gzip
        # wrapper gets saved as a .png and the renderer cannot read it.
        if raw[:2] == b"\x1f\x8b":
            raw = gzip.decompress(raw)
        return raw
    except Exception as e:
        print(f"  download failed for {asset_id}: {e}")
        return None


def template_id_from_xml(data: bytes) -> int | None:
    if data[:2] == b"\x1f\x8b":
        data = gzip.decompress(data)
    text = data.decode("utf-8", "ignore")
    m = re.search(r"rbxassetid://(\d+)", text)
    if m:
        return int(m.group(1))
    m = re.search(r"asset/\?id=(\d+)", text)
    if m:
        return int(m.group(1))
    m = re.search(r"asset\?id=(\d+)", text)
    if m:
        return int(m.group(1))
    return None


def fetch_avatar_assets(user_id: int) -> None:
    out_dir = PUBLIC / str(user_id)
    out_dir.mkdir(parents=True, exist_ok=True)
    # hero uses a dedicated folder
    if user_id == MAIN_USER_ID:
        out_dir = PUBLIC / "hero"
        out_dir.mkdir(parents=True, exist_ok=True)

    try:
        url = f"https://avatar.roblox.com/v4/avatar/users/{user_id}"
        with urllib.request.urlopen(url, timeout=20) as r:
            data = json.loads(r.read().decode("utf-8"))
    except Exception as e:
        print(f"avatar v4 fetch failed for {user_id}: {e}")
        return

    assets = data.get("avatarModel", {}).get("assets", []) or []
    shirt_id = None
    pants_id = None
    tshirt_id = None
    for a in assets:
        name = (a.get("assetType", {}) or {}).get("name", "")
        aid = a.get("id")
        if name == "Shirt":
            shirt_id = aid
        elif name == "Pants":
            pants_id = aid
        elif name == "TShirt":
            tshirt_id = aid

    # Shirt texture
    shirt_bytes = None
    if shirt_id is not None:
        raw = api_download(shirt_id)
        if raw is not None:
            tid = template_id_from_xml(raw)
            if tid is not None:
                shirt_bytes = api_download(tid)
            else:
                shirt_bytes = raw
    if shirt_bytes is None and tshirt_id is not None:
        shirt_bytes = api_download(tshirt_id)
    if shirt_bytes is not None and shirt_bytes[:8] == b"\x89PNG\r\n\x1a\n":
        (out_dir / "shirt.png").write_bytes(shirt_bytes)
        print(f"  {user_id}: shirt saved")
    else:
        print(f"  {user_id}: no shirt")

    # Pants texture
    pants_bytes = None
    if pants_id is not None:
        raw = api_download(pants_id)
        if raw is not None:
            tid = template_id_from_xml(raw)
            if tid is not None:
                pants_bytes = api_download(tid)
            else:
                pants_bytes = raw
    if pants_bytes is not None and pants_bytes[:8] == b"\x89PNG\r\n\x1a\n":
        (out_dir / "pants.png").write_bytes(pants_bytes)
        print(f"  {user_id}: pants saved")
    else:
        print(f"  {user_id}: no pants")


def main():
    if not API_KEY:
        print("ROBLOX_API_KEY not set; nothing to do")
        return
    for uid in [MAIN_USER_ID] + POOL_IDS:
        print(f"Fetching assets for {uid}...")
        fetch_avatar_assets(uid)


if __name__ == "__main__":
    main()
