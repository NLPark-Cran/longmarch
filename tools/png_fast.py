"""Vectorised PNG unfilter for terrarium tiles.

The per-byte Python loop in fetch_terrain.py took minutes for 600 tiles; this
does the same filters row-wise in numpy, which is what makes a denser output
grid affordable.
"""

import numpy as np


def paeth(a, b, c):
    p = a + b - c
    pa = np.abs(p - a)
    pb = np.abs(p - b)
    pc = np.abs(p - c)
    out = np.where((pa <= pb) & (pa <= pc), a, np.where(pb <= pc, b, c))
    return out


def unfilter(raw, width, height, channels=3):
    stride = width * channels
    out = np.zeros((height, stride), dtype=np.uint8)
    pos = 0
    prior = np.zeros(stride, dtype=np.int32)
    for y in range(height):
        filt = raw[pos]
        line = raw[pos + 1:pos + 1 + stride].astype(np.int32)
        pos += 1 + stride
        if filt == 0:
            row = line
        elif filt == 1:
            # Sub: cumulative sum along the row, mod 256, per channel.
            row = np.cumsum(line.reshape(-1, channels), axis=0) % 256
            row = row.reshape(-1)
        elif filt == 2:
            row = (line + prior) & 255
        elif filt == 3:
            left = np.zeros(stride, dtype=np.int32)
            left[channels:] = line[:-channels]
            row = (line + ((left + prior) >> 1)) & 255
        elif filt == 4:
            left = np.zeros(stride, dtype=np.int32)
            left[channels:] = line[:-channels]
            upleft = np.zeros(stride, dtype=np.int32)
            upleft[channels:] = prior[:-channels]
            row = (line + paeth(left, prior, upleft)) & 255
        else:
            raise ValueError("bad PNG filter %d" % filt)
        out[y] = row.astype(np.uint8)
        prior = row.astype(np.int32)
    return out.reshape(height, width, channels)
