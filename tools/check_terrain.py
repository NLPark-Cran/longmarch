"""Sanity-check the baked heightfield before building geometry from it."""

import json
import os

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "web", "assets")

with open(os.path.join(ASSETS, "terrain.json"), encoding="utf-8") as f:
    meta = json.load(f)
grid = np.fromfile(os.path.join(ASSETS, "terrain.bin"), dtype="<f4").reshape(
    meta["ny"], meta["nx"])

print("shape", grid.shape, "nan", int(np.isnan(grid).sum()))
print("min %.0f  max %.0f  mean %.0f" % (grid.min(), grid.max(), grid.mean()))

neg = grid < 0
print("negative samples %d (%.4f%%)" % (int(neg.sum()), 100 * neg.mean()))
if neg.any():
    ys, xs = np.nonzero(neg)
    lat = lambda j: meta["lat0"] + (meta["lat1"] - meta["lat0"]) * j / (meta["ny"] - 1)
    lon = lambda i: meta["lon0"] + (meta["lon1"] - meta["lon0"]) * i / (meta["nx"] - 1)
    print("  lat %.3f..%.3f  lon %.3f..%.3f" % (lat(ys.min()), lat(ys.max()),
                                                lon(xs.min()), lon(xs.max())))
    print("  values %.0f..%.0f" % (grid[neg].min(), grid[neg].max()))

print("elevation histogram")
for lo, hi in [(0, 200), (200, 500), (500, 1000), (1000, 2000), (2000, 3000),
               (3000, 4000), (4000, 5000), (5000, 6000), (6000, 8000)]:
    count = int(((grid >= lo) & (grid < hi)).sum())
    print("  %5d-%5d m  %7d  %5.2f%%" % (lo, hi, count, 100 * count / grid.size))

# The route should climb monotonically into the west; a flat corridor means the
# tiles did not decode.
print("waypoints by elevation, top 8")
for w in sorted(meta["waypoints"], key=lambda w: -w["elev"])[:8]:
    print("  %-8s %6.0f m" % (w["name"], w["elev"]))
