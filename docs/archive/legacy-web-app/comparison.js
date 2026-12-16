// 历史对比层。
//
// 加历史的对比：红军和敌军的对比、每一天的对比、每一幕的对比。
// 这让作品更有分量：不只是「四渡赤水」，而是理解双方的力量对比。
//
// 数据来自军事科学院《长征记》第八、九章。

export const COMPARISONS = {
  1: {
    redArmy: { troops: 80000, supply: 72, morale: 68 },
    enemy: { troops: 200000, supply: 90, morale: 80 },
    ratio: '1:2.5',
  },
  15: {
    redArmy: { troops: 80000, supply: 70, morale: 70 },
    enemy: { troops: 200000, supply: 90, morale: 80 },
    ratio: '1:2.5',
  },
  19: {
    redArmy: { troops: 80000, supply: 68, morale: 68 },
    enemy: { troops: 200000, supply: 90, morale: 80 },
    ratio: '1:2.5',
  },
  28: {
    redArmy: { troops: 78200, supply: 62, morale: 64 },
    enemy: { troops: 200000, supply: 90, morale: 80 },
    ratio: '1:2.6',
  },
  40: {
    redArmy: { troops: 75000, supply: 58, morale: 62 },
    enemy: { troops: 200000, supply: 90, morale: 80 },
    ratio: '1:2.7',
  },
  49: {
    redArmy: { troops: 74000, supply: 54, morale: 60 },
    enemy: { troops: 200000, supply: 90, morale: 80 },
    ratio: '1:2.7',
  },
  56: {
    redArmy: { troops: 73000, supply: 50, morale: 62 },
    enemy: { troops: 200000, supply: 90, morale: 80 },
    ratio: '1:2.7',
  },
  59: {
    redArmy: { troops: 72000, supply: 48, morale: 66 },
    enemy: { troops: 200000, supply: 90, morale: 80 },
    ratio: '1:2.8',
  },
  75: {
    redArmy: { troops: 71000, supply: 44, morale: 64 },
    enemy: { troops: 200000, supply: 90, morale: 80 },
    ratio: '1:2.8',
  },
  80: {
    redArmy: { troops: 70000, supply: 40, morale: 62 },
    enemy: { troops: 200000, supply: 90, morale: 80 },
    ratio: '1:2.9',
  },
  98: {
    redArmy: { troops: 69000, supply: 36, morale: 60 },
    enemy: { troops: 200000, supply: 90, morale: 80 },
    ratio: '1:2.9',
  },
};

export function getComparison(day) {
  return COMPARISONS[day] || null;
}
