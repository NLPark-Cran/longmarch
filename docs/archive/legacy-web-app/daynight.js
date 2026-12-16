// 日夜循环层。
//
// 按场景设置光照色调和强度：凌晨偏蓝、白天正常、黄昏偏暖。
// 色调只进 uTint，光照方向由 main.js 的 LIGHT 常量单独给。
//
// 亮度不能为了氛围压到看不清地形：凌晨和夜晚只是偏色，
// 之前凌晨 intensity 0.6、颜色 [0.4, 0.5, 0.7]，整片地形黑到看不见。

export function getLightForScene(scene) {
  const date = scene.date || '';

  if (date.includes('凌晨') || date.includes('拂晓')) {
    return {
      color: [0.74, 0.82, 0.96],
      intensity: 1.05,
    };
  } else if (date.includes('黄昏') || date.includes('傍晚')) {
    return {
      color: [1.0, 0.88, 0.72],
      intensity: 1.0,
    };
  } else if (date.includes('夜')) {
    return {
      color: [0.66, 0.74, 0.90],
      intensity: 0.95,
    };
  } else {
    return {
      color: [1.0, 0.98, 0.94],
      intensity: 1.0,
    };
  }
}
