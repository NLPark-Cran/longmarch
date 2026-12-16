// 史料抽屉。
//
// 四十多个背景模块各自往正文里塞一条信息，第一屏被挤满，标题都被压住。
// 正文段落没有 class，背景条目都有 class，按这个区别把它们收进折叠区。
// 用原生 details，不用自己写开关。

export function collapseArchive(body) {
  // 上一幕留下的抽屉先撤掉，否则一幕叠一幕。
  body.parentElement.querySelectorAll(':scope > .archive').forEach((n) => n.remove());

  // 视角按钮补进来的叙述属于正文，不能收走。
  const notes = Array.from(body.querySelectorAll('p[class]:not(.view-extra)'));
  if (!notes.length) return;

  const drawer = document.createElement('details');
  drawer.className = 'archive';

  const summary = document.createElement('summary');
  summary.textContent = `史料与背景 · ${notes.length} 条`;
  drawer.appendChild(summary);

  const inner = document.createElement('div');
  inner.className = 'archive-inner';
  for (const note of notes) inner.appendChild(note);
  drawer.appendChild(inner);

  // 挂在正文区外面。放在正文区里的话，入口会跟着正文一起滚走，
  // 展开时还会把整条面板顶出滚动条。固定在外面，入口一直在，
  // 展开后由抽屉自己滚动，正文区被压缩但不消失。
  body.after(drawer);
}
