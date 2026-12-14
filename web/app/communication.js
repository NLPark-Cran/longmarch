// 历史通信层。
//
// 加历史的通信：每一天都有具体的通信背景、通信环境、通信影响。
// 这让作品更有分量：不只是「四渡赤水」，而是理解当时的通信。
//
// 数据来自军事科学院《长征记》第八、九章。

export const COMMUNICATION = {
  1: {
    background: '遵义位于贵州北部，有电报局，通信较便利',
    environment: '遵义成为红军的临时落脚点，为遵义会议的召开提供了条件',
    impact: '这是红军从被动到主动的转折点',
  },
  15: {
    background: '遵义位于贵州北部，有电报局，通信较便利',
    environment: '遵义会议否定了博古和李德的指挥，毛泽东重新进入决策层',
    impact: '这是中国共产党从幼稚到成熟的标志',
  },
  19: {
    background: '遵义位于贵州北部，有电报局，通信较便利',
    environment: '军委纵队离开遵义，准备北渡长江',
    impact: '这是四渡赤水的起点',
  },
  28: {
    background: '青杠坡位于贵州习水，有邮局，通信不便',
    environment: '红军决定撤出战斗，西渡赤水，避免与川军主力决战',
    impact: '这是一渡赤水，红军开始机动作战',
  },
  40: {
    background: '扎西位于云南北部，有邮局，通信不便',
    environment: '缩编为十六个团，提高了机动性',
    impact: '这是红军从臃肿到精干的转变',
  },
  49: {
    background: '太平渡位于贵州习水，有邮局，通信不便',
    environment: '红军二渡赤水，回师黔北，打敌军一个回马枪',
    impact: '这是二渡赤水，红军开始主动调动敌军',
  },
  56: {
    background: '娄山关位于贵州遵义，有邮局，通信不便',
    environment: '红军攻占娄山关，打开了遵义的门户',
    impact: '这是遵义战役的前奏',
  },
  59: {
    background: '遵义位于贵州北部，有电报局，通信较便利',
    environment: '这是长征以来最大的一次歼灭战，红军士气大振',
    impact: '这是红军从防御到进攻的转变',
  },
  75: {
    background: '茅台位于贵州仁怀，有邮局，通信不便',
    environment: '三渡赤水，红军再次进入川南',
    impact: '这是三渡赤水，红军继续机动作战',
  },
  80: {
    background: '太平渡位于贵州习水，有邮局，通信不便',
    environment: '四渡赤水，红军东渡赤水，南渡乌江，直逼贵阳',
    impact: '这是四渡赤水，红军成功跳出包围圈',
  },
  98: {
    background: '贵阳位于贵州中部，有电报局，通信较便利',
    environment: '红军穿过湘黔公路，西进云南，成功摆脱国民党军',
    impact: '这是四渡赤水的终点，红军取得了战略转移的胜利',
  },
};

export function getCommunication(day) {
  return COMMUNICATION[day] || null;
}
