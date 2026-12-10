// Dumps render errors from the flight page. Ego's page object has no event
// emitter, so the page installs its own trap before the bundle runs.
// Run: ego-browser nodejs < C:/lm/longmarch/tools/ego/flight/console.mjs

const task = await taskSpace("longmarch-flight");
const page = await task.newPage();
console.log("spaceId", task.id);

let navError = null;
try {
  await page.goto("http://127.0.0.1:8770/web/index.html", { timeout: 40000 });
} catch (e) {
  navError = e.message;
  if (!/committed/.test(e.message)) throw e;
  await page.waitForLoadState("domcontentloaded").catch(() => {});
}
await page.waitForTimeout(16000);

const state = await page.evaluate(() => {
  const canvas = document.getElementById("scene");
  const fail = document.getElementById("fail");
  const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
  return JSON.stringify({
    canvasW: canvas.width,
    canvasH: canvas.height,
    glLost: gl ? gl.isContextLost() : "no gl context",
    failShown: fail ? getComputedStyle(fail).display : null,
    failText: fail ? fail.textContent.slice(0, 400) : null,
  });
});
console.log("navError", navError);
console.log("state", state);
