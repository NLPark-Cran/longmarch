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

export function drawLayer(ctx, layer, data) {
  switch (layer) {
    case 'terrain':
      // 地形图：只显示地形，不显示其他
      break;
    case 'march':
      // 行军图：显示行军路线
      if (data.march) {
        drawMarchLayer(ctx, data.march);
      }
      break;
    case 'enemy':
      // 敌军图：显示敌军部署
      if (data.enemy) {
        drawEnemyLayer(ctx, data.enemy);
      }
      break;
    case 'crossings':
      // 渡口图：显示渡口位置
      if (data.crossings) {
        drawCrossingsLayer(ctx, data.crossings);
      }
      break;
  }
}

function drawMarchLayer(ctx, march) {
  // 行军路线：红色线条
  ctx.strokeStyle = 'rgba(193, 74, 44, 0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();

  for (const step of march) {
    for (let i = 0; i < step.path.length; i++) {
      const [lon, lat] = step.path[i];
      const p = project(lon, lat, 18);
      if (p) {
        if (i === 0) {
          ctx.moveTo(p.x, p.y);
        } else {
          ctx.lineTo(p.x, p.y);
        }
      }
    }
  }

  ctx.stroke();
}

function drawEnemyLayer(ctx, enemy) {
  // 敌军部署：蓝色菱形
  ctx.fillStyle = 'rgba(150, 182, 200, 0.6)';

  for (const unit of enemy) {
    const p = project(unit.lon, unit.lat, 6);
    if (p) {
      const r = 8;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - r);
      ctx.lineTo(p.x + r, p.y);
      ctx.lineTo(p.x, p.y + r);
      ctx.lineTo(p.x - r, p.y);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawCrossingsLayer(ctx, crossings) {
  // 渡口位置：红色印章
  ctx.fillStyle = 'rgba(158, 42, 26, 0.9)';

  for (const crossing of crossings) {
    const p = project(crossing.lon, crossing.lat, 20);
    if (p) {
      const size = 30;
      ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
      ctx.fillStyle = '#f8efe2';
      ctx.font = '16px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(crossing.mark, p.x, p.y);
    }
  }
}

function project(lon, lat, height) {
  // 投影函数，从 main.js 注入
  return null;
}
