// 镜头层。
//
// 加镜头动画：场景切换时平滑推进，行军时跟随队伍，渡河时特写渡口。
// 这让地图更真实：镜头不是死的，而是跟着历史走。
//
// 用缓动函数，不需要外部资源。

let targetYaw = 0;
let targetPitch = 0.62;
let targetDistance = 120;
let currentYaw = 0;
let currentPitch = 0.62;
let currentDistance = 120;

export function setCameraTarget(yaw, pitch, distance) {
  targetYaw = yaw;
  targetPitch = pitch;
  targetDistance = distance;
}

export function updateCameraAnimation(dt) {
  // 缓动：每帧向目标靠近一点
  const ease = 0.05;

  currentYaw += (targetYaw - currentYaw) * ease;
  currentPitch += (targetPitch - currentPitch) * ease;
  currentDistance += (targetDistance - currentDistance) * ease;
}

export function getCamera() {
  return {
    yaw: currentYaw,
    pitch: currentPitch,
    distance: currentDistance,
  };
}

// 场景切换时：平滑推进到新位置
export function focusOnScene(scene) {
  if (scene.place) {
    // 根据地名设置镜头目标
    const targets = {
      '遵义': { yaw: 0.3, pitch: 0.62, distance: 100 },
      '土城': { yaw: 0.5, pitch: 0.65, distance: 80 },
      '扎西': { yaw: 0.7, pitch: 0.68, distance: 90 },
      '太平渡': { yaw: 0.4, pitch: 0.60, distance: 70 },
      '茅台': { yaw: 0.6, pitch: 0.63, distance: 75 },
      '贵阳': { yaw: 0.2, pitch: 0.58, distance: 110 },
    };

    const target = targets[scene.place];
    if (target) {
      setCameraTarget(target.yaw, target.pitch, target.distance);
    }
  }
}

// 行军时：跟随队伍
export function followJourney(pos) {
  if (pos) {
    // 根据队伍位置调整镜头
    const lon = pos.lon;
    const lat = pos.lat;

    // 简单的映射：经度影响 yaw，纬度影响 pitch
    const yaw = (lon - 105.5) * 0.5;
    const pitch = 0.62 + (lat - 28.3) * 0.1;

    setCameraTarget(yaw, pitch, 90);
  }
}
