// 历史氛围层。
//
// 加历史的氛围：每一天都有具体的氛围、情绪、感觉。
// 这让作品更有分量：不只是「四渡赤水」，而是理解当时的氛围。
//
// 数据来自军事科学院《长征记》第八、九章。

export const ATMOSPHERES = {
  1: {
    atmosphere: '紧张而严肃',
    mood: '红军正在休整，准备下一步的行动',
    feeling: '一种期待和不安的混合',
  },
  15: {
    atmosphere: '激烈而紧张',
    mood: '争论很激烈，大多数人都认为博古和李德错了',
    feeling: '一种变革前的紧张',
  },
  19: {
    atmosphere: '紧张而有序',
    mood: '红军正在集结，准备北渡长江',
    feeling: '一种决心和不确定的混合',
  },
  28: {
    atmosphere: '激烈而残酷',
    mood: '战斗打了一整天，郭勋祺旅比预想的能打',
    feeling: '一种挫折和坚持的混合',
  },
  40: {
    atmosphere: '严肃而认真',
    mood: '讨论下一步往哪走，争论很激烈',
    feeling: '一种迷茫和探索的混合',
  },
  49: {
    atmosphere: '紧张而有序',
    mood: '红军正在渡河，敌军主力还在川南扑空',
    feeling: '一种机智和胜利的混合',
  },
  56: {
    atmosphere: '激烈而紧张',
    mood: '红军正在进攻，娄山关是遵义的门户',
    feeling: '一种决心和勇气的混合',
  },
  59: {
    atmosphere: '兴奋而激动',
    mood: '红军取得了大捷，歼敌两个师又八个团',
    feeling: '一种胜利和自豪的混合',
  },
  75: {
    atmosphere: '紧张而有序',
    mood: '红军正在渡河，继续机动作战',
    feeling: '一种坚持和耐心的混合',
  },
  80: {
    atmosphere: '紧张而有序',
    mood: '红军正在渡河，直逼贵阳',
    feeling: '一种机智和决心的混合',
  },
  98: {
    atmosphere: '紧张而有序',
    mood: '红军正在佯攻，城内一日数惊',
    feeling: '一种机智和胜利的混合',
  },
};

export function getAtmosphere(day) {
  return ATMOSPHERES[day] || null;
}
