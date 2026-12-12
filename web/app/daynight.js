// 日夜循环层。
//
// 按场景设置光照：凌晨暗蓝、白天正常、黄昏橙红。
// 这让地图更真实：不同时间有不同的氛围。
//
// 用着色器 uniform 控制光照颜色和强度。

export function getLightForScene(scene) {
  // 从场景的 date 字段判断时间
  const date = scene.date || '';

  if (date.includes('凌晨') || date.includes('拂晓')) {
    // 凌晨：暗蓝色调
    return {
      color: [0.4, 0.5, 0.7],
      intensity: 0.6,
    };
  } else if (date.includes('黄昏') || date.includes('傍晚')) {
    // 黄昏：橙红色调
    return {
      color: [1.0, 0.7, 0.4],
      intensity: 0.8,
    };
  } else if (date.includes('夜')) {
    // 夜晚：深蓝色调
    return {
      color: [0.2, 0.3, 0.5],
      intensity: 0.4,
    };
  } else {
    // 白天：正常光照
    return {
      color: [1.0, 0.95, 0.85],
      intensity: 1.0,
    };
  }
}
