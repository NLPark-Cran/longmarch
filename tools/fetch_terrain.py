"""Build the terrain heightfield for the Long March corridor.

Fetches AWS Terrain Tiles (terrarium PNG), decodes elevation, and writes a
binary heightfield plus a JSON header. Run once; the output is committed so the
browser never talks to S3.

    python tools/fetch_terrain.py

Output:
    web/assets/terrain.bin     Float32 heights, row-major, (nx * ny) values
    web/assets/terrain.json    grid definition for the MoonBit side
"""

import concurrent.futures
import json
import math
import os
import struct
import sys
import urllib.error
import urllib.request
import zlib

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "web", "assets")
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
Z = 9                      # terrarium zoom; ~300 m per sample at this latitude
TILE = 256
STEP = 0.02                # output grid spacing in degrees


def mercator(lat, lon, z):
    """Web-mercator tile coordinate as floats."""
    n = 2 ** z
    x = (lon + 180.0) / 360.0 * n
    y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    return x, y


def unfilter_png(data):
    """Decode an 8-bit RGB PNG into a (h, w, 3) uint8 array."""
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("not a PNG")
    pos, idat, w, h, ctype = 8, b"", 0, 0, 0
    while pos < len(data):
        length, kind = struct.unpack(">I4s", data[pos:pos + 8])
        body = data[pos + 8:pos + 8 + length]
        if kind == b"IHDR":
            w, h, _, ctype = struct.unpack(">IIBB", body[:10])
        elif kind == b"IDAT":
            idat += body
        pos += 12 + length
    if ctype != 2:
        raise ValueError("expected RGB, got colour type %d" % ctype)
    raw = np.frombuffer(zlib.decompress(idat), dtype=np.uint8)
    stride = w * 3
    out = np.zeros((h, stride), dtype=np.uint8)
    for y in range(h):
        base = y * (stride + 1)
        filt = int(raw[base])
        line = raw[base + 1:base + 1 + stride].astype(np.int32)
        prev = out[y - 1].astype(np.int32) if y else np.zeros(stride, np.int32)
        if filt == 0:
            out[y] = line
            continue
        if filt == 1:
            for i in range(3, stride):
                line[i] = (line[i] + line[i - 3]) & 255
        elif filt == 2:
            line = (line + prev) & 255
        elif filt == 3:
            for i in range(stride):
                a = line[i - 3] if i >= 3 else 0
                line[i] = (line[i] + ((a + prev[i]) >> 1)) & 255
        elif filt == 4:
            for i in range(stride):
                a = line[i - 3] if i >= 3 else 0
                c = prev[i - 3] if i >= 3 else 0
                b = prev[i]
                pa = a + b - c
                da, db, dc = abs(pa - a), abs(pa - b), abs(pa - c)
                line[i] = (line[i] + (a if da <= db and da <= dc else b if db <= dc else c)) & 255
        out[y] = line
    return out.reshape(h, w, 3)


def decode_tile(rgb):
    """Terrarium encoding: elevation = R*256 + G + B/256 - 32768."""
    r = rgb[:, :, 0].astype(np.float64)
    g = rgb[:, :, 1].astype(np.float64)
    b = rgb[:, :, 2].astype(np.float64)
    return r * 256.0 + g + b / 256.0 - 32768.0


def tile_key(tx, ty):
    return (Z, tx, ty)


def fetch_one(key):
    z, tx, ty = key
    path = os.path.join(CACHE_DIR, "%d_%d_%d.npy" % (z, tx, ty))
    if os.path.exists(path):
        try:
            return key, np.load(path)
        except Exception:
            pass
    url = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png" % (z, tx, ty)
    last = None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                data = r.read()
            elev = decode_tile(unfilter_png(data))
            np.save(path, elev.astype(np.float32))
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

    # Assemble row by row; each row touches only a few tiles.
    grid = np.zeros((ny, nx), dtype=np.float32)
    for j in range(ny):
        row_ty = int(ty[j])
        row_py = int(py[j])
        for a in np.unique(tx):
            i0 = int(np.searchsorted(tx, a))
            i1 = int(np.searchsorted(tx, a, side="right"))
            tile = tiles[tile_key(int(a), row_ty)]
            grid[j, i0:i1] = tile[row_py, px[i0:i1]]

    lo, hi = float(grid.min()), float(grid.max())
    print("elevation %.0f..%.0f m" % (lo, hi))

    grid.astype("<f4").tofile(os.path.join(OUT_DIR, "terrain.bin"))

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
