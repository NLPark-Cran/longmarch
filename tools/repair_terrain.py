"""Remove spike samples from the baked heightfield.

AWS terrarium tiles carry isolated bad samples: a single pixel sitting hundreds
of metres off from all eight of its neighbours. At 670 m spacing those read as
needles on the ridgelines.

The test is a spike, not a slope: a sample is wrong when it differs from the
median of its neighbourhood by more than the local relief, while its
neighbours agree with each other. A genuine cliff (a gorge wall) fails that
test because its neighbours do not disagree with the median on both sides.

    python tools/repair_terrain.py
"""

import json
import os

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "web", "assets")

# Terrarium's own quantisation is 1/256 m, so anything under this is signal.
SPIKE_M = 300.0


def main():
    with open(os.path.join(ASSETS, "terrain.json"), encoding="utf-8") as f:
        meta = json.load(f)
    ny, nx = meta["ny"], meta["nx"]
    heights = np.fromfile(
        os.path.join(ASSETS, "terrain.bin"), dtype="<i2"
    ).reshape(ny, nx).astype(np.float32)

    padded = np.pad(heights, 1, mode="edge")
    stack = np.stack(
        [
            padded[dy:dy + ny, dx:dx + nx]
            for dy in range(3)
            for dx in range(3)
        ]
    )

    total = 0
    for _ in range(4):
        padded = np.pad(heights, 1, mode="edge")
        stack = np.stack(
            [
                padded[dy:dy + ny, dx:dx + nx]
                for dy in range(3)
                for dx in range(3)
            ]
        )
        median = np.median(stack, axis=0)
        deviation = np.abs(heights - median)
        # Neighbour agreement: the local spread excluding the centre sample.
        others = np.delete(stack, 4, axis=0)
        spread = others.max(axis=0) - others.min(axis=0)

        spikes = (deviation > SPIKE_M) & (spread < deviation * 0.5)
        count = int(spikes.sum())
        if count == 0:
            break
        heights[spikes] = median[spikes]
        total += count
        print("pass: repaired %d spikes" % count)

    print("total repaired: %d" % total)
    np.round(heights).astype("<i2").tofile(os.path.join(ASSETS, "terrain.bin"))
    print("rewrote terrain.bin, elevation %.0f..%.0f m"
          % (heights.min(), heights.max()))


if __name__ == "__main__":
    main()
