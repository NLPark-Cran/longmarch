// Drives the flight page and captures stills at several points along the route.
// Run: ego-browser nodejs < tools/ego/flight/capture.mjs

const task = await taskSpace("longmarch-flight");
const page = await task.newPage();
console.log("spaceId", task.id);

async function nav(p, url, timeout = 40000) {
  try {
    await p.goto(url, { timeout });
  } catch (e) {
    if (!/committed/.test(e.message)) throw e;
    await p.waitForLoadState("domcontentloaded").catch(() => {});
  }
}

await nav(page, "http://127.0.0.1:8770/web/index.html");
await page.waitForTimeout(14000);

const readout = () =>
  page.evaluate(() => {
    const fail = document.getElementById("fail");
    return JSON.stringify({
      fail: fail ? getComputedStyle(fail).display !== "none" : null,
      place: document.getElementById("place")?.textContent,
    });
  });

console.log("start", await readout());
await page.screenshot({ path: "C:/lm/longmarch/docs/evidence/flight-start.png" });

// Walk the route in six steps, screenshotting each.
const stops = [0.18, 0.36, 0.52, 0.68, 0.84, 1.0];
let previous = 0;
for (let i = 0; i < stops.length; i++) {
  const delta = (stops[i] - previous) / 0.00022;
  await page.evaluate((d) => {
    window.dispatchEvent(new WheelEvent("wheel", { deltaY: d }));
  }, delta);
  previous = stops[i];
  await page.waitForTimeout(3500);
  console.log(`stop ${i + 1}`, await readout());
  await page.screenshot({
    path: `C:/lm/longmarch/docs/evidence/flight-${String(i + 1).padStart(2, "0")}.png`,
  });
}

console.log("done");