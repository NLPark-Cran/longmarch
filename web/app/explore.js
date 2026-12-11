// 自由探索层。
//
// 玩家可以随时点击地图上的地名，看它的历史背景。
// 这让地图不只是剧本的背景板，而成了一个可以主动探索的空间。
//
// 点击的时候不打断剧本，只是叠一张卡片，关掉就回到原来的进度。
//
// 注意：不改 overlay 的 pointer-events，否则会把 WebGL 画布的拖动挡住。
// 点击监听挂在 window 上，自己算命中。

import { PLACES } from './history.js?v=56';

const card = document.getElementById('explore');
const cardTitle = document.getElementById('explore-title');
const cardBody = document.getElementById('explore-body');
const cardClose = document.getElementById('explore-close');

// 每个地名的背景资料。写的不是百科条目，而是「你到了这里会看到什么」。
const LORE = {
  '遵义': '贵州北部重镇，黔军王家烈的地盘。1935 年 1 月 15 日至 17 日，中共中央在这里召开了政治局扩大会议，就是后来被称为「遵义会议」的那次。博古和李德的军事指挥被否定，毛泽东重新进入决策层。',
  '桐梓': '遵义北面的门户。红军从遵义出发后，红一军团一部经这里向北推进，打算在泸州、宜宾之间北渡长江。',
  '松坎': '川黔边界上的小镇，往北就是四川。红九军团从这里出发，沿赤水河谷向北警戒。',
  '土城': '习水县的小镇，赤水河从镇边流过。1935 年 1 月 28 日，青杠坡战斗在这里打响。川军郭勋祺旅硬得超出预料，军委午后决定撤出战斗，第二天凌晨下令西渡赤水。',
  '元厚': '赤水市元厚镇，旧称猿猴场。一渡赤水时，右纵队（红一、九军团、军委纵队第 2、3 梯队、干部团上干队）从这里上岸。',
  '太平渡': '古蔺县太平镇，赤水河上的渡口。二渡和四渡都从这里过。河面不宽，但两岸是陡坡，浮桥很难架。',
  '二郎滩': '古蔺县二郎镇，二渡、四渡的渡口之一。太平渡下游，滩险水急。',
  '古蔺': '四川南部县城，赤水河北岸。红军一渡赤水后进入川南，这里是必经之路。',
  '叙永': '四川叙永县，川军潘文华的防区。红军西渡赤水后，潘文华在这一线设江防。',
  '扎西': '云南威信县扎西镇。红军在这里停了五天开会，2 月 10 日缩编为十六个团。这是长征中第一次大规模精简编制。',
  '毕节': '贵州毕节，滇军孙渡的防区。红军西进时，孙渡在这一带截击。',
  '娄山关': '遵义北侧的关隘，两山夹一路。2 月 25 日红军拿下关口，第二天击退黔军六个团的反扑。这是长征以来第一次大胜仗。',
  '茅台': '仁怀市茅台镇，赤水河上的渡口。三渡赤水时，红军在这里搭浮桥大张旗鼓过河，故意让敌军看见。',
  '仁怀': '贵州仁怀市，茅台镇所属。红军三渡赤水前后的集结地。',
  '金沙': '贵州金沙县，红军四渡赤水后南下的通道。',
  '息烽': '贵州息烽县，贵阳北面的门户。红军逼近贵阳时，先头部队到了这里。',
  '贵阳': '贵州省会。1935 年 4 月，红军先头部队逼近贵阳几十华里，城内一日数惊。蒋介石急调滇军回援，红军却穿过湘黔公路西进云南。',
};

export function initExplore() {
  // 挂在 window 上，不挡画布本身的拖动。
  addEventListener('click', (event) => {
    // 点在剧本面板或卡片上的时候不处理
    if (event.target.closest('#play, #explore, #timeline')) return;

    const canvas = document.getElementById('overlay');
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;

    // 找最近的地名
    let nearest = null;
    let nearestDist = 46 * scaleX;

    for (const place of PLACES) {
      const world = window.__sandbox.worldFromLonLat(place.lon, place.lat, 8);
      const projected = projectPoint(world);
      if (!projected) continue;

      const dist = Math.hypot(projected.x - x, projected.y - y);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = place;
      }
    }

    if (nearest && LORE[nearest.name]) {
      showLore(nearest.name);
    }
  });

  cardClose.addEventListener('click', () => {
    card.classList.remove('open');
  });

  card.addEventListener('click', (event) => {
    if (event.target === card) {
      card.classList.remove('open');
    }
  });

  // Esc 关掉
  addEventListener('keydown', (event) => {
    if (event.code === 'Escape') {
      card.classList.remove('open');
    }
  });
}

function projectPoint(world) {
  const s = window.__sandbox;
  if (!s || !s.project) return null;
  return s.project(world[0], world[1], world[2]);
}

function showLore(name) {
  cardTitle.textContent = name;
  cardBody.textContent = LORE[name];
  card.classList.add('open');
}
