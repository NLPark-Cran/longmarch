<!--AIGC: {"Label":"1","ContentProducer":"Alice-Miyang","ProduceID":"alice-doc-20261216015315-0b495b18","ReservedCode1":"null","ContentPropagator":"Alice-Miyang","PropagateID":"alice-doc-20261216015315-0b495b18","ReservedCode2":"null"}-->
（人工智能生成）

> **读我之前**：无，这是仓库根
> **我管**：仓库级约定、目录地图、从哪开始
> **相关的**：[docs/INDEX.md](docs/INDEX.md) 文档分工 · [docs/STATE.md](docs/STATE.md) 当前进度 · [DESIGN.md](DESIGN.md) 设计系统

# longmarch

四渡赤水的三维沙盘。真实地形上还原 1935 年 1 月至 4 月的行军过程，按天推进。

部署在 <https://mil.tt2.li/>。

## 从哪开始

1. [docs/STATE.md](docs/STATE.md)：此刻做到哪一步、下一步是什么
2. [docs/INDEX.md](docs/INDEX.md)：文档分工表，按需取用
3. 需要历史细节看 [docs/20-content.md](docs/20-content.md)
4. 要改界面先看 [DESIGN.md](DESIGN.md) 和 [docs/design-taste.md](docs/design-taste.md)

每个文档开头三行写着「读我之前 / 我管 / 相关的」。看这三行就能决定要不要读正文。

## 目录地图

```
AGENTS.md            你在这里
DESIGN.md            设计系统：色值、字号、层级、Do's and Don'ts
web/
  index.html         页面
  app/main.js        渲染主循环、相机、标注
  app/shaders.js     GLSL
  app/mat.js         4x4 矩阵
  app/history.js     史实数据
  app/script.js      剧本：四幕、选项、揭晓
  app/play.js        剧本推进器
  app/journey.js     行进层
  app/days.js        时间轴 26 个节点数据
  app/timeline.js    底部 99 天时间轴条
  app/play.css       界面样式
  postcards.html     微缩明信片页（四张水彩卡 + 三站旅程 + 集章册）
  postcards/         四张水彩明信片图 01-04.jpg
  march.html         长征全景（43 站 · 瑞金 → 吴起镇）
  zhejiang.html      浙江人（钱壮飞、张琴秋、江南红村、南湖）
  today.html         今天的长征路（1935 ↔ 2026 古今双时间轴）
  data/              烘焙好的地形贴图 + relief.json + march-relief.jpg + march-waypoints.json
  data/source/       源高程（不进 git，用 tools/fetch_terrain.py 重抓）
tools/
  fetch_terrain.py   抓源高程
  bake_relief.py     烤高程图和法线图
  serve.py           本地预览，禁缓存
  analyze_luma.py    量截图亮度，判断是否欠曝
  ego/shot.mjs       截一张图并读回页面状态
deploy/
  mil.tt2.li.conf    nginx 站点配置
docs/
  INDEX.md           docs 层索引
  STATE.md           当前进度
  10-architecture.md 技术选型
  20-content.md      史实台账与日期依据
  30-design.md       视觉与交互
  40-build.md        构建、已知坑
  50-deploy.md       部署
  60-ops.md          运维、凭据
  70-agents.md       Agent 分工
  80-workflow.md     从需求到上线
  materials.md       外部材料（watcha 23387 明信片、DESIGN.md 等）索引
  archive/legacy-web-app/  早期 61 个实验模块(不再加载,只留档)
  log/               过程记录，按天
  evidence/          截图证据
```

## 代码的规矩

- 不写防御性兜底。字段命名按项目约定，只留一种写法
- 不留玄学补丁。要加就写清为什么
- 能一行原生解决的不写两行
- 命名有业务感，不追求对称
- 界面上任何元素有 10% 概率没用就不出现
- **网页当前是四幕剧本版**：`script.js` 只有 4 幕（一渡到四渡），`play.js` 只认 `SCRIPT`。
  `web/app/` 现在只放线上用的 10 个文件；早期 61 个实验模块（explore/resources/audio 等）已移到 `docs/archive/legacy-web-app/`
- **界面要有层级**：重点用字重、字号、颜色拉出高光，正文对比度要够，不能糊一片。细则见 DESIGN.md

## 改完代码必做

**递增版本号。** Ego 的 space 有磁盘缓存，服务端的 no-store 拦不住它。
`index.html` 的 `?v=`、`main.js` 的 import、`play.js` 的 `script.js?v=`、`journey.js` 的 `history.js?v=` 必须一起加一，
否则浏览器给的是旧模块，改动看起来没生效。当前 `?v=96`。

**跑一步记一步。** 每完成一个操作就更新 docs/log/ 当天的记录和 docs/STATE.md 的进度。
记不住就写下来：做了什么、改了哪些文件、验证结果、下一个卡点。不要等一轮结束再补。

**不要用「先截断后读」的补丁脚本改文件。** 2026-12-15 晚一个补丁脚本先 `open(..., 'w')`
再读 oldStr，把 main.js / play.js / journey.js 写成了 0 字节并推上了线。改文件一律先 read 再 edit。

## 工具约定

- **浏览器只用 Ego**（`ego-browser`），不用浏览器桥接工具。派子代理时在任务单里写死这条
- **Ego 的 space 要复用，用完要关。** 同一个任务只开一个 space，多页用 `newPage()` 开多个页，
  不要每步 `taskSpace(名字+Date.now())` 开新的。完事以后单独一轮跑 `task.finish({ keep: [] })`，
  不要把一堆 space 留在 listTaskSpaces() 里
- **凭据不进 git**，位置见 [docs/60-ops.md](docs/60-ops.md)
- **起后台服务用 `C:\lm`** 目录联接，cmd 处理不了中文 `cd`
- **写文件用 pwsh7**，`write_file` 会给 Markdown 加「（人工智能生成）」标识头

## 提交

- **作者和提交者固定 `NLPark-Cran <crina@tt2.li>`**。仓库本地 `user.name` / `user.email` 已设为此值，
  不要用全局的 Cran / davidchenjingyu@outlook.com。历史上 98 个 commit 已于 2026-12-16 用
  git-filter-repo 全部改成这个身份并强推（备份在 `C:\lm\longmarch-before-rewrite.bundle`）
- 每个逻辑单元一个 commit。不提交密钥，不改写历史（身份修正那次除外）
- 推送：`C:\lm\push_force.py` 有 PAT 的做法，推完会把 remote URL 还原成不带 token 的

## 别忘的坑

- `notes_save` 云端笔记配额满了（storage_quota_exceeded），材料先写进 `docs/materials.md`
- Ego 的 `page.content()` 不存在，要整页 HTML 用 `page.evaluate(() => document.documentElement.outerHTML)`
- 读 watcha / 微信推文一定要存成文件再读，不要在输出里打印大量原文
