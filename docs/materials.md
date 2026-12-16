<!--AIGC: {"Label":"1","ContentProducer":"Alice-Miyang","ProduceID":"alice-doc-20261216015334-4de936e0","ReservedCode1":"null","ContentPropagator":"Alice-Miyang","PropagateID":"alice-doc-20261216015334-4de936e0","ReservedCode2":"null"}-->
（人工智能生成）

# 外部材料索引

crina 点名看过的材料，以及它们对 mil.tt2.li 意味着什么。读完一个就记一个，不要只凭记忆。

## 1. 观猹 23387 · 微缩明信片「山野来信・微缩邮局」

- 链接：https://watcha.cn/discuss/23387
- 作者：铁柱AGI，2026-12-15
- 原文摘录：
  > 拿 GPT-6.3 Astra 做了一套互动微缩明信片网站「山野来信・微缩邮局」，现在 32 张都能直接打开走进去看：https://post.tiezhu.dev/
  > 整套明信片用 Canvas、WebGL 移轴景深和 Web Audio 实时合成声景搭出来的，点进去之后右侧可以随时切换起风、落雨、入夜和移轴开关。每张画卷都有一条三站式的互动旅程，走到终点会在集章册里盖一枚邮戳，也能直接导出单文件离线 HTML，或者在浏览器里录制带音效的旅程视频。
  > 我也把这套制作能力打包开源成了一个 Agent Skill：https://github.com/RongleCat/miniature-atlas
- 可借鉴的点：能走进去的微缩明信片、右侧切换（起风/落雨/入夜/移轴）、三站式互动旅程、终点集章邮戳、集章册、导出单文件离线 HTML、浏览器内录带音效的视频
- **我们的欠账**：mil.tt2.li 目前只有右上角四枚渡口章（`#stamps`），没有明信片玩法
- crina 要求：把这种创新形式融入我们的东西里

## 2. 134 份 DESIGN.md · awesome-design-md

- 链接：https://mp.weixin.qq.com/s/la2seHHFhbPCxqRaii9qIA
- 来源：GitHub每日推文，2026-12-14 11:30
- 核心：把 Stripe、Linear、Vercel、Notion、Anthropic、Character.AI、DeepSeek、ElevenLabs 等真实网站的设计系统写成一份 `DESIGN.md`，放项目根目录让 AI 代理读。134 份，MIT
- 格式（Stitch DESIGN.md，9 个板块）：
  1. Visual Theme & Atmosphere
  2. Color Palette & Roles（语义名 + hex + 功能角色）
  3. Typography Rules（字体家族、完整层级表）
  4. Component Stylings（按钮、卡片、输入框、导航及状态）
  5. Layout Principles（间距刻度、网格、留白哲学）
  6. Depth & Elevation（阴影系统、表面层级）
  7. Do's and Don'ts
  8. Responsive Behavior（断点、触控目标、折叠策略）
  9. Agent Prompt Guide（快速色值参考、现成提示词）
- 与 AGENTS.md 的分工：AGENTS.md 管「怎么构建」，DESIGN.md 管「长什么样、什么感觉」
- **我们的欠账**：根目录没有 DESIGN.md；现有设计规范散在 docs/design-taste.md 的聊天式条目里
- crina 原话：「请你发动所有脑筋想想看？我们的 mil.tt2.li 到底要做什么样的动线，什么样的风格，才能让点击进去打分的老师明白这是什么，立意点是什么，亮点是什么，如何利用他的注意力？」
- crina 批评（2026-12-16 09:23）：「你做的实在是太 Simple 了！内容量实在太少！高光不明！字看都看不清！至少重点应该用不同的 ** ** 或者更大的字吧？内容量至少扩充到十倍！满分 10 分这个最多 0.5 分！」

## 3. 待读

- 观猹 23387 的评论区（登录后才能看，目前只取到 729 字正文）
- https://post.tiezhu.dev/ 的实际页面长相（未打开）
- https://github.com/RongleCat/miniature-atlas 的创作指引（未读）

## 3. 知乎直答 · 「特别震惊瘫坐的网页游戏」搜索（2026-12-16 15:13 点名）

- 链接：https://zhida.zhihu.com/search/3769425974438279216
- 原文存档：`C:\lm\refs_1216\zhida.txt`、`watcha.txt`
- 搜到的作品（Astra 时代网页游戏标杆）：Aftershock（城市物理破坏）、Saltline · Abyssal Garden（1.4MB 单 HTML，Three.js 内联，PCG 生成）、艾泽拉斯战线（72 小时、36 代自进化）、BLACK RAIN: Requiem、赤枫山道、蹦蹦伞、Emberfall: The Hollow Below；开源库 github.com/momozi1996/awesome-gpt-6.3-astra-games
- 观猹 ai-search 那篇给的实操三条：
  1. 学「非许愿式迭代」——指出哪不对，它自己修
  2. 学「给参考」而不是「给描述」
  3. 学「自动化验收」——让模型自己截图检查自己
- 这篇文章的最后一句：「画面已经快成基准线了……真正抄不走的是『知道什么好玩、什么动人』」

## 4. 我们据此实装的改动（v93–v96）

- 面板从黑底玻璃改成**纸卡**（和明信片同一套米黄纸色），搁在左下
- 剧本从 4 幕扩到 8 幕（遵义会议 → 一渡 → 扎西 → 二渡/娄山关 → 三渡 → 四渡 → 南渡乌江 → 贵阳城下）
- 每个选项加 `outcome` 后果预告（选项卡片下的一行「→ …」）
- 聚光灯：radial gradient 压暗 focus 周边 + 暖光圈边；`steerFocus()` 伺服把 focus 投到右上空场
- 选项从纵向列表改为两列网格卡片；`#scrim` 左黑压条去掉

