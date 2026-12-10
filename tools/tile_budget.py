import math
import sys

sys.path.insert(0, "tools")
import numpy as np

import fetch_terrain as f

lats = [p[1] for p in f.ROUTE]
lons = [p[2] for p in f.ROUTE]
lat0, lat1 = min(lats) - f.MARGIN_DEG, max(lats) + f.MARGIN_DEG
lon0, lon1 = min(lons) - f.MARGIN_DEG, max(lons) + f.MARGIN_DEG
print("bbox lat {:.2f}..{:.2f}  lon {:.2f}..{:.2f}".format(lat0, lat1, lon0, lon1))

for z in (9, 10, 11):
    n = 2 ** z
    fx = (np.array([lon0, lon1]) + 180) / 360 * n
    fy = (1 - np.arcsinh(np.tan(np.radians(np.array([lat0, lat1])))) / math.pi) / 2 * n
    w = int(fx[1]) - int(fx[0]) + 1
    h = int(fy[1]) - int(fy[0]) + 1
    print(
        "z{}: {} x {} = {} tiles, {:.0f} m per sample at this latitude".format(
            z, w, h, w * h, 156543 * math.cos(math.radians(30)) / n
        )
    )
