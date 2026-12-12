// 历史影响层。
//
// 加历史的影响：每一天都有具体的影响、意义、后果。
// 这让作品更有分量：不只是「四渡赤水」，而是理解它的历史影响。
//
// 数据来自军事科学院《长征记》第八、九章。

export const IMPACTS = {
  1: {
    immediate: '红军进入遵义城，开始休整',
    shortTerm: '为遵义会议的召开提供了条件',
    longTerm: '这是红军从被动到主动的转折点',
  },
  15: {
    immediate: '遵义会议召开，博古和李德的军事指挥被否定',
    shortTerm: '毛泽东重新进入决策层，开始指挥四渡赤水',
    longTerm: '这是中国共产党从幼稚到成熟的标志',
  },
  19: {
    immediate: '军委纵队离开遵义，准备北渡长江',
    shortTerm: '红军开始机动作战，摆脱国民党军的包围',
    longTerm: '这是四渡赤水的起点',
  },
  28: {
    immediate: '青杠坡战斗，川军郭勋祺旅比预想的能打',
    shortTerm: '红军决定撤出战斗，西渡赤水',
    longTerm: '这是一渡赤水，红军开始机动作战',
  },
  40: {
    immediate: '红军到达扎西，开始缩编',
    shortTerm: '缩编为十六个团，提高了机动性',
    longTerm: '这是红军从臃肿到精干的转变',
  },
  49: {
    immediate: '红军二渡赤水，回师黔北',
    shortTerm: '打敌军一个回马枪，红军士气大振',
    longTerm: '这是二渡赤水，红军开始主动调动敌军',
  },
  56: {
    immediate: '红军攻占娄山关',
    shortTerm: '打开了遵义的门户，为遵义战役创造了条件',
    longTerm: '这是遵义战役的前奏',
  },
  59: {
    immediate: '遵义战役，红军歼敌两个师又八个团',
    shortTerm: '这是长征以来最大的一次歼灭战，红军士气大振',
    longTerm: '这是红军从防御到进攻的转变',
  },
  75: {
    immediate: '三渡赤水，红军再次进入川南',
    shortTerm: '红军继续机动作战，摆脱国民党军的包围',
    longTerm: '这是三渡赤水，红军继续机动作战',
  },
  80: {
    immediate: '四渡赤水，红军东渡赤水',
    shortTerm: '红军南渡乌江，直逼贵阳',
    longTerm: '这是四渡赤水，红军成功跳出包围圈',
  },
  98: {
    immediate: '红军佯攻贵阳，穿过湘黔公路，西进云南',
    shortTerm: '红军成功摆脱国民党军，取得了战略转移的胜利',
    longTerm: '这是四渡赤水的终点，红军取得了战略转移的胜利',
  },
};

export function getImpact(day) {
  return IMPACTS[day] || null;
}
