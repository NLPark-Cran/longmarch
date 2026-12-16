// 历史心理层。
//
// 加历史的心理：每一天都有具体的心理、心态、思想。
// 这让作品更有分量：不只是「四渡赤水」，而是理解当时的心理。
//
// 数据来自军事科学院《长征记》第八、九章。

export const PSYCHOLOGY = {
  1: {
    psychology: '期待和不安',
    mentality: '红军正在休整，准备下一步的行动',
    thinking: '一种期待和不安的混合',
  },
  15: {
    psychology: '紧张和变革',
    mentality: '争论很激烈，大多数人都认为博古和李德错了',
    thinking: '一种变革前的紧张',
  },
  19: {
    psychology: '决心和不确定',
    mentality: '红军正在集结，准备北渡长江',
    thinking: '一种决心和不确定的混合',
  },
  28: {
    psychology: '挫折和坚持',
    mentality: '战斗打了一整天，郭勋祺旅比预想的能打',
    thinking: '一种挫折和坚持的混合',
  },
  40: {
    psychology: '迷茫和探索',
    mentality: '讨论下一步往哪走，争论很激烈',
    thinking: '一种迷茫和探索的混合',
  },
  49: {
    psychology: '机智和胜利',
    mentality: '红军正在渡河，敌军主力还在川南扑空',
    thinking: '一种机智和胜利的混合',
  },
  56: {
    psychology: '决心和勇气',
    mentality: '红军正在进攻，娄山关是遵义的门户',
    thinking: '一种决心和勇气的混合',
  },
  59: {
    psychology: '胜利和自豪',
    mentality: '红军取得了大捷，歼敌两个师又八个团',
    thinking: '一种胜利和自豪的混合',
  },
  75: {
    psychology: '坚持和耐心',
    mentality: '红军正在渡河，继续机动作战',
    thinking: '一种坚持和耐心的混合',
  },
  80: {
    psychology: '机智和决心',
    mentality: '红军正在渡河，直逼贵阳',
    thinking: '一种机智和决心的混合',
  },
  98: {
    psychology: '机智和胜利',
    mentality: '红军正在佯攻，城内一日数惊',
    thinking: '一种机智和胜利的混合',
  },
};

export function getPsychology(day) {
  return PSYCHOLOGY[day] || null;
}
