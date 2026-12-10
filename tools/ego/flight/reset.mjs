// Closes every page in the flight space except one, so the next capture run has
// room. Ego caps a space at 8 tabs and each run leaks one until it does.
// Run: ego-browser nodejs < C:/lm/longmarch/tools/ego/flight/reset.mjs

const task = await taskSpace("longmarch-flight");
let closed = 0;
for (let n = 1; n <= 8; n++) {
  try {
    const p = await task.page("p" + n);
    if (!p) continue;
    if (n === 8) continue;
    await p.close();
    closed++;
  } catch (e) {
    // No such page; nothing to close.
  }
}
console.log("closed", closed);
