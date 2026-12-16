<!--AIGC: {"Label":"1","ContentProducer":"Alice-Miyang","ProduceID":"alice-doc-20261216020136-abb477e6","ReservedCode1":"null","ContentPropagator":"Alice-Miyang","PropagateID":"alice-doc-20261216020136-abb477e6","ReservedCode2":"null"}-->
（人工智能生成）

# DESIGN.md · 四渡赤水 mil.tt2.li

> 这份文件按 awesome-design-md 的 Stitch DESIGN.md 九板块格式写。设计代理改界面之前先读它。
> 它管「长什么样、什么感觉」；[AGENTS.md](AGENTS.md) 管「怎么构建」。
> 2026-12-16 定稿，依据 crina 的三条反馈：内容量太少、高光不明、字看不清。

## 1. Visual Theme & Atmosphere

**一句话**：夜里的作战沙盘。深墨底，真实地形是主体，文字是压在沙盘上的一张纸质作战简报。

- 支撑方向：1 号「四渡赤水沙盘推演」的夜战气质，非旅游宣传片
- 密度：信息密度高，一屏能读 300 字以上；不做「每屏一句话」的极简
- 哲学：**地形负责震撼，文字负责判断。** 面板和按钮全部退后，把丰富留给地形与史料
- 三个不许：不许渐变光晕、不许粒子堆砌、不许发光描边

## 2. Color Palette & Roles

| 语义名 | 值 | 角色 |
|---|---|---|
| `--bg-void` | `#04070a` | 画布底、`#cover` 背景 |
| `--ink` | `#efe8db` | 标题、最大字号的重点句 |
| `--ink-body` | `#ddd5c5` | 正文（从旧值 `#c3bbab` 提亮一档） |
| `--ink-dim` | `#a69e8f` | 次要信息、eyebrow 以外的说明 |
| `--ink-faint` | `#857e70` | 只用于进度、脚注（从 `#6d675c` 提亮，旧值对比度不足） |
| `--blood` | `#c14a2c` | 朱红：渡口、选项 hover、章、eyebrow |
| `--blood-bright` | `#e8633d` | 高光朱红：选中态、强调字 |
| `--gold` | `#d8b36a` | 引文、数字高亮（新增） |
| `--rule` | `rgba(214,204,186,0.14)` | 分割线 |
| `--panel` | `rgba(8,12,14,0.62)` | 面板底 |

**对比度硬线**：正文 `--ink-body` 对 `--bg-void` 必须 ≥ 12:1；小字 `--ink-faint` 对背景 ≥ 4.5:1。
文字落在地形上时必须带 `text-shadow: 0 1px 12px rgba(0,0,0,.8)`，面板底色 ≥ 0.62 不透明度。

**强调色只用两处**：`--blood` 给渡口和交互，`--gold` 给数字和引文。其他地方一律不用彩色。

## 3. Typography Rules

**字体**：`"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif`。不用衬线，不用斜体。
`html lang="zh-Hans"`，`line-break: strict`，正文 `text-wrap: pretty`，标题 `text-wrap: balance`。

**字号层级（22 起，五级，不许再多）**：

| 角色 | 字号 | 字重 | 行高 | 用途 |
|---|---|---|---|---|
| Display | 68px | 700 | 1.15 | 封面 h1，字距 0.04em |
| H2 | 30px | 700 | 1.3 | 落点页标题、明信片标题 |
| Lead | 19px | 700 | 1.45 | 面板场景标题（原 22 → 19 之外再加一档，取名 Scene） |
| Body | 16px | 400 | 1.75 | 面板正文（原 15） |
| Small | 12px | 500 | 1.4 | eyebrow、进度、脚注 |

**高光的做法**（crina 点名「至少重点应该用不同的 ** ** 或者更大的字吧」）：
- 面板正文里允许内联强调：`<strong>` 渲染为 `font-weight: 700; color: var(--ink)`；
  `<mark>` 渲染为 `background: linear-gradient(...)` 不用，改用 `color: var(--gold); font-weight: 700`
- 每幕正文**至少一处** 700 字重的高光句，不能整段 400 灰字
- 数字（日期、兵力、里程）用 `font-variant-numeric: tabular-nums; color: var(--gold); font-weight: 700`
- 禁止整句话整段加粗；一次最多强调 6 个字

**字距**：正文、小字 0；封面 h1 0.04em 只此一处。字重只用 400 / 500 / 700。

## 4. Component Stylings

- **按钮 `.choice`**：底 `rgba(10,14,17,.42)`，边框 `rgba(214,204,186,.14)`，14px，行高 1.6，
  padding 10 14；hover：边框 `--blood .72`，底 `rgba(30,18,14,.72)`，字 `--ink`
  - 已选 `.picked`：边框 `--blood .85`，底 `rgba(40,20,14,.72)`
  - 未选 `.dim`：opacity .28
  - 下一幕 `.next`：边框 `--blood .55`，字 `#f0d6b8`，text-align center，**不加句号**
- **面板 `#play`**：左 56 下 56，宽 520，最大高 `calc(100vh - 120px)`，overflow-y auto，滚动条 4px
  - eyebrow：12px 500 `--blood`，格式「一渡 · 1935 年 1 月 29 日 · 土城 → 元厚」
  - 进度 `#play-progress`：12px，`--ink-faint`，tabular-nums，右下「1 / 4」
- **渡口章 `#stamps`**：28×28，1px 边框 `rgba(214,204,186,.18)`，未点亮 `rgba(214,204,186,.28)`，
  点亮 = 底 `--blood`、字 `#f8efe2`，圆角 2
- **明信片卡（做的时候照此）**：正面 4:3，纸底色 `#efe8db` 之上压朱红印章，卡片底边留 6px 暗线；
  hover 抬 2px、阴影 `0 12px 32px rgba(0,0,0,.45)`；每张右上角写「第 N 渡」小字，禁止图标
- **落点页 `#landing`**：宽 640 居中，数字区 `.figures` 三组，30px 700 tabular-nums

## 5. Layout Principles

- 间距刻度：4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 56，只许用这些值
- 面板宽 520（左栏）+ 留白 56 + 右栏地形约 1200（1920 视口）
- 一屏一个视觉重心：剧本面板在读场景时是重心；落点页数字是重心
- 每段只讲一件事，段落间距 10px，段内行高 1.75

## 6. Depth & Elevation

| 层 | z-index | 用途 |
|---|---|---|
| canvas #gl | 0 | 地形 WebGL2 |
| canvas #overlay | 1 | 2D 画布：河道、行军带、地名、渡口章 |
| #scrim | 10 | 四向渐变压暗 |
| #masthead / #stamps | 20 | 左上标题 / 右上章 |
| #play | 25 | 剧本面板 |
| #cover | 40 | 封面 |
| #landing | 50 | 落点页 |
| #loader | 90 | 加载 |
| #fail | 100 | WebGL2 不可用 |

- 面板不需要 box-shadow，靠 scrim 与面板底拉开；只有明信片卡抬起来时有阴影
- 无毛玻璃以外的效果层；`backdrop-filter: blur(8px)` 只给 `.choice`

## 7. Do's and Don'ts

**Do**
- 用字重 + 字号 + `--gold` 数字拉出高光
- 每幕正文 ≥ 150 字，至少一个 700 字重高光句
- 文案是人话：「军委在讨论。你手上是两个还能打的团。」
- 数字带来源口径；没核实的标「待确认」
- 触屏 44px 目标；`prefers-reduced-motion` 时关动画

**Don't**
- 不用渐变光晕、粒子、脉冲（渡口呼吸脉冲算违例）
- 不用「史诗」「壮举」「永垂不朽」
- 不用大写英文、装饰性英文小字、角标、序号
- 不用「先说结论：」「三个坑…」这类小标题架子
- 按钮、标签尾不加句号
- 不许把 400 灰字当正文主力，不许把小字压到 12px 以下

## 8. Responsive Behavior

- 断点 900px：masthead 20/22，stamps 18/22，面板左右 22 贴边，封面 h1 42px
- 触控：拖动画布转视角，双指缩放；按钮最小高 44
- 移动端不隐藏任何文字信息；面板可滚

## 9. Agent Prompt Guide

改界面前读这份文件，然后按下面的话对整个页面生效：

> 「按 DESIGN.md 的颜色、字号五级、间距刻度改。重点是拉开高光：每幕正文至少一处 700 字重或 `--gold` 的关键句，正文提到 16px，小字提到 `--ink-faint`。不许加渐变、发光、粒子。」

快速色值：底 `#04070a` · 字 `#efe8db` / `#ddd5c5` / `#a69e8f` / `#857e70` · 朱 `#c14a2c` / `#e8633d` · 金 `#d8b36a` · 线 `rgba(214,204,186,.14)`
