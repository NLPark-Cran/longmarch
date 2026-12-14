"""把四渡赤水的高程和法线烤成两张 RGBA8 PNG。

height.png : R = 高字节, G = 低字节, 合起来是 16 位高程。2518 米落差摊到
             65535 级, 每级 4 厘米, 不会出现台阶。
normal.png : R = 法线 x, G = 法线 z, 从 [-1,1] 映射到 [0,255]。
             y 分量在着色器里用 sqrt(1 - x² - z²) 还原。

两张都保持 8 位, 是因为任何 WebGL2 都能直接上传 RGBA8,
不依赖浮点纹理扩展; 这台机器的 D3D11 后端直接拒绝 R16F。

坡度按「公里/公里」算。第一版把米和公里混在一起, 差 1000 倍,
所以整片地形渲染成了平的黑色。
"""

import json
import os

import numpy as np
from PIL import Image

SOURCE = "D:/workspace/杭电英语/大学军事/longmarch/web/data/source"
OUT = "D:/workspace/杭电英语/大学军事/longmarch/web/data"

with open(os.path.join(OUT, "relief.spec.json"), encoding="utf-8") as handle:
    spec = json.load(handle)

with open(os.path.join(SOURCE, "terrain.json"), encoding="utf-8") as handle:
    meta = json.load(handle)

nx, ny = meta["nx"], meta["ny"]
stride = spec["packed_stride"]

raw = np.fromfile(os.path.join(SOURCE, "terrain.bin"), dtype=np.uint8).reshape(-1, stride)
bits = raw[:, 0].astype(np.int32) | (raw[:, 1].astype(np.int32) << 8)
bits = np.where(bits >= 32768, bits - 65536, bits)
heights = bits.astype(np.float32).reshape(ny, nx)

lon_axis = np.linspace(meta["lon0"], meta["lon1"], nx)
lat_axis = np.linspace(meta["lat0"], meta["lat1"], ny)
row0 = int(np.searchsorted(lat_axis, spec["lat0"]))
row1 = int(np.searchsorted(lat_axis, spec["lat1"]))
col0 = int(np.searchsorted(lon_axis, spec["lon0"]))
col1 = int(np.searchsorted(lon_axis, spec["lon1"]))
crop = heights[row0:row1, col0:col1]
print("crop %s from %s" % (crop.shape, (ny, nx)))


def resample(src, width, height):
    return np.array(
        Image.fromarray(src).resize((width, height), Image.LANCZOS),
        dtype=np.float32,
    )


def blur(field, passes):
    out = field
    for _ in range(passes):
        padded = np.pad(out, 1, mode="edge")
        acc = np.zeros_like(out)
        for dz in range(3):
            for dx in range(3):
                acc += padded[dz:dz + out.shape[0], dx:dx + out.shape[1]]
        out = acc / 9.0
    return out


mid_lat = (spec["lat0"] + spec["lat1"]) / 2.0
span_x_km = (spec["lon1"] - spec["lon0"]) * 111.320 * np.cos(np.radians(mid_lat))
span_z_km = (spec["lat1"] - spec["lat0"]) * 111.132

# 垂直夸张。世界单位是公里, 高程单位是米, 所以 0.001 是真实比例。
# 之前用 0.034 等于 34 倍, 1000 米高差被拉成 34 公里, 山成了刀片。
# 6 倍既看得出起伏, 又不会把山拉成尖刺。
EXAGGERATE = 0.006

report = {}
for name, width, height, passes in (
    ("hi", spec["width"], spec["height"], spec["smooth_passes"]),
    ("lo", spec["map_width"], spec["map_height"], 1),
):
    grid = resample(crop, width, height)
    if passes:
        grid = blur(grid, passes)

    lo, hi = float(grid.min()), float(grid.max())
    span = max(1.0, hi - lo)

    cell_x_km = span_x_km / (width - 1)
    cell_z_km = span_z_km / (height - 1)

    # 梯度保持「米/公里」。顶点着色器里 world.y = 米高程 * EXAGGERATE、
    # world.x = 公里, 所以斜率就是 (米差 * EXAGGERATE) / 公里距离。
    # 之前先把米除 1000 换成公里, 等于少乘 1000 倍, 法线偏角只剩千分之几,
    # 量化成 8 位后整张图塌成 127, 地形在着色器里是一块平板。
    dz_dx = np.gradient(grid, axis=1) / cell_x_km
    dz_dz = np.gradient(grid, axis=0) / cell_z_km

    n_x = -dz_dx * EXAGGERATE
    n_z = -dz_dz * EXAGGERATE
    length = np.sqrt(n_x * n_x + 1.0 + n_z * n_z)
    n_x /= length
    n_z /= length

    encoded = np.clip(np.round((grid - lo) / span * 65535.0), 0, 65535).astype(np.uint32)

    height_rgba = np.zeros((height, width, 4), dtype=np.uint8)
    height_rgba[..., 0] = (encoded >> 8).astype(np.uint8)
    height_rgba[..., 1] = (encoded & 0xFF).astype(np.uint8)
    height_rgba[..., 3] = 255

    normal_rgba = np.zeros((height, width, 4), dtype=np.uint8)
    normal_rgba[..., 0] = np.clip(np.round((n_x * 0.5 + 0.5) * 255.0), 0, 255).astype(np.uint8)
    normal_rgba[..., 1] = np.clip(np.round((n_z * 0.5 + 0.5) * 255.0), 0, 255).astype(np.uint8)
    normal_rgba[..., 3] = 255

    height_path = os.path.join(OUT, "relief-%s-height.png" % name)
    normal_path = os.path.join(OUT, "relief-%s-normal.png" % name)
    Image.fromarray(height_rgba, mode="RGBA").save(height_path, optimize=True)
    Image.fromarray(normal_rgba, mode="RGBA").save(normal_path, optimize=True)

    report[name] = {"min": lo, "max": hi}
    print("%s %dx%d  %.0f..%.0f m  height %d B  normal %d B" % (
        name, width, height, lo, hi,
        os.path.getsize(height_path), os.path.getsize(normal_path),
    ))

frame = {
    "lon0": spec["lon0"],
    "lon1": spec["lon1"],
    "lat0": spec["lat0"],
    "lat1": spec["lat1"],
    "width": spec["width"],
    "height": spec["height"],
    "mapWidth": spec["map_width"],
    "mapHeight": spec["map_height"],
    "minElev": report["hi"]["min"],
    "maxElev": report["hi"]["max"],
    "spanXKm": float(span_x_km),
    "spanZKm": float(span_z_km),
    "exaggerate": EXAGGERATE,
}
with open(os.path.join(OUT, "relief.json"), "w", encoding="utf-8") as handle:
    json.dump(frame, handle, ensure_ascii=False, indent=1)
print("relief.json written, exaggerate = %.4f" % EXAGGERATE)
