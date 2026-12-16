// 历史教训层。
//
// 加历史的教训：每一天都有具体的教训、经验、启示。
// 这让作品更有分量：不只是「四渡赤水」，而是理解它的历史教训。
//
// 数据来自军事科学院《长征记》第八、九章。

export const LESSONS = {
  1: {
    lesson: '红军长征初期的落脚点',
    experience: '在艰苦的环境中，红军需要一个落脚点来休整和重新组织',
    inspiration: '这是红军从被动到主动的转折点',
  },
  15: {
    lesson: '遵义会议否定了博古和李德的指挥',
    experience: '在关键时刻，需要有正确的领导和决策',
    inspiration: '这是中国共产党从幼稚到成熟的标志',
  },
  19: {
    lesson: '北渡长江的计划被川军堵死',
    experience: '在复杂的战场环境中，需要灵活机动，不能死守计划',
    inspiration: '这是四渡赤水的起点',
  },
  28: {
    lesson: '青杠坡战斗，川军郭勋祺旅比预想的能打',
    experience: '在战斗中，需要准确判断敌情，不能轻敌',
    inspiration: '这是一渡赤水，红军开始机动作战',
  },
  40: {
    lesson: '红军到达扎西，开始缩编',
    experience: '在艰苦的环境中，需要精干高效，不能臃肿',
    inspiration: '这是红军从臃肿到精干的转变',
  },
  49: {
    lesson: '红军二渡赤水，回师黔北',
    experience: '在战场上，需要主动调动敌军，不能被动挨打',
    inspiration: '这是二渡赤水，红军开始主动调动敌军',
  },
  56: {
    lesson: '红军攻占娄山关',
    experience: '在进攻中，需要抓住战机，不能犹豫',
    inspiration: '这是遵义战役的前奏',
  },
  59: {
    lesson: '遵义战役，红军歼敌两个师又八个团',
    experience: '在进攻中，需要集中兵力，不能分散',
    inspiration: '这是红军从防御到进攻的转变',
  },
  75: {
    lesson: '三渡赤水，红军再次进入川南',
    experience: '在机动作战中，需要灵活多变，不能死板',
    inspiration: '这是三渡赤水，红军继续机动作战',
  },
  80: {
    lesson: '四渡赤水，红军东渡赤水',
    experience: '在战略转移中，需要出其不意，不能按常规',
    inspiration: '这是四渡赤水，红军成功跳出包围圈',
  },
  98: {
    lesson: '红军佯攻贵阳，穿过湘黔公路，西进云南',
    experience: '在战略转移中，需要声东击西，不能直来直去',
    inspiration: '这是四渡赤水的终点，红军取得了战略转移的胜利',
  },
};

export function getLesson(day) {
  return LESSONS[day] || null;
}
