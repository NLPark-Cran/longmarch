// 历史背景层。
//
// 加历史的背景：每一天都有具体的背景、影响、意义。
// 这让作品更有分量：不只是「四渡赤水」，而是理解它在长征中的位置。
//
// 数据来自军事科学院《长征记》第八、九章。

export const HISTORICAL_BACKGROUND = {
  1: {
    background: '红军长征初期，从江西出发，经过湘江战役，损失惨重',
    impact: '遵义成为红军的临时落脚点，为遵义会议的召开提供了条件',
    significance: '这是红军从被动到主动的转折点',
  },
  15: {
    background: '博古和李德的军事指挥已经让红军损失惨重，从八万人打到三万人',
    impact: '遵义会议否定了博古和李德的指挥，毛泽东重新进入决策层',
    significance: '这是中国共产党历史上生死攸关的转折点',
  },
  19: {
    background: '遵义会议后，红军需要摆脱国民党军的包围',
    impact: '北渡长江的计划被川军堵死，红军被迫改变方向',
    significance: '这是四渡赤水的起点',
  },
  28: {
    background: '青杠坡战斗，川军郭勋祺旅比预想的能打',
    impact: '红军决定撤出战斗，西渡赤水，避免与川军主力决战',
    significance: '这是一渡赤水，红军开始机动作战',
  },
  40: {
    background: '红军到达扎西，需要休整和缩编',
    impact: '缩编为十六个团，提高了机动性',
    significance: '这是红军从臃肿到精干的转变',
  },
  49: {
    background: '川军主力在川南，黔北空虚',
    impact: '红军二渡赤水，回师黔北，打敌军一个回马枪',
    significance: '这是二渡赤水，红军开始主动调动敌军',
  },
  56: {
    background: '娄山关是黔北的门户，战略位置重要',
    impact: '红军攻占娄山关，打开了遵义的门户',
    significance: '这是遵义战役的前奏',
  },
  59: {
    background: '遵义战役，红军歼敌两个师又八个团',
    impact: '这是长征以来最大的一次歼灭战，红军士气大振',
    significance: '这是红军从防御到进攻的转变',
  },
  75: {
    background: '红军需要摆脱国民党军的包围',
    impact: '三渡赤水，红军再次进入川南',
    significance: '这是三渡赤水，红军继续机动作战',
  },
  80: {
    background: '红军需要跳出国民党军的包围圈',
    impact: '四渡赤水，红军东渡赤水，南渡乌江，直逼贵阳',
    significance: '这是四渡赤水，红军成功跳出包围圈',
  },
  98: {
    background: '红军佯攻贵阳，调动滇军回援',
    impact: '红军穿过湘黔公路，西进云南，成功摆脱国民党军',
    significance: '这是四渡赤水的终点，红军取得了战略转移的胜利',
  },
};

export function getHistoricalBackground(day) {
  return HISTORICAL_BACKGROUND[day] || null;
}
