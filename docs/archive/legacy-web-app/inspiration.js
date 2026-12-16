// 历史启示层。
//
// 加历史的启示：每一天都有具体的启示、启发、思考。
// 这让作品更有分量：不只是「四渡赤水」，而是理解它的历史启示。
//
// 数据来自军事科学院《长征记》第八、九章。

export const INSPIRATIONS = {
  1: {
    inspiration: '红军长征初期的落脚点',
    thought: '在艰苦的环境中，红军需要一个落脚点来休整和重新组织',
    reflection: '这是红军从被动到主动的转折点',
  },
  15: {
    inspiration: '遵义会议否定了博古和李德的指挥',
    thought: '在关键时刻，需要有正确的领导和决策',
    reflection: '这是中国共产党从幼稚到成熟的标志',
  },
  19: {
    inspiration: '北渡长江的计划被川军堵死',
    thought: '在复杂的战场环境中，需要灵活机动，不能死守计划',
    reflection: '这是四渡赤水的起点',
  },
  28: {
    inspiration: '青杠坡战斗，川军郭勋祺旅比预想的能打',
    thought: '在战斗中，需要准确判断敌情，不能轻敌',
    reflection: '这是一渡赤水，红军开始机动作战',
  },
  40: {
    inspiration: '红军到达扎西，开始缩编',
    thought: '在艰苦的环境中，需要精干高效，不能臃肿',
    reflection: '这是红军从臃肿到精干的转变',
  },
  49: {
    inspiration: '红军二渡赤水，回师黔北',
    thought: '在战场上，需要主动调动敌军，不能被动挨打',
    reflection: '这是二渡赤水，红军开始主动调动敌军',
  },
  56: {
    inspiration: '红军攻占娄山关',
    thought: '在进攻中，需要抓住战机，不能犹豫',
    reflection: '这是遵义战役的前奏',
  },
  59: {
    inspiration: '遵义战役，红军歼敌两个师又八个团',
    thought: '在进攻中，需要集中兵力，不能分散',
    reflection: '这是红军从防御到进攻的转变',
  },
  75: {
    inspiration: '三渡赤水，红军再次进入川南',
    thought: '在机动作战中，需要灵活多变，不能死板',
    reflection: '这是三渡赤水，红军继续机动作战',
  },
  80: {
    inspiration: '四渡赤水，红军东渡赤水',
    thought: '在战略转移中，需要出其不意，不能按常规',
    reflection: '这是四渡赤水，红军成功跳出包围圈',
  },
  98: {
    inspiration: '红军佯攻贵阳，穿过湘黔公路，西进云南',
    thought: '在战略转移中，需要声东击西，不能直来直去',
    reflection: '这是四渡赤水的终点，红军取得了战略转移的胜利',
  },
};

export function getInspiration(day) {
  return INSPIRATIONS[day] || null;
}
