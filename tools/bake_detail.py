"""Bake the per-texel light term for the terrain surface.

The mesh runs at 670 m, which is too coarse to carry gullies and strata. This
writes a grayscale map, one byte per texel, that multiplies the vertex colour in
the shader: bright where the surface faces the sun and sits on a ridge, dark
where it turns away or drops into a gorge. Three channels carry the same value
because the material samples an RGB texture.

    python tools/bake_detail.py
"""

import json
import os

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "web", "assets")

# Matches the renderer: vertical exaggeration and the sun's direction.
EXAGGERATION = 3.2 / 1000.0
SUN = np.array([-0.6, 0.42, 0.58], dtype=np.float32)
SUN /= np.linalg.norm(SUN)


def noise(shape, octaves, seed):
    """Value noise summed over octaves, normalised to roughly [-1, 1]."""
    rng = np.random.default_rng(seed)
    total = np.zeros(shape, dtype=np.float32)
    weight = 0.0
    for k in range(octaves):
        grid = 2 ** (k + 2)
        lattice = rng.random((grid + 1, grid + 1), dtype=np.float32) * 2 - 1
        y = np.linspace(0, grid, shape[0], endpoint=False)
        x = np.linspace(0, grid, shape[1], endpoint=False)
        y0 = np.floor(y).astype(int)
        x0 = np.floor(x).astype(int)
        fy = (y - y0)[:, None]
        fx = (x - x0)[None, :]
        fy = fy * fy * (3 - 2 * fy)
        fx = fx * fx * (3 - 2 * fx)
        a = lattice[y0][:, x0]
        b = lattice[y0][:, x0 + 1]
        c = lattice[y0 + 1][:, x0]
        d = lattice[y0 + 1][:, x0 + 1]
        total += (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy
        weight += 1.0
    return total / weight


def main():
    with open(os.path.join(ASSETS, "terrain.json"), encoding="utf-8") as f:
        meta = json.load(f)
    ny, nx = meta["ny"], meta["nx"]
    heights = np.fromfile(
        os.path.join(ASSETS, "terrain.bin"), dtype="<i2"
    ).reshape(ny, nx).astype(np.float32)

    cell_y = (meta["lat1"] - meta["lat0"]) / (ny - 1) * meta["kmPerDegLat"]
    cell_x = (meta["lon1"] - meta["lon0"]) / (nx - 1) * meta["kmPerDegLon"]
    print("grid %dx%d, cell %.2f x %.2f km" % (nx, ny, cell_x, cell_y))

    # Smooth the field before taking gradients: the raw grid still has
    # single-sample noise that would turn into speckle under a per-texel light.
    smooth = heights.copy()
    for _ in range(2):
        smooth = (
            np.roll(smooth, 1, 0)
            + np.roll(smooth, -1, 0)
            + np.roll(smooth, 1, 1)
            + np.roll(smooth, -1, 1)
            + smooth * 4.0
        ) / 8.0

    dy, dx = np.gradient(smooth)
    nx_ = -dx / cell_x * EXAGGERATION
    ny_ = dy / cell_y * EXAGGERATION
    length = np.sqrt(nx_ * nx_ + ny_ * ny_ + 1.0)
    normal = np.stack([nx_ / length, ny_ / length, 1.0 / length], axis=-1)

    sun = (
        normal[..., 0] * SUN[0] + normal[..., 1] * SUN[1] + normal[..., 2] * SUN[2]
    ).clip(0.0, 1.0)

    # Occlusion from how far the neighbourhood rises above this texel; a plateau
    # cut by gorges reads much better with this than with slope alone.
    around = (
        np.roll(smooth, 4, 0)
        + np.roll(smooth, -4, 0)
        + np.roll(smooth, 4, 1)
        + np.roll(smooth, -4, 1)
    ) / 4.0
    ao = 1.0 - np.clip((around - smooth) / 260.0, 0.0, 1.0) * 0.5

    # A couple of octaves of fine grain: without it the interpolated gradient is
    # too smooth to convince at close range.
    grain = 0.94 + noise((ny, nx), 4, 11) * 0.06

    light = (0.42 + 0.72 * sun) * ao * grain
    light = np.clip(light, 0.05, 1.35) / 1.35

    # The material multiplies map into vertex colour, so the map has to sit
    # around 1.0 for a normal surface, not average to 0.5: a mid-grey albedo
    # would halve the terrain's brightness across the board. Range 0.55 to 1.0
    # keeps the shading readable without dimming the whole plateau.
    light = 0.55 + light * 0.45

    # Downsample to a texture the browser can hold: the map carries per-texel
    # light, and a 1024-wide grid already resolves more detail than the mesh
    # interpolates between its 670 m vertices.
    target = 1024
    factor = max(1, int(round(max(ny, nx) / target)))
    if factor > 1:
        usable = (ny // factor * factor, nx // factor * factor)
        light = light[: usable[0], : usable[1]]
        light = light.reshape(usable[0] // factor, factor, usable[1] // factor, factor)
        light = light.mean(axis=(1, 3))
        print("downsampled by %d to %dx%d" % (factor, light.shape[1], light.shape[0]))

    grey = np.round(light * 255.0).astype(np.uint8)
    rgb = np.stack([grey, grey, grey], axis=-1)
    path = os.path.join(ASSETS, "relief.bin")
    rgb.tofile(path)
    print(
        "wrote %s (%dx%d, %.1f MB)"
        % (path, light.shape[1], light.shape[0], os.path.getsize(path) / 1e6)
    )


if __name__ == "__main__":
    main()
