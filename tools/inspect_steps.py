import json
import math
import os

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "web", "assets")

with open(os.path.join(ASSETS, "terrain.json"), encoding="utf-8") as f:
    meta = json.load(f)
ny, nx = meta["ny"], meta["nx"]
h = np.fromfile(os.path.join(ASSETS, "terrain.bin"), dtype="<i2").reshape(ny, nx).astype(float)

lat0, lat1 = meta["lat0"], meta["lat1"]
lon0, lon1 = meta["lon0"], meta["lon1"]
Z = 10
TILE = 256


def merc(lat, lon):
    n = 2 ** Z
    x = (lon + 180.0) / 360.0 * n
    y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    return x, y


print("=== suspicious adjacent steps ===")
for axis, name in ((1, "col"), (0, "row")):
    step = np.abs(np.diff(h, axis=axis))
    idx = np.argwhere(step > 900)
    for j, i in idx[:10]:
        if axis == 1:
            lat = lat0 + (lat1 - lat0) * j / (ny - 1)
            lon_a = lon0 + (lon1 - lon0) * i / (nx - 1)
            lon_b = lon0 + (lon1 - lon0) * (i + 1) / (nx - 1)
            a_e, b_e = h[j, i], h[j, i + 1]
            fa, fb = merc(lat, lon_a), merc(lat, lon_b)
        else:
            lat_a = lat0 + (lat1 - lat0) * i / (ny - 1)
            lat_b = lat0 + (lat1 - lat0) * (i + 1) / (ny - 1)
            lon = lon0 + (lon1 - lon0) * j / (nx - 1)
            a_e, b_e = h[i, j], h[i + 1, j]
            fa, fb = merc(lat_a, lon), merc(lat_b, lon)
        print(
            "%s j=%d i=%d  lat=%.3f lon=%.3f  %0.f -> %0.f m  tiles (%d,%d)->(%d,%d)"
            % (name, j, i, lat if axis == 1 else lat_a, lon_a if axis == 1 else lon,
               a_e, b_e, int(fa[0]), int(fa[1]), int(fb[0]), int(fb[1]))
        )
