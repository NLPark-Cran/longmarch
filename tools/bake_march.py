# -*- coding: utf-8 -*-
"""把长征全景走廊的 terrain.bin 烤成山体阴影图 + 等高线 + waypoints JSON。

v99：裁掉上下空边，画面从 1500x1316 变成更贴宽屏的比例；山体提亮，加
200m 细等高线 / 1000m 粗等高线，让地貌读起来有层级。waypoints 的 y 同步
换算到裁剪后的坐标系。
"""
import json
import os

import numpy as np
from PIL import Image

SRC = r"D:\workspace\杭电英语\大学军事\longmarch\web\data\source"
OUT = r"D:\workspace\杭电英语\大学军事\longmarch\web\data"

CROP_TOP = 0.055
CROP_BOT = 0.875
W = 1500

meta = json.load(open(os.path.join(SRC, "terrain.json"), encoding="utf-8"))
nx, ny = meta["nx"], meta["ny"]
raw = np.fromfile(os.path.join(SRC, "terrain.bin"), dtype=np.uint8).reshape(-1, 7)
bits = raw[:, 0].astype(np.int32) | (raw[:, 1].astype(np.int32) << 8)
bits = np.where(bits >= 32768, bits - 65536, bits)
heights = bits.astype(np.float32).reshape(ny, nx)

r0 = int(round(CROP_TOP * (ny - 1)))
r1 = int(round(CROP_BOT * (ny - 1))) + 1
sub = heights[r0:r1, :]
H = int(round(sub.shape[0] / sub.shape[1] * W))
grid = np.array(Image.fromarray(sub.astype(np.float32)).resize((W, H), Image.LANCZOS), dtype=np.float32)
print("crop rows", r0, r1, "->", W, "x", H, "elev", grid.min(), grid.max())

# 山体阴影：夸张 4.6，主光从西北高处打下来
z = grid / 1000.0 * 4.6
dy, dx = np.gradient(z)
nx_ = -dx
ny_ = -dy
nz_ = np.ones_like(z)
ln = np.sqrt(nx_ * nx_ + ny_ * ny_ + nz_ * nz_)
nx_ /= ln; ny_ /= ln; nz_ /= ln

L = np.array([-0.46, 0.50, 0.73]); L = L / np.linalg.norm(L)
shade = np.clip(nx_ * L[0] + (-ny_) * L[1] + nz_ * L[2], 0, 1)

# 高程色带：低地墨绿 → 中山橄榄 → 高原赭 → 山脊浅米
t = np.clip((grid - np.percentile(grid, 1)) / (np.percentile(grid, 99) - np.percentile(grid, 1)), 0, 1)
stops = np.array([
    [0.00, 34, 58, 54],
    [0.18, 52, 82, 70],
    [0.38, 78, 104, 76],
    [0.58, 112, 124, 86],
    [0.78, 160, 136, 94],
    [0.92, 204, 176, 126],
    [1.00, 240, 228, 204],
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
lit = 0.54 + 0.46 * shade
rgb = col * lit[..., None]

# 等高线：200m 细线、1000m 粗线
band_minor = np.floor(grid / 200.0).astype(np.int32)
minor = np.zeros((H, W), dtype=bool)
minor[:, :-1] |= band_minor[:, :-1] != band_minor[:, 1:]
minor[:-1, :] |= band_minor[:-1, :] != band_minor[1:, :]
band_major = np.floor(grid / 1000.0).astype(np.int32)
major = np.zeros((H, W), dtype=bool)
major[:, :-1] |= band_major[:, :-1] != band_major[:, 1:]
major[:-1, :] |= band_major[:-1, :] != band_major[1:, :]

gold = np.array([216.0, 179.0, 106.0])
rgb[minor] = rgb[minor] * 0.86 + gold * 0.14
rgb[major] = rgb[major] * 0.72 + gold * 0.28

# 边缘轻压暗，让地图和左侧面板衔接自然
yy, xx = np.mgrid[0:H, 0:W]
ux = (xx / (W - 1) - 0.5) * 2
uy = (yy / (H - 1) - 0.5) * 2
rad = np.sqrt(ux * ux * 0.8 + uy * uy * 1.1)
edge = 1 - np.clip((rad - 0.92) / 0.30, 0, 1) ** 1.5
rgb *= (0.74 + 0.26 * edge)[..., None]

Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), "RGB").save(
    os.path.join(OUT, "march-relief.jpg"), quality=86, optimize=True)
print("saved march-relief.jpg", os.path.getsize(os.path.join(OUT, "march-relief.jpg")))

l0, l1, a0, a1 = meta["lon0"], meta["lon1"], meta["lat0"], meta["lat1"]
wps = []
for w in meta["waypoints"]:
    fy = (a1 - w["lat"]) / (a1 - a0)
    yc = min(1.0, max(0.0, (fy - CROP_TOP) / (CROP_BOT - CROP_TOP)))
    wps.append({
        "name": w["name"],
        "x": round((w["lon"] - l0) / (l1 - l0), 5),
        "y": round(yc, 5),
        "elev": w["elev"],
    })
out = {"lon0": l0, "lon1": l1, "lat0": a0, "lat1": a1, "width": W, "height": H, "waypoints": wps}
json.dump(out, open(os.path.join(OUT, "march-waypoints.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("waypoints", len(wps), "size", W, H, "first", wps[0], "last", wps[-1])
