// 截一张图并读回页面状态。
//
// 用法：
//   ego-browser nodejs < tools/ego/shot.mjs
//
// 环境变量（可选）：
//   URL   页面地址，默认本地 8780
//   DAY   跳到第几天，不填就让动画自己走
//   NAME  输出文件名，默认 shot
//
// 改完代码记得先递增 main.js 里三处 import 的 ?v=，否则 Ego 的 space
// 给的是磁盘缓存里的旧模块，截图看着像没改。

const BASE = process.env.URL || "http://127.0.0.1:8780/index.html";
const DAY = process.env.DAY ? Number(process.env.DAY) : null;
const NAME = process.env.NAME || "shot";

// 每次带一个新参数，避开 space 对 HTML 本身的缓存。
const SCENE = BASE + (BASE.includes("?") ? "&" : "?") + "b=" + Date.now();

const task = await taskSpace("shot-" + Date.now());
const page = await task.newPage();
console.log("spaceId", task.id);
console.log("url", SCENE);

await page.goto(SCENE, { timeout: 45000 }).catch((e) => console.log("goto", e.message));
await page.waitForTimeout(3500);

if (DAY !== null) {
  await page.evaluate((day) => {
    const s = window.__sandbox;
    if (!s) return;
    s.state.playing = false;
    s.state.day = day;
  }, DAY);
  await page.waitForTimeout(5000);
} else {
  await page.waitForTimeout(4000);
}

const out = "D:/workspace/杭电英语/大学军事/longmarch/docs/evidence/" + NAME + ".png";
await page.screenshot({ path: out });

const report = await page.evaluate(() => {
  const canvas = document.getElementById("gl");
  const box = (id) => {
    const node = document.getElementById(id);
    return node ? (node.textContent || "").trim().slice(0, 120) : null;
  };
  return JSON.stringify({
    errors: window.__errors || [],
    canvas: canvas ? canvas.width + "x" + canvas.height : "none",
    date: box("hud-date"),
    phase: box("hud-phase"),
    progress: box("hud-progress"),
    elev: box("meta-elev"),
    span: box("meta-span"),
    day: window.__sandbox ? Math.round(window.__sandbox.state.day) : null,
  }, null, 1);
});

console.log("saved", out);
console.log(report);
