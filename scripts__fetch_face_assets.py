"""Fetch real Roblox face textures (from each user's DynamicHead) via Open Cloud API.

Saves as public/avatars/<id>/face.png (hero/ for the main user). Missing users
leave the file absent; the renderer falls back to the AltiWyre face pack.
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
            data = r.read()
        try:
            data = gzip.decompress(data)
        except Exception:
            pass
        return data
    except Exception as e:
        print(f"  download failed for {asset_id}: {e}")
        return None


def face_texture_id(user_id: int) -> int | None:
    try:
        url = f"https://avatar.roblox.com/v4/avatar/users/{user_id}"
        with urllib.request.urlopen(url, timeout=20) as r:
            data = json.loads(r.read().decode("utf-8"))
    except Exception as e:
        print(f"  avatar v4 fetch failed for {user_id}: {e}")
        return None
    assets = data.get("avatarModel", {}).get("assets", []) or []
    dh = [a.get("id") for a in assets if (a.get("assetType", {}) or {}).get("name") == "DynamicHead"]
    if not dh:
        return None
    raw = api_download(dh[0])
    if raw is None:
        return None
    text = raw.decode("utf-8", "ignore")
    m = re.search(r"TextureId.{0,40}?rbxassetid://(\d+)", text, re.S)
    if m:
        return int(m.group(1))
    idx = text.find("TextureId")
    if idx >= 0:
        m = re.search(r"rbxassetid://(\d+)", text[idx:idx + 80])
        if m:
            return int(m.group(1))
    return None


def fetch_face(user_id: int) -> None:
    out_dir = PUBLIC / str(user_id)
    if user_id == MAIN_USER_ID:
        out_dir = PUBLIC / "hero"
    out_dir.mkdir(parents=True, exist_ok=True)

    tid = face_texture_id(user_id)
    if tid is None:
        print(f"  {user_id}: no face texture")
        return
    img = api_download(tid)
    if img is None:
        print(f"  {user_id}: face download failed")
        return
    (out_dir / "face.png").write_bytes(img)
    print(f"  {user_id}: face saved")


def main():
    if not API_KEY:
        print("ROBLOX_API_KEY not set; nothing to do")
        return
    for uid in [MAIN_USER_ID] + POOL_IDS:
        print(f"Fetching face for {uid}...")
        fetch_face(uid)


if __name__ == "__main__":
    main()
