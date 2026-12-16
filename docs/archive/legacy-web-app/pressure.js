// 时间压力层。
//
// 某些关键决策需要在限定时间内做出。超时默认选最差的那个。
// 这让「读文字 → 点按钮」变成了真正的决策：你不能一直犹豫。
//
// 历史上的那些决定，本来就是在几分钟内做出来的。

// 每个剧本节点的时间限制（秒）。没有列出的节点不限时。
const TIME_LIMITS = {
  28: 25,   // 土城战斗：军委正在讨论，你必须快
  49: 30,   // 二渡赤水：敌军正在合围，不能犹豫
  75: 20,   // 三渡赤水：浮桥已经架好，等不了你
};

let timer = null;
let remaining = 0;
let onTimeout = () => {};
let bar = null;
let text = null;

export function initPressure() {
  bar = document.getElementById('pressure-bar');
  text = document.getElementById('pressure-text');
  // 不限时的幕里整条都不出现。原来只藏填充条，轨道那条灰线一直挂在面板上。
  document.getElementById('pressure').style.display = 'none';
}

export function startPressure(day, callback) {
  stopPressure();

  const limit = TIME_LIMITS[day];
  if (!limit) return;

  remaining = limit;
  onTimeout = callback;

  document.getElementById('pressure').style.display = '';
  if (bar) bar.style.display = 'block';
  if (text) text.textContent = `限时 ${remaining} 秒`;

  timer = setInterval(() => {
    remaining -= 1;

    if (text) {
      text.textContent = `限时 ${remaining} 秒`;
      text.style.color = remaining <= 5 ? '#c14a2c' : '#9a9284';
    }

    if (bar) {
      const ratio = remaining / limit;
      bar.style.width = (ratio * 100) + '%';
      bar.style.background = remaining <= 5 ? '#c14a2c' : '#8a8274';
    }

    if (remaining <= 0) {
      stopPressure();
      onTimeout();
    }
  }, 1000);
}

export function stopPressure() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  document.getElementById('pressure').style.display = 'none';
  if (bar) bar.style.display = 'none';
  if (text) text.textContent = '';
}

export function hasTimeLimit(day) {
  return day in TIME_LIMITS;
}
