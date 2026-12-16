// 地形渲染的主入口。WebGL2 只画地形，所有文字标注走一层 2D 画布叠在上面。
// 覆盖层只保留四样东西：河道、行军路线、地名、渡口章。

import { TERRAIN_VS, TERRAIN_FS } from './shaders.js?v=99';
import { perspective, lookAt, multiply, invert, transformPoint } from './mat.js?v=99';
import {
  CHISHUI, WUJIANG, MARCH, PLACES, CROSSINGS,
  DAY_MIN, DAY_MAX,
} from './history.js?v=99';
import { initPlay, setMarchLookup } from './play.js?v=99';
import { startJourney, updateJourney, currentPosition, isMoving } from './journey.js?v=99';
import { initTimeline, syncTimeline } from './timeline.js?v=99';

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
  document.getElementById('fail').textContent = '这台设备不支持 WebGL2，无法显示三维地形。';
  throw new Error('no webgl2');
}

// ------------------------------------------------------------ 数据

const frame = await fetch('./data/relief.json?v=99').then((r) => r.json());

const GW = frame.width;
const GH = frame.height;

async function loadBitmap(url) {
  return createImageBitmap(await fetch(url).then((r) => r.blob()));
}

const heightImage = await loadBitmap('./data/relief-hi-height.png?v=99');
const normalImage = await loadBitmap('./data/relief-hi-normal.png?v=99');
const aoImage = await loadBitmap('./data/relief-ao.png?v=99');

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

const GRID_STEP = 2;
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

const terrainProgram = program(TERRAIN_VS, TERRAIN_FS);
const terrainUniform = uniforms(terrainProgram);

// ------------------------------------------------------------ 相机

const camera = {
  yaw: -0.42,
  pitch: 0.66,
  distance: 300,
  target: [0, 8, 4],
  targetGoal: [0, 8, 4],
  distanceGoal: 300,
  yawGoal: -0.42,
  pitchGoal: 0.66,
};

const EXAGGERATE = frame.exaggerate;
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
  const x = (gx - 0.5) * frame.spanXKm * WORLD_SCALE;
  const z = (gz - 0.5) * frame.spanZKm * WORLD_SCALE;
  const y = (elevationAt(lon, lat) - frame.minElev) * EXAGGERATE * WORLD_SCALE + lift;
  return [x, y, z];
}

// ------------------------------------------------------------ 状态

const state = {
  day: DAY_MIN,
};

// 当前这一幕的事件点（由 play.js 传进来）；时间轴拨动时清掉，回到 MARCH 自带的 focus。
let sceneFocus = null;

// 聚光灯要打在屏幕右上的空场里（面板在左下），所以相机要让 focus 投到这个 NDC 点。
const FOCUS_NDC_X = 0.38;
const FOCUS_NDC_Y = 0.36;
const focusOffset = [0, 0, 0];

const viewMatrix = new Float32Array(16);
const projMatrix = new Float32Array(16);
const viewProj = new Float32Array(16);
const invViewProj = new Float32Array(16);
const eye = [0, 0, 0];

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

function baseDistance() {
  const fov = 0.62;
  const aspect = Math.max(1.0, canvas.width / Math.max(1, canvas.height));
  const needX = frame.spanXKm * WORLD_SCALE * 0.62;
  const needZ = frame.spanZKm * WORLD_SCALE * 0.70;
  const dx = needX / (2 * Math.tan(fov / 2) * aspect);
  const dz = needZ / (2 * Math.tan(fov / 2) * 0.72);
  return Math.max(dx, dz);
}

function cameraForDay(day) {
  let active = MARCH[0];
  let activeIndex = 0;
  for (let i = 0; i < MARCH.length; i++) {
    if (day >= MARCH[i].day) {
      active = MARCH[i];
      activeIndex = i;
    }
  }

  if (activeIndex !== lastPhaseIndex) {
    if (lastPhaseIndex !== -1) {
      userView.yaw = 0;
      userView.pitch = 0;
      userView.zoom = 1;
    }
    lastPhaseIndex = activeIndex;
  }

  const focus = sceneFocus || active.focus;
  const targetWorld = worldFromLonLat(focus[0], focus[1], 0);

  const halfX = frame.spanXKm * 0.5 * WORLD_SCALE;
  const halfZ = frame.spanZKm * 0.5 * WORLD_SCALE;

  const roomEast = halfX - targetWorld[0];
  const roomWest = targetWorld[0] + halfX;
  const roomSouth = halfZ - targetWorld[2];
  const roomNorth = targetWorld[2] + halfZ;

  const wantX = camera.distance * 0.10;
  let pushX = Math.min(wantX, Math.max(0, roomEast - 130));
  if (roomEast < 150) {
    pushX = -Math.min(wantX, Math.max(0, roomWest - 130));
  }

  const wantZ = camera.distance * 0.03;
  let pushZ = Math.min(wantZ, Math.max(0, roomSouth - 130));
  if (roomSouth < 150) {
    pushZ = -Math.min(wantZ, Math.max(0, roomNorth - 130));
  }

  const sideX = -Math.cos(camera.yaw) * pushX;
  const sideZ = -Math.sin(camera.yaw) * pushX;
  const dropX = Math.sin(camera.yaw) * pushZ;
  const dropZ = -Math.cos(camera.yaw) * pushZ;

  camera.targetGoal = [
    targetWorld[0] + sideX + dropX + focusOffset[0],
    targetWorld[1] + 4 + focusOffset[1],
    targetWorld[2] + sideZ + dropZ + focusOffset[2],
  ];
  camera.distanceGoal = baseDistance() * active.zoom;

  camera.pitchGoal = 0.72;
  camera.yawGoal = -0.36;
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
  gl.uniform3fv(terrainUniform.uLight, LIGHT);
  gl.uniform3fv(terrainUniform.uTint, [1.0, 0.98, 0.94]);
  gl.uniform1f(terrainUniform.uLightIntensity, 1.0);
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
    const span = 10;
    const progress = Math.max(0, Math.min(1, (state.day - step.day) / span));
    if (progress <= 0) continue;

    const screen = polyline(step.path, 14);
    const raw = partialPath(screen, progress);
    if (raw.length < 2) continue;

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

    const headLen = Math.min(total * 0.20, 26 * scale);
    const bodyEnd = total - headLen;

    const body = [];
    for (let i = 0; i < path.length; i++) {
      if (dist[i] > bodyEnd) break;
      body.push({ x: path[i].x, y: path[i].y, d: dist[i] });
    }
    if (body.length < 2) continue;

    const halfAt = (d) => (3.0 + 6.4 * (d / total)) * scale;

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

      ctx.beginPath();
      ctx.arc(b.x, b.y, hb, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(body[0].x, body[0].y, halfAt(0), 0, Math.PI * 2);
    ctx.fill();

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
  }
}

let crossBoxes = [];

function drawCrossings() {
  const scale = overlay.width / 1800;
  crossBoxes = [];

  CROSSINGS.forEach((crossing) => {
    if (state.day < crossing.day) return;
    const p = project(crossing.lon, crossing.lat, 20);
    if (!p) return;

    // 渡口位置画一个小的朱红方块，右上角的 DOM 章记录走过几渡。
    const size = 22 * scale;
    crossBoxes.push({
      x0: p.x - size / 2 - 6 * scale, x1: p.x + size / 2 + 6 * scale,
      y0: p.y - size * 1.7 - 6 * scale, y1: p.y - size * 0.7 + 6 * scale,
    });
    ctx.fillStyle = 'rgba(158,42,26,0.92)';
    ctx.fillRect(p.x - size / 2, p.y - size * 1.7, size, size);
    ctx.strokeStyle = 'rgba(244,222,206,0.45)';
    ctx.lineWidth = size * 0.05;
    ctx.strokeRect(p.x - size / 2 + size * 0.10, p.y - size * 1.7 + size * 0.10, size * 0.80, size * 0.80);

    ctx.font = `700 ${Math.round(size * 0.58)}px "Noto Sans SC", "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8efe2';
    ctx.fillText(crossing.mark, p.x, p.y - size * 1.7 + size * 0.52);
  });
}

function hudBlockers() {
  const ratio = overlay.width / Math.max(1, innerWidth);
  const out = [];
  for (const selector of ['#masthead .name', '#stamps', '#play-eyebrow', '#play-title', '#play-body', '#play-choices', '#play-foot']) {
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

let placed = [];

function drawPlaces() {
  const scale = overlay.width / 1800;
  const W = overlay.width;
  const H = overlay.height;
  placed = crossBoxes.slice();

  const blocked = hudBlockers();
  const safeLeft = 470 * scale;
  const safeTop = 150 * scale;
  const safeBottom = H - 100 * scale;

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
    const size = (place.rank === 3 ? 26 : place.rank === 2 ? 21 : 18) * scale;
    const font = `${place.rank === 3 ? 700 : place.rank === 2 ? 700 : 500} ${Math.round(size)}px "Noto Sans SC", "PingFang SC", sans-serif`;
    ctx.font = font;
    const w = ctx.measureText(place.name).width;
    const h = size * 1.1;

    const gap = 13 * scale;
    const lift = size * 0.72;
    const candidates = [
      { x: p.x + gap, y: p.y - lift },
      { x: p.x - gap - w, y: p.y - lift },
      { x: p.x + gap, y: p.y + lift },
      { x: p.x - gap - w, y: p.y + lift },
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

    ctx.beginPath();
    ctx.arc(p.x, p.y, (place.rank === 3 ? 4.6 : 3.2) * scale, 0, Math.PI * 2);
    ctx.fillStyle = place.rank === 3 ? 'rgba(246,238,222,0.94)' : 'rgba(206,198,180,0.72)';
    ctx.fill();

    if (!slot) continue;
    placed.push(slot.box);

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
    ctx.lineWidth = 3.0 * scale;
    ctx.strokeStyle = 'rgba(5,9,10,0.80)';
    ctx.strokeText(place.name, slot.x, slot.y);
    ctx.fillStyle = place.rank === 3 ? '#e6dfd0' : 'rgba(206,198,182,0.78)';
    ctx.fillText(place.name, slot.x, slot.y);
  }
}

function activeStep(day) {
  let active = MARCH[0];
  for (const step of MARCH) if (day >= step.day) active = step;
  return active;
}

function drawVignette() {
  const W = overlay.width;
  const H = overlay.height;

  const top = ctx.createLinearGradient(0, 0, 0, H * 0.22);
  top.addColorStop(0, 'rgba(3,5,8,0.82)');
  top.addColorStop(0.55, 'rgba(3,5,8,0.30)');
  top.addColorStop(1, 'rgba(3,5,8,0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, W, H * 0.22);

  const bottom = ctx.createLinearGradient(0, H, 0, H * 0.62);
  bottom.addColorStop(0, 'rgba(3,5,8,0.86)');
  bottom.addColorStop(0.5, 'rgba(3,5,8,0.42)');
  bottom.addColorStop(1, 'rgba(3,5,8,0)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, H * 0.62, W, H * 0.38);
}

// 聚光灯：这一趟戏的当事地点亮，周围一圈圈暗下去。
function activeFocus() {
  if (sceneFocus) return sceneFocus;
  const step = activeStep(state.day);
  return step.focus;
}

function drawSpotlight() {
  const W = overlay.width;
  const H = overlay.height;
  const focus = activeFocus();
  if (!focus) return;
  const p = project(focus[0], focus[1], 0);
  if (!p) return;

  const R = Math.min(W, H) * 0.30;
  const g = ctx.createRadialGradient(p.x, p.y, R * 0.42, p.x, p.y, R * 2.3);
  g.addColorStop(0, 'rgba(3,5,8,0)');
  g.addColorStop(0.42, 'rgba(3,5,8,0.12)');
  g.addColorStop(0.72, 'rgba(3,5,8,0.52)');
  g.addColorStop(1, 'rgba(3,5,8,0.86)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // 光圈边：一圈很淡的暖线，让「聚光」有界
  const ring = ctx.createRadialGradient(p.x, p.y, R * 0.94, p.x, p.y, R * 1.05);
  ring.addColorStop(0, 'rgba(255, 228, 186, 0)');
  ring.addColorStop(0.5, 'rgba(255, 228, 186, 0.16)');
  ring.addColorStop(1, 'rgba(255, 228, 186, 0)');
  ctx.fillStyle = ring;
  ctx.beginPath();
  ctx.arc(p.x, p.y, R * 1.05, 0, Math.PI * 2);
  ctx.fill();
}

function drawOverlay() {
  ctx.clearRect(0, 0, overlay.width, overlay.height);
  const scale = overlay.width / 1800;

  drawVignette();
  drawSpotlight();

  drawRiver(CHISHUI, 'rgba(92,144,164,0.14)', 8.0 * scale);
  drawRiver(CHISHUI, 'rgba(120,180,200,0.46)', 3.6 * scale);
  drawRiver(WUJIANG, 'rgba(92,144,164,0.10)', 6.0 * scale);
  drawRiver(WUJIANG, 'rgba(120,180,200,0.30)', 2.6 * scale);

  drawMarch();
  drawCrossings();
  drawPlaces();
  drawParty();
}

function drawParty() {
  const scale = overlay.width / 1800;
  const pos = currentPosition();
  const step = activeStep(state.day);
  const lonLat = pos ? [pos.lon, pos.lat] : step.path[step.path.length - 1];

  const p = project(lonLat[0], lonLat[1], 18);
  if (!p) return;

  ctx.beginPath();
  ctx.arc(p.x, p.y, 5.5 * scale, 0, Math.PI * 2);
  ctx.fillStyle = '#ffb08a';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(p.x, p.y, 2.4 * scale, 0, Math.PI * 2);
  ctx.fillStyle = '#fff4e6';
  ctx.fill();
}

// ------------------------------------------------------------ HUD

function showDay(day) {
  state.day = day;
}

// ------------------------------------------------------------ 交互

addEventListener('keydown', (event) => {
  if (event.code === 'ArrowRight') {
    showDay(Math.min(DAY_MAX, state.day + 3));
  } else if (event.code === 'ArrowLeft') {
    showDay(Math.max(DAY_MIN, state.day - 3));
  }
});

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

setMarchLookup(MARCH);
let journeyDay = MARCH[0].day;
initTimeline((day) => { sceneFocus = null; showDay(day); });
initPlay(
  (day, focus) => { sceneFocus = focus || null; showDay(day); syncTimeline(day); },
  (stepIndex, callback) => {
    journeyDay = MARCH[stepIndex].day;
    startJourney(stepIndex, callback);
  },
);

function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function norm(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

// 让 focus 落在 FOCUS_NDC 指定的屏幕位置：每帧量一次投影误差，
// 沿相机的 right / up 方向挪 targetGoal（换算成世界位移）。
let lastFocusKey = '';
function steerFocus() {
  const focus = sceneFocus || activeStep(state.day).focus;
  if (!focus) return;
  const key = focus[0] + ',' + focus[1];
  if (key !== lastFocusKey) {
    lastFocusKey = key;
    focusOffset[0] = focusOffset[1] = focusOffset[2] = 0;
  }
  const w = worldFromLonLat(focus[0], focus[1], 0);
  const out = [0, 0, 0, 0];
  transformPoint(out, viewProj, w[0], w[1], w[2]);
  if (out[3] <= 0) return;
  const nx = out[0];
  const ny = out[1];
  const ex = FOCUS_NDC_X - nx;
  const ey = FOCUS_NDC_Y - ny;
  if (Math.abs(ex) < 0.004 && Math.abs(ey) < 0.004) return;

  const cy = Math.cos(camera.yaw), sy = Math.sin(camera.yaw);
  const cp = Math.cos(camera.pitch), sp = Math.sin(camera.pitch);
  const fwd = [sy * cp, -sp, -cy * cp];
  const right = norm(cross(fwd, [0, 1, 0]));
  const up = norm(cross(right, fwd));

  const aspect = overlay.width / Math.max(1, overlay.height);
  const halfW = camera.distance * Math.tan(0.62 / 2) * aspect;
  const halfH = camera.distance * Math.tan(0.62 / 2);

  const k = 0.05;
  let dx = -ex * halfW * k;
  let dy = -ey * halfH * k;
  const step = Math.hypot(dx, dy);
  const cap = camera.distance * 0.25;
  if (step > cap) { dx *= cap / step; dy *= cap / step; }
  focusOffset[0] += right[0] * dx + up[0] * dy;
  focusOffset[1] += right[1] * dx + up[1] * dy;
  focusOffset[2] += right[2] * dx + up[2] * dy;

  const len = Math.hypot(focusOffset[0], focusOffset[1], focusOffset[2]);
  const maxLen = camera.distance * 0.8;
  if (len > maxLen) {
    focusOffset[0] *= maxLen / len;
    focusOffset[1] *= maxLen / len;
    focusOffset[2] *= maxLen / len;
  }
}

let last = performance.now();
function frameLoop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  updateJourney(dt);
  if (isMoving()) {
    const pos = currentPosition();
    if (pos) state.day = journeyDay + pos.progress * 10;
  }
  cameraForDay(state.day);
  updateCamera(dt);
  steerFocus();
  updateCamera(0.016);
  render();
  drawOverlay();

  requestAnimationFrame(frameLoop);
}
requestAnimationFrame(frameLoop);

setTimeout(() => {
  const loader = document.getElementById('loader');
  if (loader) loader.style.opacity = '0';
  setTimeout(() => { if (loader) loader.remove(); }, 700);
}, 300);

window.__sandbox = {
  state, camera, frame, heights, gl, heightTex,
  worldFromLonLat, elevationAt, EXAGGERATE,
  startJourney,
  showDay,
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
