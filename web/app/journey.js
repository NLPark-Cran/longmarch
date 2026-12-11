// 行进层。
//
// 剧本层管「读什么、选什么」，这一层管「队伍真的从 A 走到 B」。
// 选完方向之后，地图上有一个光点沿真实路线走一遍，镜头跟着推，
// 同时底部出行军日志。走完了才进下一幕。
//
// 这是「可玩」和「看幻灯片」的区别：玩家能看到自己的队伍在地图上动。

import { MARCH } from './history.js?v=56';

// 当前正在走的段落
let active = null;
let progress = 0;
let duration = 0;
let elapsed = 0;
let onFinish = () => {};

// 起点和终点（经纬度）
let from = null;
let to = null;

export function startJourney(stepIndex, callback) {
  const step = MARCH[stepIndex];
  if (!step || step.path.length < 2) {
    callback();
    return;
  }

  from = step.path[0];
  to = step.path[step.path.length - 1];
  active = stepIndex;
  progress = 0;
  elapsed = 0;

  // 按路径长度给时长：每公里 0.06 秒，最短 1.6 秒，最长 5 秒。
  const lengthKm = pathLength(step.path);
  duration = Math.max(1.6, Math.min(5.0, lengthKm * 0.06));

  onFinish = callback;
}

function pathLength(path) {
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const [lon1, lat1] = path[i - 1];
    const [lon2, lat2] = path[i];
    const dx = (lon2 - lon1) * 111.320 * Math.cos((lat1 + lat2) * 0.5 * Math.PI / 180);
    const dy = (lat2 - lat1) * 111.132;
    total += Math.hypot(dx, dy);
  }
  return total;
}

export function updateJourney(dt) {
  if (active === null) return;

  elapsed += dt;
  progress = Math.min(1, elapsed / duration);

  if (progress >= 1) {
    const done = active;
    active = null;
    onFinish(done);
  }
}

// 当前队伍在地图上的位置（经纬度），没有行进时返回 null。
export function currentPosition() {
  if (active === null) return null;

  const step = MARCH[active];
  const points = step.path;
  const total = pathLength(points);
  const target = total * progress;

  let walked = 0;
  for (let i = 1; i < points.length; i++) {
    const [lon1, lat1] = points[i - 1];
    const [lon2, lat2] = points[i];
    const dx = (lon2 - lon1) * 111.320 * Math.cos((lat1 + lat2) * 0.5 * Math.PI / 180);
    const dy = (lat2 - lat1) * 111.132;
    const seg = Math.hypot(dx, dy);

    if (walked + seg >= target) {
      const t = (target - walked) / seg;
      return {
        lon: lon1 + (lon2 - lon1) * t,
        lat: lat1 + (lat2 - lat1) * t,
        progress,
      };
    }
    walked += seg;
  }

  return { lon: to[0], lat: to[1], progress: 1 };
}

export function isMoving() {
  return active !== null;
}
