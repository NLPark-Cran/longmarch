// 时间轴层。99 天的骨架：滑动条拨到哪一天，地图就回到那一天；
// 下面显示当天的事件正文，点「全部节点」列出全部 26 个节点，可以直接跳。
import { DAYS, DAY_FIRST, DAY_LAST } from './days.js?v=96';

let currentDay = DAY_FIRST;
let onJump = () => {};
let root, slider, readout, list, toggle, listOpen = false;

export function initTimeline(jump) {
  onJump = jump;
  root = document.createElement('div');
  root.id = 'timeline';
  root.innerHTML = `
    <div class="tl-head">
      <span class="tl-label">1935</span>
      <input class="tl-slider" type="range" min="${DAY_FIRST}" max="${DAY_LAST}" step="1" value="${DAY_FIRST}" aria-label="选择天数">
      <span class="tl-day"><b id="tl-daynum">1</b> / ${DAY_LAST}</span>
      <button class="tl-toggle" type="button" aria-expanded="false">全部节点</button>
    </div>
    <div class="tl-readout" id="tl-readout"></div>
    <div class="tl-list" id="tl-list" hidden></div>
  `;
  document.body.appendChild(root);

  slider = root.querySelector('.tl-slider');
  readout = root.querySelector('#tl-readout');
  list = root.querySelector('#tl-list');
  toggle = root.querySelector('.tl-toggle');

  slider.addEventListener('input', () => {
    setDay(Number(slider.value), true);
  });

  toggle.addEventListener('click', () => {
    listOpen = !listOpen;
    list.hidden = !listOpen;
    root.classList.toggle('open', listOpen);
    toggle.setAttribute('aria-expanded', String(listOpen));
    toggle.textContent = listOpen ? '收起' : '全部节点';
  });

  for (const item of DAYS) {
    const row = document.createElement('button');
    row.className = 'tl-item';
    row.type = 'button';
    row.innerHTML = `<span class="tl-item-date">${item.date}</span>
      <span class="tl-item-title">${item.title}</span>
      <span class="tl-item-place">${item.place}</span>`;
    row.addEventListener('click', () => {
      setDay(item.day, true);
    });
    list.appendChild(row);
  }

  setDay(DAY_FIRST, false);
}

export function setDay(day, jump) {
  const clamped = Math.max(DAY_FIRST, Math.min(DAY_LAST, Math.round(day)));
  currentDay = clamped;
  if (slider) slider.value = String(clamped);
  const num = document.getElementById('tl-daynum');
  if (num) num.textContent = String(clamped);
  const event = DAYS.filter((e) => e.day <= clamped).pop();
  if (readout) {
    if (event) {
      const isToday = event.day === clamped;
      readout.innerHTML = `<div class="tl-readout-head">
          <span class="tl-date">${event.date}</span>
          <span class="tl-title">${event.title}</span>
          <span class="tl-place">${event.place}</span>
        </div>
        <div class="tl-text">${event.text}</div>`;
      readout.classList.toggle('tl-today', isToday);
    } else {
      readout.innerHTML = '<div class="tl-text">1 月 1 日 · 遵义会议之前</div>';
    }
  }
  if (jump && onJump) onJump(clamped);
}

export function getTimelineDay() {
  return currentDay;
}

// 剧本推进时把滑块同步过去，不触发 jump。
export function syncTimeline(day) {
  setDay(day, false);
}
