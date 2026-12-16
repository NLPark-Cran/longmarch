// 多结局层。
//
// 根据玩家的选择，给不同的结局评价。
// 这让「走完长征」不再是唯一的结局，而是有多种可能。
//
// 设计原则：
// - 兵力保存得越多越好，但这不是唯一标准
// - 士气高的队伍走得更远
// - 补给耗尽会直接影响结局
// - 选了错误方向会有额外代价

import { getResources } from './resources.js?v=1';

// 结局类型。按兵力、士气、补给的组合给。
export const ENDINGS = {
  triumph: {
    title: '完整的队伍',
    text: '你带着几乎完整的队伍走了出来。兵力保存超过七成，士气高昂，补给充足。这是一次教科书式的战略转移，你做的每一个判断都经得起检验。',
    condition: (r) => r.troops > 56000 && r.morale > 70 && r.supply > 50,
  },
  survival: {
    title: '主力保住了',
    text: '损失不小，但主力保住了。兵力保存超过五成，士气尚可。历史上，红军正是这样走出了包围圈。你做的判断有对有错，但总体上是对的。',
    condition: (r) => r.troops > 40000 && r.morale > 50,
  },
  pyrrhic: {
    title: '惨胜',
    text: '伤亡过半，但你把队伍带出来了。兵力保存不足五成，士气低落。长征本来就是一场惨胜，你体会到了其中的代价。',
    condition: (r) => r.troops > 24000,
  },
  collapse: {
    title: '几乎打光',
    text: '队伍几乎打光了。兵力保存不足三成，士气崩溃，补给耗尽。历史上，红军在某些阶段确实到了这样的境地。你做了太多错误的判断。',
    condition: () => true,  // 默认结局
  },
};

export function getEnding() {
  const resources = getResources();

  for (const [key, ending] of Object.entries(ENDINGS)) {
    if (ending.condition(resources)) {
      return { key, ...ending };
    }
  }

  return ENDINGS.collapse;
}
