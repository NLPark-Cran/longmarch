// 历史地图层。
//
// 加历史的地图：不同的图层，地形图、行军图、敌军图、渡口图。
// 这让作品更有分量：不只是「四渡赤水」，而是多层次的地图。
//
// 用不同的图层，玩家可以切换查看。

let activeLayer = 'terrain';  // terrain, march, enemy, crossings

export function setLayer(layer) {
  activeLayer = layer;
}

export function getLayer() {
  return activeLayer;
}

// 图层切换按钮的 HTML
export function createLayerButtons() {
  return `
    <div class="layer-buttons">
      <button class="layer-btn active" data-layer="terrain">地形</button>
      <button class="layer-btn" data-layer="march">行军</button>
      <button class="layer-btn" data-layer="enemy">敌军</button>
      <button class="layer-btn" data-layer="crossings">渡口</button>
    </div>
  `;
}

// 图层按钮的样式
export const LAYER_CSS = `
.layer-buttons {
  position: fixed;
  top: 100px;
  right: 56px;
  z-index: 30;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.layer-btn {
  padding: 8px 16px;
  background: rgba(12, 16, 19, 0.72);
  border: 1px solid rgba(214, 204, 186, 0.20);
  border-radius: 2px;
  color: #c4bcab;
  font-family: inherit;
  font-size: 11px;
  letter-spacing: 0.1em;
  cursor: pointer;
  backdrop-filter: blur(10px);
  transition: all 0.18s;
}

.layer-btn:hover {
  border-color: rgba(193, 74, 44, 0.6);
  color: #f0d6b8;
}

.layer-btn.active {
  background: rgba(193, 74, 44, 0.2);
  border-color: rgba(193, 74, 44, 0.6);
  color: #f0d6b8;
}

@media (max-width: 900px) {
  .layer-buttons {
    top: 80px;
    right: 22px;
    flex-direction: row;
    gap: 4px;
  }

  .layer-btn {
    font-size: 10px;
    padding: 6px 12px;
  }
}
`;
