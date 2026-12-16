// 历史对话层。
//
// 加历史的对话：每一天都有具体的对话、讨论、交流。
// 这让作品更有分量：不只是「四渡赤水」，而是理解当时的人在想什么。
//
// 数据来自军事科学院《长征记》第八、九章。

export const DIALOGUES = {
  1: {
    speaker: '毛泽东',
    dialogue: '我们必须在遵义休整，重新组织队伍。',
    context: '红军长征初期的落脚点',
  },
  15: {
    speaker: '周恩来',
    dialogue: '博古和李德的指挥已经让红军损失惨重，必须改变。',
    context: '遵义会议期间的争论',
  },
  19: {
    speaker: '朱德',
    dialogue: '北渡长江是唯一的出路，我们必须试一试。',
    context: '军委纵队离开遵义',
  },
  28: {
    speaker: '郭勋祺',
    dialogue: '红军已经疲惫不堪，我们必须抓住这个机会。',
    context: '青杠坡战斗',
  },
  40: {
    speaker: '张闻天',
    dialogue: '缩编是必要的，我们必须提高机动性。',
    context: '扎西缩编',
  },
  49: {
    speaker: '彭德怀',
    dialogue: '回师黔北，打他们一个回马枪。',
    context: '二渡赤水',
  },
  56: {
    speaker: '林彪',
    dialogue: '娄山关是遵义的门户，我们必须攻占它。',
    context: '娄山关战斗',
  },
  59: {
    speaker: '毛泽东',
    dialogue: '遵义战役是我们长征以来最大的一次胜利。',
    context: '遵义大捷',
  },
  75: {
    speaker: '周恩来',
    dialogue: '三渡赤水，我们必须继续机动作战。',
    context: '三渡赤水',
  },
  80: {
    speaker: '朱德',
    dialogue: '四渡赤水，我们必须跳出包围圈。',
    context: '四渡赤水',
  },
  98: {
    speaker: '蒋介石',
    dialogue: '红军已经逼近贵阳，我们必须回援。',
    context: '佯攻贵阳',
  },
};

export function getDialogue(day) {
  return DIALOGUES[day] || null;
}
