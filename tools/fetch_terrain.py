"""Build the terrain heightfield for the Long March corridor.

Fetches AWS Terrain Tiles (terrarium PNG), decodes elevation, and writes a
binary heightfield plus a JSON header. Run once; the output is committed so the
browser never talks to S3.

    python tools/fetch_terrain.py

Output:
    web/data/source/terrain.bin    int16 heights, row-major, (nx * ny) values
    web/data/source/terrain.json   grid definition consumed by bake_relief.py
"""

import concurrent.futures
import io
import json
import math
import os
import sys
import urllib.error
import urllib.request

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "web", "data", "source")
CACHE_DIR = os.path.join(ROOT, ".tile-cache")

# Route waypoints, in marching order.
ROUTE = [
    ("瑞金",       25.885, 116.027),
    ("于都",       25.953, 115.415),
    ("信丰",       25.387, 114.933),
    ("汝城",       25.554, 113.685),
    ("宜章",       25.401, 112.948),
    ("全州",       25.929, 111.073),
    ("兴安",       25.612, 110.672),
    ("通道",       26.157, 109.783),
    ("黎平",       26.231, 109.137),
    ("瓮安",       27.077, 107.477),
    ("遵义",       27.725, 106.926),
    ("桐梓",       28.133, 106.826),
    ("娄山关",     27.980, 106.720),
    ("土城",       28.290, 105.990),
    ("赤水",       28.430, 105.870),
    ("扎西",       27.850, 105.050),
    ("毕节",       27.302, 105.291),
    ("贵阳",       26.578, 106.713),
    ("安顺",       26.253, 105.947),
    ("盘县",       25.708, 104.471),
    ("曲靖",       25.490, 103.796),
    ("昆明",       24.880, 102.833),
    ("禄劝",       25.552, 102.473),
    ("皎平渡",     26.303, 102.373),
    ("会理",       26.656, 102.245),
    ("德昌",       27.403, 102.177),
    ("西昌",       27.894, 102.264),
    ("冕宁",       28.550, 102.170),
    ("安顺场",     29.262, 102.278),
    ("泸定",       29.914, 102.233),
    ("康定",       30.051, 101.963),
    ("夹金山",     30.835, 102.680),
    ("宝兴",       30.368, 102.812),
    ("懋功",       31.030, 102.360),
    ("梦笔山",     31.950, 102.320),
    ("卓克基",     31.850, 102.280),
    ("松潘",       32.650, 103.600),
    ("毛尔盖",     32.560, 103.190),
    ("腊子口",     34.130, 103.720),
    ("哈达铺",     34.230, 104.200),
    ("榜罗镇",     35.020, 105.020),
    ("会宁",       35.690, 105.050),
    ("吴起镇",     36.930, 108.170),
]

MARGIN_DEG = 1.2
Z = 10                     # terrarium zoom; about 132 m per sample here
TILE = 256
STEP = 0.012               # output spacing in degrees, about 1.3 km


def mercator(lat, lon, z):
    """Web-mercator tile coordinate as floats."""
    n = 2 ** z
    x = (lon + 180.0) / 360.0 * n
    y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    return x, y


def unfilter_png(data):
    """Decode an 8-bit RGB PNG into a (h, w, 3) uint8 array."""
    image = Image.open(io.BytesIO(data)).convert("RGB")
    return np.asarray(image, dtype=np.uint8)


def decode_tile(rgb):
    """Terrarium encoding: elevation = R*256 + G + B/256 - 32768."""
    r = rgb[:, :, 0].astype(np.float32)
    g = rgb[:, :, 1].astype(np.float32)
    b = rgb[:, :, 2].astype(np.float32)
    return r * 256.0 + g + b / 256.0 - 32768.0


def tile_key(tx, ty):
    return (Z, tx, ty)


def fetch_one(key):
    z, tx, ty = key
    path = os.path.join(CACHE_DIR, "%d_%d_%d.npy" % (z, tx, ty))
    if os.path.exists(path):
        try:
            elev = np.load(path)
            # A tile interrupted mid-write comes back with the int16 limits or a
            # wrong shape; both are outside any real elevation, so one range
            # check covers torn files without needing a checksum per tile.
            if elev.shape == (TILE, TILE) and elev.min() > -1000 and elev.max() < 9000:
                return key, elev
        except Exception:
            pass
        os.remove(path)
    url = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png" % (z, tx, ty)
    last = None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                data = r.read()
            elev = decode_tile(unfilter_png(data))
            # Write through a temp name: an interrupt then cannot leave a torn
            # .npy that the next run would trust. np.save appends its own
            # extension, so the temp name has to be a real file handle.
            tmp = path + ".tmp"
            with open(tmp, "wb") as handle:
                np.save(handle, elev.astype(np.float32))
            os.replace(tmp, path)
            return key, elev
        except (urllib.error.URLError, OSError, ValueError) as exc:
            last = exc
    raise RuntimeError("tile %d/%d/%d failed: %s" % (z, tx, ty, last))


def main():
    lats = [p[1] for p in ROUTE]
    lons = [p[2] for p in ROUTE]
    lat0, lat1 = min(lats) - MARGIN_DEG, max(lats) + MARGIN_DEG
    lon0, lon1 = min(lons) - MARGIN_DEG, max(lons) + MARGIN_DEG
    nx = int(round((lon1 - lon0) / STEP)) + 1
    ny = int(round((lat1 - lat0) / STEP)) + 1
    print("grid %d x %d = %d samples, lat %.2f..%.2f lon %.2f..%.2f"
          % (nx, ny, nx * ny, lat0, lat1, lon0, lon1), flush=True)

    os.makedirs(CACHE_DIR, exist_ok=True)
    os.makedirs(OUT_DIR, exist_ok=True)

    # Sample positions in fractional tile coordinates.
    lat_axis = lat0 + (lat1 - lat0) * np.arange(ny) / (ny - 1)
    lon_axis = lon0 + (lon1 - lon0) * np.arange(nx) / (nx - 1)
    n = 2 ** Z
    fx = (lon_axis + 180.0) / 360.0 * n
    fy = (1 - np.arcsinh(np.tan(np.radians(lat_axis))) / math.pi) / 2 * n

    tx = np.floor(fx).astype(np.int64)
    ty = np.floor(fy).astype(np.int64)
    px = np.clip(((fx - tx) * TILE).astype(np.int64), 0, TILE - 1)
    py = np.clip(((fy - ty) * TILE).astype(np.int64), 0, TILE - 1)

    keys = sorted({tile_key(int(a), int(b)) for a in np.unique(tx) for b in np.unique(ty)})
    print("need %d tiles" % len(keys), flush=True)

    tiles = {}
    done = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as pool:
        for key, elev in pool.map(fetch_one, keys):
            tiles[key] = elev
            done += 1
            if done % 100 == 0 or done == len(keys):
                print("  %d/%d tiles" % (done, len(keys)), flush=True)

    # Assemble by gather rather than a Python loop over rows and tiles: build a
    # flat index into a stacked tile array, then one fancy-index pass fills the
    # whole grid. 3700 tiles x 65k floats is 240 MB, which is fine, and it turns
    # a two-minute loop into milliseconds.
    keys_sorted = sorted(tiles)
    tile_index = {key: n for n, key in enumerate(keys_sorted)}
    stack = np.stack([tiles[key] for key in keys_sorted])
    flat = np.zeros((ny, nx), dtype=np.float32)
    for j in range(ny):
        row_ty = int(ty[j])
        for a in np.unique(tx):
            i0 = int(np.searchsorted(tx, a))
            i1 = int(np.searchsorted(tx, a, side="right"))
            n = tile_index[(Z, int(a), row_ty)]
            flat[j, i0:i1] = stack[n, int(py[j]), px[i0:i1]]
    grid = flat

    lo, hi = float(grid.min()), float(grid.max())
    print("elevation %.0f..%.0f m" % (lo, hi))

    grid.astype("<i2").tofile(os.path.join(OUT_DIR, "terrain.bin"))

    # Local tangent-plane projection about the grid centre: equirectangular,
    # accurate to a fraction of a percent over 20 degrees, and it keeps the
    # MoonBit side free of projection code.
    cx, cy = (lon0 + lon1) / 2, (lat0 + lat1) / 2
    km_per_deg_lat = 111.132
    km_per_deg_lon = 111.320 * math.cos(math.radians(cy))

    def elev_at(lat, lon):
        f = mercator(lat, lon, Z)
        t = tiles[tile_key(int(f[0]), int(f[1]))]
        return float(t[int((f[1] % 1) * TILE), int((f[0] % 1) * TILE)])

    meta = {
        "nx": nx,
        "ny": ny,
        "lat0": lat0,
        "lat1": lat1,
        "lon0": lon0,
        "lon1": lon1,
        "minElev": lo,
        "maxElev": hi,
        "kmPerDegLat": km_per_deg_lat,
        "kmPerDegLon": km_per_deg_lon,
        "waypoints": [
            {
                "name": name,
                "lat": lat,
                "lon": lon,
                "x": (lon - cx) * km_per_deg_lon,
                "y": (lat - cy) * km_per_deg_lat,
                "elev": elev_at(lat, lon),
            }
            for name, lat, lon in ROUTE
        ],
    }
    with open(os.path.join(OUT_DIR, "terrain.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)

    print("wrote terrain.bin (%.1f MB) and terrain.json (%d waypoints)"
          % (os.path.getsize(os.path.join(OUT_DIR, "terrain.bin")) / 1e6, len(ROUTE)))


if __name__ == "__main__":
    sys.exit(main())
