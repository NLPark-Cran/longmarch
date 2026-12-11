"""量一下截图里的亮度分布，判断地形是不是压得太暗、发闷。

判断标准：星空/纯黑背景的作品里，主体应该在中间调有足够多的像素。
如果直方图挤在最暗两格，说明整体欠曝。
"""

import sys

import numpy as np
from PIL import Image

path = sys.argv[1] if len(sys.argv) > 1 else "D:/workspace/杭电英语/大学军事/longmarch/docs/evidence/root41-day49.png"
image = Image.open(path).convert("RGB")
arr = np.asarray(image, dtype=np.float32)

# Rec.709 亮度
luma = arr[..., 0] * 0.2126 + arr[..., 1] * 0.7152 + arr[..., 2] * 0.0722

print("size %dx%d" % (image.width, image.height))
print("mean %.2f  median %.2f  p90 %.1f  max %.1f" % (
    luma.mean(), np.median(luma), np.percentile(luma, 90), luma.max()))

hist, _ = np.histogram(luma, bins=16, range=(0, 256))
total = luma.size
for i, count in enumerate(hist):
    bar = "#" * int(count / total * 220)
    print("%3d-%3d  %6.3f  %s" % (i * 16, i * 16 + 15, count / total, bar))

# 地形区域（中间偏上）单独看
h, w = luma.shape
core = luma[int(h * 0.25):int(h * 0.75), int(w * 0.30):int(w * 0.85)]
print("core region mean %.2f  p90 %.1f" % (core.mean(), np.percentile(core, 90)))
