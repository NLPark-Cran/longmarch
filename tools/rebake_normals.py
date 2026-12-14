"""从已发布的高程 PNG 重算法线 PNG。

源高程有 600MB，只在本地烘焙用。法线其实可以直接从 height 图推，
不必每次重烤都碰源数据。

梯度保持「米/公里」，与顶点着色器 world.y = 米 * exaggerate 对齐。
求梯度前把高程做两遍 3x3 均值，否则像素级噪声被垂直夸张放大，
山脊会碎成一片颗粒。

用法：python tools/rebake_normals.py
"""

import io
import json
import os

import numpy as np
from PIL import Image

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web", "data") + os.sep
frame = json.load(io.open(BASE + "relief.json", encoding="utf-8"))

for name in ("hi", "lo"):
    arr = np.array(Image.open(BASE + "relief-%s-height.png" % name))
    code = arr[..., 0].astype(np.float64) * 256.0 + arr[..., 1].astype(np.float64)
    elev = frame["minElev"] + code / 65535.0 * (frame["maxElev"] - frame["minElev"])
    rows, cols = elev.shape

    cell_x_km = frame["spanXKm"] / (cols - 1)
    cell_z_km = frame["spanZKm"] / (rows - 1)

    smooth = elev
    for _ in range(2):
        pad = np.pad(smooth, 1, mode="edge")
        acc = np.zeros_like(smooth)
        for dy in range(3):
            for dx in range(3):
                acc += pad[dy:dy + rows, dx:dx + cols]
        smooth = acc / 9.0

    dz_dx = np.gradient(smooth, axis=1) / cell_x_km
    dz_dz = np.gradient(smooth, axis=0) / cell_z_km

    n_x = -dz_dx * frame["exaggerate"]
    n_z = -dz_dz * frame["exaggerate"]
    length = np.sqrt(n_x * n_x + 1.0 + n_z * n_z)
    n_x /= length
    n_z /= length

    out = np.zeros((rows, cols, 4), dtype=np.uint8)
    out[..., 0] = np.clip(np.round((n_x * 0.5 + 0.5) * 255.0), 0, 255).astype(np.uint8)
    out[..., 1] = np.clip(np.round((n_z * 0.5 + 0.5) * 255.0), 0, 255).astype(np.uint8)
    out[..., 3] = 255

    Image.fromarray(out, mode="RGBA").save(BASE + "relief-%s-normal.png" % name, optimize=True)
    print("%s  R %d..%d   G %d..%d   |nx| mean %.3f" % (
        name,
        int(out[..., 0].min()), int(out[..., 0].max()),
        int(out[..., 1].min()), int(out[..., 1].max()),
        float(np.abs(n_x).mean()),
    ))
