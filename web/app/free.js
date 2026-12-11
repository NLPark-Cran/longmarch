// 自由探索模式。
//
// 玩家可以在剧情之外自由浏览地图，点击地名看背景。
// 这让地图不只是剧本的背景板，而成了一个可以主动探索的空间。
//
// 探索模式下不推进剧本，只看地图和地名。

const button = document.getElementById('mode-toggle');
let freeMode = false;
let onModeChange = () => {};

export function initFreeMode(callback) {
  onModeChange = callback;

  button.addEventListener('click', () => {
    freeMode = !freeMode;
    button.textContent = freeMode ? '回到剧情' : '自由探索';
    onModeChange(freeMode);
  });
}

export function isFreeMode() {
  return freeMode;
}
