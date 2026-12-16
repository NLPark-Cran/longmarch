// 结局层。
//
// 走完最后一幕之后，给玩家一份总结：
// 走了多少天、剩多少兵、补给和士气如何、一个评价。
// 这让九十八天的行进有了收束，而不是戛然而止。

import { getResources } from './resources.js?v=1';
import { getEnding } from './endings.js?v=1';
import { getSummary } from './summary.js?v=1';
import { playEnding } from './audio.js?v=1';

const panel = document.getElementById('ending');
const gradeEl = document.getElementById('ending-grade');
const textEl = document.getElementById('ending-text');
const statsEl = document.getElementById('ending-stats');
const restartBtn = document.getElementById('ending-restart');

export function showEnding() {
  const resources = getResources();
  const result = getEnding();

  gradeEl.textContent = result.title;
  textEl.textContent = result.text;

  statsEl.innerHTML = `
    <div class="stat">
      <span class="stat-label">最终兵力</span>
      <span class="stat-value">${formatTroops(resources.troops)}</span>
    </div>
    <div class="stat">
      <span class="stat-label">剩余补给</span>
      <span class="stat-value">${Math.round(resources.supply)}</span>
    </div>
    <div class="stat">
      <span class="stat-label">最终士气</span>
      <span class="stat-value">${Math.round(resources.morale)}</span>
    </div>
  `;

  panel.classList.add('open');

  // 显示历史总结
  const summary = getSummary();
  const summaryEl = document.createElement('div');
  summaryEl.className = 'summary';
  summaryEl.innerHTML = '<h3>' + summary.campaign.title + '</h3>' +
    '<p>' + summary.campaign.summary + '</p>' +
    '<p class="significance">' + summary.campaign.significance + '</p>';
  panel.appendChild(summaryEl);
  playEnding(result.key);
}

function formatTroops(n) {
  if (n >= 10000) return (n / 10000).toFixed(1) + '万';
  return String(Math.round(n));
}

export function initEnding(onRestart) {
  restartBtn.addEventListener('click', () => {
    panel.classList.remove('open');
    onRestart();
  });
}
