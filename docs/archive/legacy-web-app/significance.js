// 历史意义层。
//
// 加历史的意义：每一天都有具体的意义、价值、地位。
// 这让作品更有分量：不只是「四渡赤水」，而是理解它的历史地位。
//
// 数据来自军事科学院《长征记》第八、九章。

export const SIGNIFICANCE = {
  1: {
    military: '红军长征初期的落脚点',
    political: '为遵义会议的召开提供了条件',
    historical: '这是红军从被动到主动的转折点',
  },
  15: {
    military: '毛泽东重新进入决策层，开始指挥四渡赤水',
    political: '中国共产党从幼稚到成熟的标志',
    historical: '这是中国共产党历史上生死攸关的转折点',
  },
  19: {
    military: '红军开始机动作战，摆脱国民党军的包围',
    political: '这是红军从防御到进攻的转变',
    historical: '这是四渡赤水的起点',
  },
  28: {
    military: '红军避免与川军主力决战，保存了实力',
    political: '这是红军机动作战的开始',
    historical: '这是一渡赤水',
  },
  40: {
    military: '缩编为十六个团，提高了机动性',
    political: '这是红军从臃肿到精干的转变',
    historical: '这是红军战斗力的提升',
  },
  49: {
    military: '红军回师黔北，打敌军一个回马枪',
    political: '这是红军主动调动敌军的开始',
    historical: '这是二渡赤水',
  },
  56: {
    military: '红军攻占娄山关，打开了遵义的门户',
    political: '这是遵义战役的前奏',
    historical: '这是红军进攻的开始',
  },
  59: {
    military: '红军歼敌两个师又八个团，士气大振',
    political: '这是红军从防御到进攻的转变',
    historical: '这是长征以来最大的一次歼灭战',
  },
  75: {
    military: '红军再次进入川南，继续机动作战',
    political: '这是红军机动作战的继续',
    historical: '这是三渡赤水',
  },
  80: {
    military: '红军东渡赤水，南渡乌江，直逼贵阳',
    political: '这是红军成功跳出包围圈的关键',
    historical: '这是四渡赤水',
  },
  98: {
    military: '红军穿过湘黔公路，西进云南，成功摆脱国民党军',
    political: '这是红军战略转移的胜利',
    historical: '这是四渡赤水的终点',
  },
};

export function getSignificance(day) {
  return SIGNIFICANCE[day] || null;
}
