// 历史评价层。
//
// 加历史的评价：每一天都有具体的评价、影响、意义。
// 这让作品更有分量：不只是「四渡赤水」，而是理解它的历史地位。
//
// 数据来自军事科学院《长征记》第八、九章。

export const EVALUATIONS = {
  1: {
    evaluation: '红军长征初期的落脚点',
    impact: '为遵义会议的召开提供了条件',
    significance: '这是红军从被动到主动的转折点',
  },
  15: {
    evaluation: '中国共产党历史上生死攸关的转折点',
    impact: '毛泽东重新进入决策层，开始指挥四渡赤水',
    significance: '这是中国共产党从幼稚到成熟的标志',
  },
  19: {
    evaluation: '四渡赤水的起点',
    impact: '红军开始机动作战，摆脱国民党军的包围',
    significance: '这是红军从防御到进攻的转变',
  },
  28: {
    evaluation: '一渡赤水',
    impact: '红军避免与川军主力决战，保存了实力',
    significance: '这是红军机动作战的开始',
  },
  40: {
    evaluation: '红军从臃肿到精干的转变',
    impact: '缩编为十六个团，提高了机动性',
    significance: '这是红军战斗力的提升',
  },
  49: {
    evaluation: '二渡赤水',
    impact: '红军回师黔北，打敌军一个回马枪',
    significance: '这是红军主动调动敌军的开始',
  },
  56: {
    evaluation: '遵义战役的前奏',
    impact: '红军攻占娄山关，打开了遵义的门户',
    significance: '这是红军进攻的开始',
  },
  59: {
    evaluation: '长征以来最大的一次歼灭战',
    impact: '红军歼敌两个师又八个团，士气大振',
    significance: '这是红军从防御到进攻的转变',
  },
  75: {
    evaluation: '三渡赤水',
    impact: '红军再次进入川南，继续机动作战',
    significance: '这是红军机动作战的继续',
  },
  80: {
    evaluation: '四渡赤水',
    impact: '红军东渡赤水，南渡乌江，直逼贵阳',
    significance: '这是红军成功跳出包围圈的关键',
  },
  98: {
    evaluation: '四渡赤水的终点',
    impact: '红军穿过湘黔公路，西进云南，成功摆脱国民党军',
    significance: '这是红军战略转移的胜利',
  },
};

export function getEvaluation(day) {
  return EVALUATIONS[day] || null;
}
