// 历史情绪层。
//
// 加历史的情绪：每一天都有具体的情绪、感觉、心理。
// 这让作品更有分量：不只是「四渡赤水」，而是理解当时的情绪。
//
// 数据来自军事科学院《长征记》第八、九章。

export const EMOTIONS = {
  1: {
    emotion: '期待和不安',
    feeling: '红军正在休整，准备下一步的行动',
    psychology: '一种期待和不安的混合',
  },
  15: {
    emotion: '紧张和变革',
    feeling: '争论很激烈，大多数人都认为博古和李德错了',
    psychology: '一种变革前的紧张',
  },
  19: {
    emotion: '决心和不确定',
    feeling: '红军正在集结，准备北渡长江',
    psychology: '一种决心和不确定的混合',
  },
  28: {
    emotion: '挫折和坚持',
    feeling: '战斗打了一整天，郭勋祺旅比预想的能打',
    psychology: '一种挫折和坚持的混合',
  },
  40: {
    emotion: '迷茫和探索',
    feeling: '讨论下一步往哪走，争论很激烈',
    psychology: '一种迷茫和探索的混合',
  },
  49: {
    emotion: '机智和胜利',
    feeling: '红军正在渡河，敌军主力还在川南扑空',
    psychology: '一种机智和胜利的混合',
  },
  56: {
    emotion: '决心和勇气',
    feeling: '红军正在进攻，娄山关是遵义的门户',
    psychology: '一种决心和勇气的混合',
  },
  59: {
    emotion: '胜利和自豪',
    feeling: '红军取得了大捷，歼敌两个师又八个团',
    psychology: '一种胜利和自豪的混合',
  },
  75: {
    emotion: '坚持和耐心',
    feeling: '红军正在渡河，继续机动作战',
    psychology: '一种坚持和耐心的混合',
  },
  80: {
    emotion: '机智和决心',
    feeling: '红军正在渡河，直逼贵阳',
    psychology: '一种机智和决心的混合',
  },
  98: {
    emotion: '机智和胜利',
    feeling: '红军正在佯攻，城内一日数惊',
    psychology: '一种机智和胜利的混合',
  },
};

export function getEmotion(day) {
  return EMOTIONS[day] || null;
}
