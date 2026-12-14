// 地形渲染的主入口。WebGL2 只画地形和水，所有文字标注走一层 2D 画布叠在上面，
// 这样中文字形不用自己处理，标注还能带阴影和描边。

// 查询串是构建版本号。开发时每次改文件就把它加一，
// 否则 Ego 的 space 会拿磁盘缓存里的旧模块，页面看起来像没改过。
import { TERRAIN_VS, TERRAIN_FS } from './shaders.js?v=64';
import { perspective, lookAt, multiply, invert, transformPoint } from './mat.js?v=64';
import {
  CHISHUI, WUJIANG, MARCH, PLACES, ENEMY, CROSSINGS,
  DAY_MIN, DAY_MAX,
} from './history.js?v=64';
import { initPlay, setMarchLookup } from './play.js?v=3';
import { SCRIPT } from './script.js?v=1';
import { initExplore } from './explore.js?v=1';
import { initResources } from './resources.js?v=1';
import { initPressure } from './pressure.js?v=1';
import { initFreeMode } from './free.js?v=1';
import { initEnding } from './ending.js?v=1';
import { restart } from './play.js?v=3';
import { startJourney, updateJourney, currentPosition, isMoving } from './journey.js?v=1';

const canvas = document.getElementById('gl');
const overlay = document.getElementById('overlay');
const ctx = overlay.getContext('2d');

const gl = canvas.getContext('webgl2', {
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});

if (!gl) {
  document.getElementById('fail').style.display = 'flex';
  document.getElementById('fail').textContent = '这台设备不支持 WebGL2，无法显示立体沙盘。';
  throw new Error('no webgl2');
}

// ------------------------------------------------------------ 数据

const frame = await fetch('./data/relief.json?v=54').then((r) => r.json());

const GW = frame.width;
const GH = frame.height;

async function loadBitmap(url) {
  return createImageBitmap(await fetch(url).then((r) => r.blob()));
}

// 两张图：高度（R 高字节、G 低字节）和法线（R 是 x、G 是 z）。
// 16 位高度拆成两个 8 位通道存，2500 米落差每级 4 厘米，不会出现台阶。
const heightImage = await loadBitmap('./data/relief-hi-height.png?v=64');
const normalImage = await loadBitmap('./data/relief-hi-normal.png?v=65');
const aoImage = await loadBitmap('./data/relief-ao.png?v=64');

// 高度场取回 CPU 侧，标注和相机都要按海拔算位置。
const heights = (() => {
  const offscreen = new OffscreenCanvas(GW, GH);
  const paint = offscreen.getContext('2d');
  paint.drawImage(heightImage, 0, 0);
  const pixels = paint.getImageData(0, 0, GW, GH).data;
  const out = new Int16Array(GW * GH);
  const span = frame.maxElev - frame.minElev;
  for (let i = 0; i < out.length; i++) {
    const raw = pixels[i * 4] * 256 + pixels[i * 4 + 1];
    out[i] = Math.round(frame.minElev + raw / 65535 * span);
  }
  return out;
})();

// ------------------------------------------------------------ GL 工具

function compile(kind, source) {
  const shader = gl.createShader(kind);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) + '\n' + source);
  }
  return shader;
}

function program(vsSource, fsSource) {
  const handle = gl.createProgram();
  gl.attachShader(handle, compile(gl.VERTEX_SHADER, vsSource));
  gl.attachShader(handle, compile(gl.FRAGMENT_SHADER, fsSource));
  gl.linkProgram(handle);
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(handle));
  }
  return handle;
}

function uniforms(handle) {
  const map = {};
  const count = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(handle, i);
    map[info.name] = gl.getUniformLocation(handle, info.name);
  }
  return map;
}

// ImageBitmap 直接上传成纹理。这台机器的 D3D11 后端拒绝 R16F，
// RGBA8 是任何 WebGL2 都能吃下的格式。
function bitmapTexture(image) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

// ------------------------------------------------------------ 网格

// 每格一个四边形，拆成两个三角形。UV 就是网格坐标。
function buildGrid(width, height) {
  const indices = new Uint32Array((width - 1) * (height - 1) * 6);
  let cursor = 0;
  for (let y = 0; y < height - 1; y++) {
    for (let x = 0; x < width - 1; x++) {
      const a = y * width + x;
      const b = a + 1;
      const c = a + width;
      const d = c + 1;
      indices[cursor++] = a; indices[cursor++] = c; indices[cursor++] = b;
      indices[cursor++] = b; indices[cursor++] = c; indices[cursor++] = d;
    }
  }
  return indices;
}

// 顶点只存 UV，高程在顶点着色器里采样，省掉一半带宽。
const GRID_STEP = 2;   // 顶点抽稀；位移图让细节由片元担，网格可以稀一点
const meshW = Math.floor((GW - 1) / GRID_STEP) + 1;
const meshH = Math.floor((GH - 1) / GRID_STEP) + 1;

const gridVertices = new Float32Array(meshW * meshH * 2);
{
  let cursor = 0;
  for (let y = 0; y < meshH; y++) {
    for (let x = 0; x < meshW; x++) {
      gridVertices[cursor++] = Math.min(GW - 1, x * GRID_STEP) / (GW - 1);
      gridVertices[cursor++] = Math.min(GH - 1, y * GRID_STEP) / (GH - 1);
    }
  }
}

const gridIndices = buildGrid(meshW, meshH);

const vao = gl.createVertexArray();
gl.bindVertexArray(vao);
{
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, gridVertices, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, gridIndices, gl.STATIC_DRAW);
}
gl.bindVertexArray(null);

const heightTex = bitmapTexture(heightImage);
const normalTex = bitmapTexture(normalImage);
const aoTex = bitmapTexture(aoImage);

// ------------------------------------------------------------ 程序

const terrainProgram = program(TERRAIN_VS, TERRAIN_FS);
const terrainUniform = uniforms(terrainProgram);

// ------------------------------------------------------------ 相机

const camera = {
  yaw: -0.42,
  pitch: 0.60,
  distance: 300,
  target: [0, 8, 4],
  // 由时间轴驱动
  targetGoal: [0, 8, 4],
  distanceGoal: 300,
  yawGoal: -0.42,
  pitchGoal: 0.60,
};

// 垂直夸张跟烘焙时用的是同一个数，法线和几何才对得上。
const EXAGGERATE = frame.exaggerate;

// 地形整体放大系数。着色器和 CPU 侧必须用同一个数，
// 否则标注会和地形对不上。
const WORLD_SCALE = 1.45;

function elevationAt(lon, lat) {
  const gx = (lon - frame.lon0) / (frame.lon1 - frame.lon0) * (GW - 1);
  const gz = (frame.lat1 - lat) / (frame.lat1 - frame.lat0) * (GH - 1);
  const x0 = Math.max(0, Math.min(GW - 1, Math.floor(gx)));
  const z0 = Math.max(0, Math.min(GH - 1, Math.floor(gz)));
  const x1 = Math.min(GW - 1, x0 + 1);
  const z1 = Math.min(GH - 1, z0 + 1);
  const fx = Math.max(0, Math.min(1, gx - x0));
  const fz = Math.max(0, Math.min(1, gz - z0));
  const a = heights[z0 * GW + x0], b = heights[z0 * GW + x1];
  const c = heights[z1 * GW + x0], d = heights[z1 * GW + x1];
  return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz;
}

function worldFromLonLat(lon, lat, lift = 0) {
  const gx = (lon - frame.lon0) / (frame.lon1 - frame.lon0);
  const gz = (frame.lat1 - lat) / (frame.lat1 - frame.lat0);
  // 地形在着色器里乘了 WORLD_SCALE，这里必须用同一个数，否则标注会错位。
  const x = (gx - 0.5) * frame.spanXKm * WORLD_SCALE;
  const z = (gz - 0.5) * frame.spanZKm * WORLD_SCALE;
  const y = (elevationAt(lon, lat) - frame.minElev) * EXAGGERATE * WORLD_SCALE + lift;
  return [x, y, z];
}

// ------------------------------------------------------------ 时间轴

const state = {
  day: DAY_MIN,
  dayGoal: DAY_MIN,
  playing: false,
  speed: 1.0,
};

// 阶段直接从 MARCH 读。数据改了这里自动跟着变，不会两处不同步。
const PHASES = MARCH.map((step) => ({ from: step.day, name: step.phase }));

// ------------------------------------------------------------ 绘制

const viewMatrix = new Float32Array(16);
const projMatrix = new Float32Array(16);
const viewProj = new Float32Array(16);
const invViewProj = new Float32Array(16);
const eye = [0, 0, 0];

// 光从西北来，仰角 38 度
const LIGHT = (() => {
  const [x, y, z] = [-0.60, 0.62, -0.50];
  const len = Math.hypot(x, y, z);
  return [x / len, y / len, z / len];
})();

function resize() {
  const ratio = Math.min(devicePixelRatio, 2);
  const width = Math.floor(innerWidth * ratio);
  const height = Math.floor(innerHeight * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    overlay.width = width;
    overlay.height = height;
  }
}

// 用户手动调过的视角。阶段切换时归零，镜头回到设计好的构图。
const userView = { yaw: 0, pitch: 0, zoom: 1 };

function updateCamera(dt) {
  const k = 1 - Math.pow(0.0015, dt);
  for (let i = 0; i < 3; i++) {
    camera.target[i] += (camera.targetGoal[i] - camera.target[i]) * k;
  }
  camera.distance += (camera.distanceGoal * userView.zoom - camera.distance) * k;
  camera.yaw += (camera.yawGoal + userView.yaw - camera.yaw) * k;
  camera.pitch += (camera.pitchGoal + userView.pitch - camera.pitch) * k;
}

let lastPhaseIndex = -1;

// 一屏要装下多少公里。地形宽 464 公里，纵向 333 公里，
// 取两者里更大的那个，乘 1.30 留出边距，才不会被裁掉。
function baseDistance() {
  const fov = 0.62;
  const aspect = Math.max(1.0, canvas.width / Math.max(1, canvas.height));
  const needX = frame.spanXKm * WORLD_SCALE * 0.62;
  const needZ = frame.spanZKm * WORLD_SCALE * 0.70;

  // 水平方向：可见宽 = 2 * d * tan(fov/2) * aspect
  const dx = needX / (2 * Math.tan(fov / 2) * aspect);
  // 垂直方向受俯角影响，粗略按 0.72 折算
  const dz = needZ / (2 * Math.tan(fov / 2) * 0.72);

  return Math.max(dx, dz);
}

function cameraForDay(day) {
  // 找到当前处于哪一段行军
  let active = MARCH[0];
  let activeIndex = 0;
  for (let i = 0; i < MARCH.length; i++) {
    if (day >= MARCH[i].day) {
      active = MARCH[i];
      activeIndex = i;
    }
  }

  // 换阶段了：把用户调过的视角收回来，重新给出这一段的构图。
  if (activeIndex !== lastPhaseIndex) {
    if (lastPhaseIndex !== -1) {
      userView.yaw = 0;
      userView.pitch = 0;
      userView.zoom = 1;
    }
    lastPhaseIndex = activeIndex;
  }
  const focus = active.focus;
  const targetWorld = worldFromLonLat(focus[0], focus[1], 0);

  // 取景：把地形推到画面右侧，左边 400 像素留给文字；
  // 但只能在地形还有余量的方向推，否则会把焦点推进淡出区，
  // 画面上只剩一片雾。遵义这类贴边的位置必须往反方向让。
  const halfX = frame.spanXKm * 0.5 * WORLD_SCALE;
  const halfZ = frame.spanZKm * 0.5 * WORLD_SCALE;

  // 焦点离四边还剩多少公里。
  const roomEast = halfX - targetWorld[0];
  const roomWest = targetWorld[0] + halfX;
  const roomSouth = halfZ - targetWorld[2];
  const roomNorth = targetWorld[2] + halfZ;

  // 横向：让地形略微右移，给左边 400 像素文字留位；东边余量不够就反着让。
  const wantX = camera.distance * 0.10;
  let pushX = Math.min(wantX, Math.max(0, roomEast - 130));
  if (roomEast < 150) {
    pushX = -Math.min(wantX, Math.max(0, roomWest - 130));
  }

  // 纵向：几乎不推，让地形居中。标题和时间轴靠暗角处理，不靠挪地形。
  const wantZ = camera.distance * 0.03;
  let pushZ = Math.min(wantZ, Math.max(0, roomSouth - 130));
  if (roomSouth < 150) {
    pushZ = -Math.min(wantZ, Math.max(0, roomNorth - 130));
  }

  // 把屏幕方向的推量换算回世界坐标。
  const sideX = -Math.cos(camera.yaw) * pushX;
  const sideZ = -Math.sin(camera.yaw) * pushX;
  const dropX = Math.sin(camera.yaw) * pushZ;
  const dropZ = -Math.cos(camera.yaw) * pushZ;

  camera.targetGoal = [
    targetWorld[0] + sideX + dropX,
    targetWorld[1] + 4,
    targetWorld[2] + sideZ + dropZ,
  ];
  // 距离按地形尺寸算：先估一屏能装多少公里，再乘上每段自己的缩放。
  // 写死数字的话，换了烘焙范围，画面就会一直在雾里打转。
  camera.distanceGoal = baseDistance() * active.zoom;

  // 俯角 0.62：222 公里纵深能摊开占满画面，再陡就成平面图，再平就压成一条。
  camera.pitchGoal = day > 56 ? 0.76 : 0.72;
  camera.yawGoal = day > 56 ? -0.28 : -0.36;
}

function render() {
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0.020, 0.028, 0.032, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.cullFace(gl.BACK);

  const aspect = canvas.width / Math.max(1, canvas.height);
  const eyeY = Math.sin(camera.pitch) * camera.distance;
  const horiz = Math.cos(camera.pitch) * camera.distance;
  eye[0] = camera.target[0] - Math.sin(camera.yaw) * horiz;
  eye[1] = camera.target[1] + eyeY;
  eye[2] = camera.target[2] + Math.cos(camera.yaw) * horiz;

  perspective(projMatrix, 0.62, aspect, 1.0, 3000.0);
  lookAt(viewMatrix, eye, camera.target, [0, 1, 0]);
  multiply(viewProj, projMatrix, viewMatrix);
  invert(invViewProj, viewProj);


  gl.useProgram(terrainProgram);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, heightTex);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, normalTex);
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, aoTex);

  gl.uniformMatrix4fv(terrainUniform.uViewProj, false, viewProj);
  gl.uniform1i(terrainUniform.uHeight, 0);
  gl.uniform1i(terrainUniform.uNormal, 1);
  gl.uniform1i(terrainUniform.uAO, 2);
  gl.uniform2f(terrainUniform.uGridSize, GW, GH);
  gl.uniform1f(terrainUniform.uSpacing, frame.spanXKm / (GW - 1));
  gl.uniform1f(terrainUniform.uSpacingZ, frame.spanZKm / (GH - 1));
  gl.uniform1f(terrainUniform.uExaggerate, EXAGGERATE);
  gl.uniform1f(terrainUniform.uMinElev, frame.minElev);
  gl.uniform1f(terrainUniform.uElevSpan, frame.maxElev - frame.minElev);
  gl.uniform1f(terrainUniform.uWorldScale, WORLD_SCALE);
  gl.uniform1f(terrainUniform.uMaxElev, frame.maxElev);
  // uLight 参与 dot(n, uLight)，只能是归一化方向。
  // 之前把日夜色调塞进这里，等于从正上方打光，山坡的明暗全被抹平。
  // 色调改走 uTint，只影响颜色，不影响坡向明暗。
  gl.uniform3fv(terrainUniform.uLight, LIGHT);
  const currentScene = SCRIPT.find(s => s.day === state.day);
  const light = currentScene ? getLightForScene(currentScene) : { color: [1, 1, 1], intensity: 1 };
  gl.uniform3fv(terrainUniform.uTint, light.color);
  gl.uniform1f(terrainUniform.uLightIntensity, light.intensity);
  gl.uniform3fv(terrainUniform.uCamera, eye);
  gl.uniform1f(terrainUniform.uHalfX, frame.spanXKm * 0.5);
  gl.uniform1f(terrainUniform.uHalfZ, frame.spanZKm * 0.5);
  gl.uniform1f(terrainUniform.uTime, performance.now() * 0.001);

  gl.bindVertexArray(vao);
  gl.drawElements(gl.TRIANGLES, gridIndices.length, gl.UNSIGNED_INT, 0);
  gl.bindVertexArray(null);
}

// ------------------------------------------------------------ 2D 标注层

function project(lon, lat, lift = 0) {
  const world = worldFromLonLat(lon, lat, lift);
  const out = [0, 0, 0, 0];
  transformPoint(out, viewProj, world[0], world[1], world[2]);
  if (out[3] <= 0) return null;
  return {
    x: (out[0] * 0.5 + 0.5) * overlay.width,
    y: (0.5 - out[1] * 0.5) * overlay.height,
    depth: out[3],
  };
}

function polyline(points, lift) {
  const out = [];
  for (const [lon, lat] of points) {
    const p = project(lon, lat, lift);
    if (p) out.push(p);
  }
  return out;
}

function drawRiver(points, color, width) {
  const path = polyline(points, 2);
  if (path.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function partialPath(path, progress) {
  if (path.length < 2 || progress <= 0) return [];
  if (progress >= 1) return path;

  // 按累计弧长切，让箭头匀速长出来
  const lengths = [0];
  for (let i = 1; i < path.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(
      path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
  }
  const total = lengths[lengths.length - 1];
  const cut = total * progress;

  const out = [path[0]];
  for (let i = 1; i < path.length; i++) {
    if (lengths[i] <= cut) {
      out.push(path[i]);
      continue;
    }
    const span = lengths[i] - lengths[i - 1];
    const into = (cut - lengths[i - 1]) / Math.max(0.0001, span);
    out.push({
      x: path[i - 1].x + (path[i].x - path[i - 1].x) * into,
      y: path[i - 1].y + (path[i].y - path[i - 1].y) * into,
    });
    break;
  }
  return out;
}

function drawMarch() {
  const scale = overlay.width / 1800;

  for (const step of MARCH) {
    // 这一段从 step.day 当天才开始走，10 天走完，走完就留在原地。
    const span = 10;
    const progress = Math.max(0, Math.min(1, (state.day - step.day) / span));
    if (progress <= 0) continue;

    const screen = polyline(step.path, 14);
    const raw = partialPath(screen, progress);
    if (raw.length < 2) continue;

    // 车道偏移：往返走同一条走廊的两段各自让开一点。
    const laneOffset = (step.lane || 0) * 9 * scale;
    const path = raw.map((point, index) => {
      if (laneOffset === 0) return point;
      const a = raw[Math.max(0, index - 1)];
      const b = raw[Math.min(raw.length - 1, index + 1)];
      let tx = b.x - a.x, ty = b.y - a.y;
      const len = Math.hypot(tx, ty) || 1;
      tx /= len; ty /= len;
      return { x: point.x - ty * laneOffset, y: point.y + tx * laneOffset };
    });

    const first = path[0];
    const tip = path[path.length - 1];

    const dist = [0];
    for (let i = 1; i < path.length; i++) {
      dist.push(dist[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
    }
    const total = dist[dist.length - 1] || 1;

    // 箭头头部有上限：太短撑不起形状，太长会盖住整条路。
    const headLen = Math.min(total * 0.20, 26 * scale);
    const bodyEnd = total - headLen;

    // 截到箭头根部为止，后面单独画箭头。
    const body = [];
    for (let i = 0; i < path.length; i++) {
      if (dist[i] > bodyEnd) break;
      body.push({ x: path[i].x, y: path[i].y, d: dist[i] });
    }
    if (body.length < 2) continue;

    const halfAt = (d) => (3.0 + 6.4 * (d / total)) * scale;

    // 外发光：同一条路径、更宽、半透明，让带子从山面里浮出来。
    // 不加这层的话，橙色直接贴在灰绿上，像用马克笔涂的。
    const glow = ctx.createLinearGradient(first.x, first.y, tip.x, tip.y);
    glow.addColorStop(0, 'rgba(200,58,34,0.00)');
    glow.addColorStop(0.45, 'rgba(214,74,42,0.16)');
    glow.addColorStop(1, 'rgba(255,128,74,0.30)');

    ctx.save();
    ctx.filter = 'blur(7px)';
    ctx.strokeStyle = glow;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 26 * scale;
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
    ctx.stroke();
    ctx.restore();

    const grad = ctx.createLinearGradient(first.x, first.y, tip.x, tip.y);
    grad.addColorStop(0, 'rgba(152,38,22,0.42)');
    grad.addColorStop(0.45, 'rgba(202,66,38,0.90)');
    grad.addColorStop(1, 'rgba(246,118,68,1.00)');
    ctx.fillStyle = grad;

    // 逐段四边形。每一段用自己的法线，急转弯也不会翻面。
    for (let i = 0; i < body.length - 1; i++) {
      const a = body[i];
      const b = body[i + 1];
      let tx = b.x - a.x, ty = b.y - a.y;
      const len = Math.hypot(tx, ty);
      if (len < 0.01) continue;
      tx /= len; ty /= len;
      const nx = -ty, ny = tx;
      const ha = halfAt(a.d);
      const hb = halfAt(b.d);

      ctx.beginPath();
      ctx.moveTo(a.x + nx * ha, a.y + ny * ha);
      ctx.lineTo(b.x + nx * hb, b.y + ny * hb);
      ctx.lineTo(b.x - nx * hb, b.y - ny * hb);
      ctx.lineTo(a.x - nx * ha, a.y - ny * ha);
      ctx.closePath();
      ctx.fill();

      // 节点补圆，把相邻两段之间的缝填上。
      ctx.beginPath();
      ctx.arc(b.x, b.y, hb, 0, Math.PI * 2);
      ctx.fill();
    }

    // 起点也补一个圆。
    ctx.beginPath();
    ctx.arc(body[0].x, body[0].y, halfAt(0), 0, Math.PI * 2);
    ctx.fill();

    // 箭头：沿最后一段的方向画一个等腰三角形。
    const tail = body[body.length - 1];
    let tx = tip.x - tail.x, ty = tip.y - tail.y;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len; ty /= len;
    const nx = -ty, ny = tx;
    const wing = halfAt(total) * 1.85;

    ctx.beginPath();
    ctx.moveTo(tail.x + nx * wing, tail.y + ny * wing);
    ctx.lineTo(tip.x, tip.y);
    ctx.lineTo(tail.x - nx * wing, tail.y - ny * wing);
    ctx.closePath();
    ctx.fill();

    // 火线的芯：沿中线一条更亮的细线，带子因此有了纵深感。
    // 正在走的那一段更亮，走完的留一条淡痕，历史顺序一眼能分。
    const hot = progress < 1;
    ctx.beginPath();
    ctx.moveTo(body[0].x, body[0].y);
    for (let i = 1; i < body.length; i++) ctx.lineTo(body[i].x, body[i].y);
    ctx.lineTo(tip.x, tip.y);
    ctx.strokeStyle = hot ? 'rgba(255,226,196,0.82)' : 'rgba(255,196,158,0.34)';
    ctx.lineWidth = (hot ? 1.9 : 1.2) * scale;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

function drawCrossings() {
  const size = overlay.width / 46;
  const stampBox = [];

  CROSSINGS.forEach((crossing, index) => {
    if (state.day < crossing.day - 1) return;
    const p = project(crossing.lon, crossing.lat, 20);
    if (!p) return;

    // 四个渡口在图上挨得很近。印章先放在渡口正上方，撞上了先往右挪，
    // 右边到头了才往上抬，这样一排读下来是「一二三四」的顺序。
    let cx = p.x - size / 2;
    let cy = p.y - size - size * 0.3;

    for (let guard = 0; guard < 12; guard++) {
      const hit = stampBox.some((q) =>
        Math.abs(q.cx - cx) < size * 1.30 && Math.abs(q.cy - cy) < size * 1.30);
      if (!hit) break;
      if (cx + size * 1.2 < overlay.width - 30) {
        cx += size * 1.2;
      } else {
        cy -= size * 1.2;
      }
    }
    stampBox.push({ cx, cy });

    // 引线：从渡口实际位置连到印章。
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(cx + size / 2, cy + size);
    ctx.strokeStyle = 'rgba(193,74,44,0.55)';
    ctx.lineWidth = 1.4 * (overlay.width / 1800);
    ctx.stroke();

    // 当前渡口的脉冲动画：光晕扩散。
    const isCurrent = state.day >= crossing.day && state.day < crossing.day + 5;
    if (isCurrent) {
      const pulse = (Math.sin(performance.now() * 0.003) + 1) * 0.5;
      const glowSize = size * (1.2 + pulse * 0.4);
      const glow = ctx.createRadialGradient(
        cx + size / 2, cy + size / 2, 0,
        cx + size / 2, cy + size / 2, glowSize
      );
      glow.addColorStop(0, 'rgba(255,120,70,0.3)');
      glow.addColorStop(0.5, 'rgba(255,90,50,0.1)');
      glow.addColorStop(1, 'rgba(255,80,40,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - glowSize / 2, cy - glowSize / 2, glowSize * 2, glowSize * 2);
    }

    ctx.fillStyle = 'rgba(158,42,26,0.94)';
    ctx.fillRect(cx, cy, size, size);
    ctx.strokeStyle = 'rgba(244,222,206,0.45)';
    ctx.lineWidth = size * 0.035;
    ctx.strokeRect(cx + size * 0.10, cy + size * 0.10, size * 0.80, size * 0.80);

    ctx.font = `900 ${Math.round(size * 0.56)}px "Noto Serif SC", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8efe2';
    ctx.fillText(crossing.mark, cx + size / 2, cy + size * 0.52);
  });
}

// 界面上压着文字的区块，标注要避开。每帧量一次真实位置。
function hudBlockers() {
  const ratio = overlay.width / Math.max(1, innerWidth);
  const out = [];
  for (const selector of ['#masthead .name', '#masthead .lede', '#masthead .meta', '#hud-phase', '#hud-title', '#hud-note', '#hud-date', '#hud-progress']) {
    const node = document.querySelector(selector);
    if (!node) continue;
    const rect = node.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    out.push({
      x0: (rect.left - 14) * ratio,
      x1: (rect.right + 14) * ratio,
      y0: (rect.top - 8) * ratio,
      y1: (rect.bottom + 8) * ratio,
    });
  }
  return out;
}

// 标注避让。四个方向依次试，撞上已放的框就换；四个都撞就不标，
// 宁可不标也不糊成一团。离锚点远的补一条引线。
// 每帧重置。地名先放，敌军后放时读这张表来避开。
let placed = [];

function drawPlaces() {
  const scale = overlay.width / 1800;
  const W = overlay.width;
  const H = overlay.height;
  placed = [];

  // 文字区不参与标注。直接量 DOM 的真实位置，样式改了这里自动跟着变。
  const blocked = hudBlockers();
  const safeLeft = 470 * scale;
  const safeTop = 190 * scale;
  const safeBottom = H - 130 * scale;

  const visible = [];
  for (const place of PLACES) {
    if (state.day < place.from) continue;
    const p = project(place.lon, place.lat, 8);
    if (!p) continue;
    if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) continue;
    visible.push({ place, p });
  }
  visible.sort((a, b) => b.place.rank - a.place.rank);

  for (const { place, p } of visible) {
    const size = (place.rank === 3 ? 30 : place.rank === 2 ? 23 : 18.5) * scale;
    const font = `${place.rank === 3 ? 900 : place.rank === 2 ? 700 : 500} ${Math.round(size)}px "Noto Sans SC", "PingFang SC", sans-serif`;
    ctx.font = font;
    const w = ctx.measureText(place.name).width;
    const h = size * 1.1;

    const gap = 13 * scale;
    const lift = size * 0.72;
    const candidates = [
      { x: p.x + gap, y: p.y - lift, align: 'left' },
      { x: p.x - gap - w, y: p.y - lift, align: 'left' },
      { x: p.x + gap, y: p.y + lift, align: 'left' },
      { x: p.x - gap - w, y: p.y + lift, align: 'left' },
    ];

    let slot = null;
    for (const c of candidates) {
      const box = { x0: c.x - 4, x1: c.x + w + 4, y0: c.y - h / 2, y1: c.y + h / 2 };
      if (box.x0 < safeLeft || box.x1 > W - 20 * scale) continue;
      if (box.y0 < safeTop || box.y1 > safeBottom) continue;
      if (blocked.some((q) => box.x0 < q.x1 && box.x1 > q.x0 && box.y0 < q.y1 && box.y1 > q.y0)) continue;
      const hit = placed.some((q) => box.x0 < q.x1 && box.x1 > q.x0 && box.y0 < q.y1 && box.y1 > q.y0);
      if (hit) continue;
      slot = { ...c, box };
      break;
    }

    // 锚点本身总是画，哪怕字没地方放。
    ctx.beginPath();
    ctx.arc(p.x, p.y, (place.rank === 3 ? 4.6 : 3.2) * scale, 0, Math.PI * 2);
    ctx.fillStyle = place.rank === 3 ? 'rgba(246,238,222,0.94)' : 'rgba(206,198,180,0.72)';
    ctx.fill();

    if (!slot) continue;
    placed.push(slot.box);

    // 引线：字离锚点远的时候才画。
    const cx = slot.x + w / 2;
    const dist = Math.hypot(cx - p.x, slot.y - p.y);
    if (dist > size * 1.6) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(cx, slot.y);
      ctx.strokeStyle = 'rgba(214,206,190,0.30)';
      ctx.lineWidth = 1.2 * scale;
      ctx.stroke();
    }

    ctx.font = font;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 5.5 * scale;
    ctx.strokeStyle = 'rgba(5,9,10,0.94)';
    ctx.strokeText(place.name, slot.x, slot.y);
    ctx.fillStyle = place.rank === 3 ? '#fbf5e8' : 'rgba(214,206,190,0.86)';
    ctx.fillText(place.name, slot.x, slot.y);
  }
}

function drawEnemy() {
  const scale = overlay.width / 1800;
  const W = overlay.width;
  const H = overlay.height;
  const blocked = hudBlockers();
  const safeLeft = 470 * scale;
  const safeTop = 190 * scale;
  const safeBottom = H - 130 * scale;

  ctx.font = `500 ${Math.round(17 * scale)}px "Noto Sans SC", "PingFang SC", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  for (const unit of ENEMY) {
    if (state.day < unit.from || state.day > unit.to) continue;
    const p = project(unit.lon, unit.lat, 6);
    if (!p) continue;

    const w = ctx.measureText(unit.name).width;
    const h = 24 * scale;
    const pad = 8 * scale;

    // 敌军符号先落：一个空心菱形，和地名的圆点区分开。
    const r = 6 * scale;

    // 光晕：让敌军更醒目，和红军区分开。
    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3);
    glow.addColorStop(0, 'rgba(150,182,200,0.2)');
    glow.addColorStop(0.5, 'rgba(150,182,200,0.05)');
    glow.addColorStop(1, 'rgba(150,182,200,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(p.x - r * 3, p.y - r * 3, r * 6, r * 6);

    ctx.beginPath();
    ctx.moveTo(p.x, p.y - r);
    ctx.lineTo(p.x + r, p.y);
    ctx.lineTo(p.x, p.y + r);
    ctx.lineTo(p.x - r, p.y);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(150,182,200,0.80)';
    ctx.lineWidth = 1.6 * scale;
    ctx.stroke();

    const candidates = [
      { x: p.x + 14 * scale, y: p.y - 14 * scale },
      { x: p.x + 14 * scale, y: p.y + 14 * scale },
      { x: p.x - 14 * scale - w - pad * 2, y: p.y - 14 * scale },
      { x: p.x - 14 * scale - w - pad * 2, y: p.y + 14 * scale },
    ];

    let slot = null;
    for (const c of candidates) {
      const box = { x0: c.x - 4, x1: c.x + w + pad * 2 + 4, y0: c.y - h / 2, y1: c.y + h / 2 };
      if (box.x0 < safeLeft || box.x1 > W - 20 * scale) continue;
      if (box.y0 < safeTop || box.y1 > safeBottom) continue;
      if (blocked.some((q) => box.x0 < q.x1 && box.x1 > q.x0 && box.y0 < q.y1 && box.y1 > q.y0)) continue;
      const hit = placed.some((q) => box.x0 < q.x1 && box.x1 > q.x0 && box.y0 < q.y1 && box.y1 > q.y0);
      if (hit) continue;
      slot = { x: c.x, y: c.y, box };
      break;
    }
    if (!slot) continue;
    placed.push(slot.box);

    ctx.fillStyle = 'rgba(6,10,12,0.70)';
    ctx.fillRect(slot.x, slot.y - h / 2, w + pad * 2, h);
    ctx.strokeStyle = 'rgba(120,152,170,0.30)';
    ctx.lineWidth = 1;
    ctx.strokeRect(slot.x, slot.y - h / 2, w + pad * 2, h);

    ctx.fillStyle = 'rgba(158,190,206,0.92)';
    ctx.fillText(unit.name, slot.x + pad, slot.y);
  }
}

function phaseName(day) {
  let name = PHASES[0].name;
  for (const phase of PHASES) {
    if (day >= phase.from) name = phase.name;
  }
  return name;
}

function activeStep(day) {
  let active = MARCH[0];
  for (const step of MARCH) if (day >= step.day) active = step;
  return active;
}

function dayToDate(day) {
  const base = Date.UTC(1935, 0, 1);
  const stamp = new Date(base + (day - 1) * 86400000);
  return `${stamp.getUTCFullYear()} 年 ${stamp.getUTCMonth() + 1} 月 ${stamp.getUTCDate()} 日`;
}

// 四周压一圈暗，盖住地面网格的方形边界。
// shader 里的淡出只能让地形变暗，几何轮廓还是直的；
// 这层暗把边界永远压在视线之外。
function drawVignette() {
  const W = overlay.width;
  const H = overlay.height;

  const top = ctx.createLinearGradient(0, 0, 0, H * 0.30);
  top.addColorStop(0, 'rgba(3,5,8,0.98)');
  top.addColorStop(0.55, 'rgba(3,5,8,0.55)');
  top.addColorStop(1, 'rgba(3,5,8,0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, W, H * 0.30);

  const bottom = ctx.createLinearGradient(0, H, 0, H * 0.62);
  bottom.addColorStop(0, 'rgba(3,5,8,0.96)');
  bottom.addColorStop(0.5, 'rgba(3,5,8,0.42)');
  bottom.addColorStop(1, 'rgba(3,5,8,0)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, H * 0.62, W, H * 0.38);

  const left = ctx.createLinearGradient(0, 0, W * 0.22, 0);
  left.addColorStop(0, 'rgba(3,5,8,0.90)');
  left.addColorStop(1, 'rgba(3,5,8,0)');
  ctx.fillStyle = left;
  ctx.fillRect(0, 0, W * 0.22, H);

  const right = ctx.createLinearGradient(W, 0, W * 0.80, 0);
  right.addColorStop(0, 'rgba(3,5,8,0.92)');
  right.addColorStop(1, 'rgba(3,5,8,0)');
  ctx.fillStyle = right;
  ctx.fillRect(W * 0.80, 0, W * 0.20, H);
}

function drawOverlay() {
  ctx.clearRect(0, 0, overlay.width, overlay.height);
  const scale = overlay.width / 1800;

  drawVignette();

  // 河流：先画一层发光，再画主线，让水面有反光感。
  drawRiver(CHISHUI, 'rgba(92,144,164,0.15)', 8.0 * scale);
  drawRiver(CHISHUI, 'rgba(120,180,200,0.50)', 3.6 * scale);
  drawRiver(WUJIANG, 'rgba(92,144,164,0.10)', 6.0 * scale);
  drawRiver(WUJIANG, 'rgba(120,180,200,0.35)', 2.6 * scale);

  drawMarch();
  drawPlaces();
  drawEnemy();
  drawCrossings();
  drawParty();

  // 天气效果：根据日期设置
  const month = Math.floor((state.day - 1) / 30) + 1;
  if (month === 1 || month === 3) {
    setWeather('rain');
  } else if (month === 2) {
    setWeather('fog');
  } else {
    setWeather('clear');
  }
  drawWeather(ctx, overlay.width, overlay.height, 0.016);

  // 粒子效果：行军时发射尘土，渡河时发射水花
  if (isMoving()) {
    const pos = currentPosition();
    if (pos) {
      followJourney(pos);
    }
    const pos2 = currentPosition();
    if (pos2) {
      const p = project(pos2.lon, pos2.lat, 18);
      if (p) {
        // 检查是否渡河
        const isCrossing = pos2.lon > 105.7 && pos2.lon < 105.9 && pos2.lat > 28.2 && pos2.lat < 28.5;
        if (isCrossing) {
          emitSplash(p.x, p.y);
        } else {
          emitDust(p.x, p.y);
        }
      }
    }
  }

  updateParticles(0.016);
  updateCameraAnimation(0.016);
  drawParticles(ctx);
}

// 队伍标记：一个带光晕的红点，位置由行进层给出。
// 这是玩家在这张图上的「我」。
function drawParty() {
  const scale = overlay.width / 1800;
  const pos = currentPosition();

  // 没在走的话，用当前阶段的最后一个点。
  const step = activeStep(state.day);
  const lonLat = pos
    ? [pos.lon, pos.lat]
    : step.path[step.path.length - 1];

  const p = project(lonLat[0], lonLat[1], 18);
  if (!p) return;

  // 外圈光晕
  const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 26 * scale);
  glow.addColorStop(0, 'rgba(255,120,70,0.42)');
  glow.addColorStop(0.45, 'rgba(255,90,50,0.16)');
  glow.addColorStop(1, 'rgba(255,80,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 26 * scale, 0, Math.PI * 2);
  ctx.fill();

  // 实心点
  ctx.beginPath();
  ctx.arc(p.x, p.y, 5.5 * scale, 0, Math.PI * 2);
  ctx.fillStyle = '#ffb08a';
  ctx.fill();

  // 白芯
  ctx.beginPath();
  ctx.arc(p.x, p.y, 2.4 * scale, 0, Math.PI * 2);
  ctx.fillStyle = '#fff4e6';
  ctx.fill();

  // 「你的队伍」小标签，只在行进时显示
  if (isMoving()) {
    const pos = currentPosition();
    if (pos) {
      followJourney(pos);
    }
    ctx.font = `600 ${Math.round(13 * scale)}px "Noto Sans SC", "PingFang SC", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4 * scale;
    ctx.strokeStyle = 'rgba(5,9,10,0.9)';
    ctx.strokeText('你的队伍', p.x + 16 * scale, p.y - 16 * scale);
    ctx.fillStyle = 'rgba(255,214,186,0.92)';
    ctx.fillText('你的队伍', p.x + 16 * scale, p.y - 16 * scale);
  }
}

// ------------------------------------------------------------ HUD

const hud = {
  fill: document.getElementById('hud-fill'),
  marks: document.getElementById('hud-marks'),
};

// 时间轴刻度保留：它是这九十八天的地形图，让玩家知道现在走到哪了。
{
  const LABELLED = new Set(['一渡', '二渡', '三渡', '四渡']);
  for (const step of MARCH) {
    const tick = document.createElement('div');
    tick.className = 'tick';
    tick.style.left = ((step.day - DAY_MIN) / (DAY_MAX - DAY_MIN) * 100) + '%';
    if (LABELLED.has(step.phase)) {
      tick.dataset.label = step.phase;
      tick.classList.add('tick-major');
    }
    hud.marks.appendChild(tick);
  }
}

// 剧本决定现在显示哪一天，地形和行军带跟着走。
function showDay(day) {
  state.day = day;
  const ratio = (day - DAY_MIN) / (DAY_MAX - DAY_MIN);
  hud.fill.style.width = (ratio * 100) + '%';
}

// ------------------------------------------------------------ 交互

// 空格和左右键交给剧本层处理，这里不再接管。
// 方向键在剧本节点之间跳，不按天微调。
addEventListener('keydown', (event) => {
  if (event.code === 'ArrowRight') {
    showDay(Math.min(DAY_MAX, state.day + 3));
  } else if (event.code === 'ArrowLeft') {
    showDay(Math.max(DAY_MIN, state.day - 3));
  }
});

// 拖动进度条
let scrubbing = false;
function scrubTo(event) {
  const rect = hud.marks.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
  showDay(DAY_MIN + ratio * (DAY_MAX - DAY_MIN));
}
hud.marks.addEventListener('pointerdown', (event) => { scrubbing = true; scrubTo(event); });
addEventListener('pointermove', (event) => { if (scrubbing) scrubTo(event); });
addEventListener('pointerup', () => { scrubbing = false; });

// 拖动画布转视角，滚轮拉远近。
let dragging = false;
let dragX = 0;
let dragY = 0;

canvas.addEventListener('pointerdown', (event) => {
  dragging = true;
  dragX = event.clientX;
  dragY = event.clientY;
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const dx = event.clientX - dragX;
  const dy = event.clientY - dragY;
  dragX = event.clientX;
  dragY = event.clientY;

  userView.yaw -= dx * 0.0042;
  userView.pitch = Math.max(-0.30, Math.min(0.34, userView.pitch + dy * 0.0032));
});

canvas.addEventListener('pointerup', (event) => {
  dragging = false;
  canvas.releasePointerCapture(event.pointerId);
});

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  const factor = Math.exp(event.deltaY * 0.0011);
  userView.zoom = Math.max(0.42, Math.min(1.9, userView.zoom * factor));
}, { passive: false });

addEventListener('resize', resize);

// ------------------------------------------------------------ 主循环

resize();

// 从剧本第一幕开始，而不是自动播放。
initPlay(
  (day) => showDay(day),
  (stepIndex, callback) => startJourney(stepIndex, callback),
);
setMarchLookup(MARCH);
initExplore();
initResources();
initPressure();
import { initAudio } from './audio.js?v=1';
import { setWeather, drawWeather } from './weather.js?v=1';
import { getLightForScene } from './daynight.js?v=2';
import { emitDust, emitSplash, emitSmoke, updateParticles, drawParticles } from './particles.js?v=1';
import { setCameraTarget, updateCameraAnimation, getCamera, focusOnScene, followJourney } from './camera.js?v=1';
import { setLayer, getLayer, createLayerButtons, LAYER_CSS } from './layers.js?v=1';
initAudio();

// 图层切换按钮
const layerButtons = document.createElement('div');
layerButtons.innerHTML = createLayerButtons();
document.body.appendChild(layerButtons);

// 图层按钮的样式
const layerStyle = document.createElement('style');
layerStyle.textContent = LAYER_CSS;
document.head.appendChild(layerStyle);

// 图层切换事件
document.querySelectorAll('.layer-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.layer-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    setLayer(btn.dataset.layer);
  });
});

initFreeMode((free) => {
  document.getElementById('play').style.display = free ? 'none' : '';
});
initEnding(() => {
  initResources();
  restart();
});

let last = performance.now();
function frameLoop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  updateJourney(dt);
  cameraForDay(state.day);
  updateCamera(dt);
  render();
  drawOverlay();

  requestAnimationFrame(frameLoop);
}
requestAnimationFrame(frameLoop);

// 首屏完成后把 loader 收掉
document.getElementById('loader').style.opacity = '0';
setTimeout(() => document.getElementById('loader').remove(), 700);

// 右上角的高程和范围从数据里读，不手写。
{
  const elev = document.getElementById('meta-elev');
  const span = document.getElementById('meta-span');
  if (elev) elev.textContent = `高程 ${Math.round(frame.minElev)} – ${Math.round(frame.maxElev)} 米`;
  if (span) span.textContent = `范围 ${Math.round(frame.spanXKm)} × ${Math.round(frame.spanZKm)} 公里`;
}

// 调试：暴露给探针
window.__sandbox = {
  state, camera, frame, heights, gl, heightTex,
  worldFromLonLat, elevationAt, EXAGGERATE,
  startJourney,
  project: (x, y, z) => {
    const out = [0, 0, 0, 0];
    transformPoint(out, viewProj, x, y, z);
    if (out[3] <= 0) return null;
    return {
      x: (out[0] * 0.5 + 0.5) * overlay.width,
      y: (0.5 - out[1] * 0.5) * overlay.height,
    };
  },
};

// ------------------------------------------------------------ 触控手势
// 移动端：拖动转视角、双指缩放。

let touchStartX = 0;
let touchStartY = 0;
let touchStartDist = 0;
let isTouching = false;

canvas.addEventListener('touchstart', (e) => {
  if (e.touches.length === 1) {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    isTouching = true;
  } else if (e.touches.length === 2) {
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    touchStartDist = Math.sqrt(dx * dx + dy * dy);
  }
}, { passive: true });

canvas.addEventListener('touchmove', (e) => {
  if (e.touches.length === 1 && isTouching) {
    const dx = e.touches[0].clientX - touchStartX;
    const dy = e.touches[0].clientY - touchStartY;
    yaw += dx * 0.005;
    pitch = Math.max(0.2, Math.min(1.2, pitch + dy * 0.003));
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  } else if (e.touches.length === 2) {
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const scale = dist / touchStartDist;
    distance = Math.max(30, Math.min(200, distance / scale));
    touchStartDist = dist;
  }
}, { passive: true });

canvas.addEventListener('touchend', () => {
  isTouching = false;
}, { passive: true });