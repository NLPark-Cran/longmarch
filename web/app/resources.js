// 资源层。
//
// 兵力、补给、士气。玩家的每个选择都有代价，走完长征之后按剩余给评价。
// 这是「游戏」和「幻灯片」的分水岭：有了代价，选择才有重量。
//
// 数值按史实大致校准，但不追求精确模拟。目的是让玩家感到「我在经营一支队伍」。

// 初始状态：1935 年 1 月遵义出发时，中央红军约 8 万人。
const INITIAL = {
  troops: 80000,
  supply: 72,
  morale: 68,
};

let state = { ...INITIAL };
let history = [];

const troopsEl = document.getElementById('res-troops');
const supplyEl = document.getElementById('res-supply');
const moraleEl = document.getElementById('res-morale');
const logEl = document.getElementById('res-log');

export function initResources() {
  state = { ...INITIAL };
  history = [];
  paint();
}

export function getResources() {
  return { ...state };
}

// 每个选择带来的变化。正的表示增加，负的表示消耗。
// 剧本里每个选项都可以挂一个 cost，不挂就是 0。
export function applyCost(cost) {
  if (!cost) return;

  const before = { ...state };

  if (cost.troops) state.troops = Math.max(0, state.troops + cost.troops);
  if (cost.supply) state.supply = Math.max(0, Math.min(100, state.supply + cost.supply));
  if (cost.morale) state.morale = Math.max(0, Math.min(100, state.morale + cost.morale));

  history.push({ before, after: { ...state }, cost });
  paint();
  logCost(cost);
}

function paint() {
  if (troopsEl) troopsEl.textContent = formatTroops(state.troops);
  if (supplyEl) supplyEl.textContent = Math.round(state.supply);
  if (moraleEl) moraleEl.textContent = Math.round(state.morale);

  // 颜色随数值变化：低了变红，高了变绿。
  if (supplyEl) supplyEl.style.color = state.supply < 30 ? '#c14a2c' : state.supply > 70 ? '#8fa86a' : '#c4bcab';
  if (moraleEl) moraleEl.style.color = state.morale < 30 ? '#c14a2c' : state.morale > 70 ? '#8fa86a' : '#c4bcab';
}

function formatTroops(n) {
  if (n >= 10000) return (n / 10000).toFixed(1) + '万';
  return String(Math.round(n));
}

function logCost(cost) {
  if (!logEl) return;

  const parts = [];
  if (cost.troops) parts.push(`兵力 ${cost.troops > 0 ? '+' : ''}${cost.troops}`);
  if (cost.supply) parts.push(`补给 ${cost.supply > 0 ? '+' : ''}${cost.supply}`);
  if (cost.morale) parts.push(`士气 ${cost.morale > 0 ? '+' : ''}${cost.morale}`);

  if (parts.length === 0) return;

  const line = document.createElement('div');
  line.className = 'res-log-line';
  line.textContent = parts.join(' · ');
  logEl.appendChild(line);

  // 只留最近三条，旧的滚出去。
  while (logEl.children.length > 3) {
    logEl.removeChild(logEl.firstChild);
  }
}

// 走完长征后的评价。
export function evaluate() {
  const survival = state.troops / INITIAL.troops;
  const avgMorale = state.morale;

  if (survival > 0.75 && avgMorale > 70) {
    return { grade: 'S', text: '队伍几乎完整地走了出来，士气高昂。这是一次教科书式的战略转移。' };
  }
  if (survival > 0.5 && avgMorale > 50) {
    return { grade: 'A', text: '损失不小，但主力保住了。历史上，红军正是这样走出了包围圈。' };
  }
  if (survival > 0.3) {
    return { grade: 'B', text: '伤亡过半，但你把队伍带出来了。长征本来就是一场惨胜。' };
  }
  return { grade: 'C', text: '队伍几乎打光了。历史上，红军在某些阶段确实到了这样的境地。' };
}
