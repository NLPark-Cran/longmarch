# -*- coding: utf-8 -*-
"""把长征全景走廊的 terrain.bin（1373×1205, 7 字节步行长）烤成一张山体阴影图 + waypoints JSON。"""
import json
import os

import numpy as np
from PIL import Image

SRC = r"D:\workspace\杭电英语\大学军事\longmarch\web\data\source"
OUT = r"D:\workspace\杭电英语\大学军事\longmarch\web\data"

meta = json.load(open(os.path.join(SRC, "terrain.json"), encoding="utf-8"))
nx, ny = meta["nx"], meta["ny"]
stride = 7
raw = np.fromfile(os.path.join(SRC, "terrain.bin"), dtype=np.uint8).reshape(-1, stride)
bits = raw[:, 0].astype(np.int32) | (raw[:, 1].astype(np.int32) << 8)
bits = np.where(bits >= 32768, bits - 65536, bits)
heights = bits.astype(np.float32).reshape(ny, nx)
print("grid", nx, ny, "elev", heights.min(), heights.max())

W = 1500
H = int(round(ny / nx * W))
ys = np.linspace(0, ny - 1, H).astype(int)
xs = np.linspace(0, nx - 1, W).astype(int)
grid = heights[np.ix_(ys, xs)]

# 夸张：原始格距约 1.2km，2500m 起伏 → 用 z = heights/1000 * 8 让山体阴影有层次
z = grid / 1000.0 * 8.0
dy, dx = np.gradient(z)
nx_ = -dx
ny_ = -dy
nz_ = np.ones_like(z)
ln = np.sqrt(nx_ * nx_ + ny_ * ny_ + nz_ * nz_)
nx_ /= ln; ny_ /= ln; nz_ /= ln

# row 0 = north (lat1=38.13 at top). ny_ positive means uphill toward south? gradient along rows increasing southward => dy>0 when elevation rises going south. so the slope normal's y (north) component = +dy... we use -ny_ for north.
L = np.array([-0.52, 0.58, 0.63]); L = L / np.linalg.norm(L)
shade = np.clip(nx_ * L[0] + (-ny_) * L[1] + nz_ * L[2], 0, 1)

t = np.clip((grid - np.percentile(grid, 1)) / (np.percentile(grid, 99) - np.percentile(grid, 1)), 0, 1)
stops = np.array([
    [0.00, 38, 60, 58],
    [0.20, 58, 86, 72],
    [0.40, 100, 110, 78],
    [0.60, 146, 130, 94],
    [0.80, 176, 158, 128],
    [1.00, 228, 222, 208],
])

def colorize(tv):
    out = np.zeros(tv.shape + (3,), dtype=np.float32)
    for i in range(len(stops) - 1):
        a, b = stops[i], stops[i + 1]
        w = np.clip((tv - a[0]) / (b[0] - a[0]), 0, 1)
        mask = (tv >= a[0]) & (tv < b[0]) if i < len(stops) - 2 else (tv >= a[0])
        for c in range(3):
            out[..., c] += np.where(mask, a[1 + c] + (b[1 + c] - a[1 + c]) * w, 0)
    return out

col = colorize(t)
lit = 0.30 + 0.70 * shade
rgb = col * lit[..., None]

yy, xx = np.mgrid[0:H, 0:W]
ux = (xx / (W - 1) - 0.5) * 2
uy = (yy / (H - 1) - 0.5) * 2
rad = np.sqrt(ux * ux + uy * uy)
fade = 1 - np.clip((rad - 0.70) / 0.55, 0, 1) ** 1.6
rgb *= fade[..., None]

Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), "RGB").save(
    os.path.join(OUT, "march-relief.jpg"), quality=86, optimize=True)
print("saved march-relief.jpg", os.path.getsize(os.path.join(OUT, "march-relief.jpg")))

l0, l1, a0, a1 = meta["lon0"], meta["lon1"], meta["lat0"], meta["lat1"]
wps = [{
    "name": w["name"],
    "x": round((w["lon"] - l0) / (l1 - l0), 5),
    "y": round((a1 - w["lat"]) / (a1 - a0), 5),
    "elev": w["elev"],
} for w in meta["waypoints"]]
out = {"lon0": l0, "lon1": l1, "lat0": a0, "lat1": a1, "waypoints": wps}
json.dump(out, open(os.path.join(OUT, "march-waypoints.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("waypoints", len(wps), "first", wps[0], "last", wps[-1])
