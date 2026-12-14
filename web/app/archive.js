// 史料抽屉。
//
// 四十多个背景模块各自往正文里塞一条信息，第一屏被挤满，标题都被压住。
// 正文段落没有 class，背景条目都有 class，按这个区别把它们收进折叠区。
// 用原生 details，不用自己写开关。

export function collapseArchive(body) {
  const notes = Array.from(body.querySelectorAll('p[class]'));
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

  body.appendChild(drawer);
}
