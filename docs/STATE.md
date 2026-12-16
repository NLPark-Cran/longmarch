<!--AIGC: {"Label":"1","ContentProducer":"Alice-Miyang","ProduceID":"alice-doc-20261216011123-8fce6e95","ReservedCode1":"null","ContentPropagator":"Alice-Miyang","PropagateID":"alice-doc-20261216011123-8fce6e95","ReservedCode2":"null"}-->
（人工智能生成）

> **读我之前**：无，要接手这个项目先读这份
> **我管**：此刻做到哪一步、下一步做什么、已知问题
> **相关的**：[README.md](../README.md) 项目概览 · [10-architecture.md](10-architecture.md) 技术选型

# 当前进度

更新于 2026-12-16 深夜 23:45。线上版本 `?v=99`（v97–v98 新页 + v99 审美改版）。

## 线上状态

<https://mil.tt2.li/>，版本号 `?v=96`，跑的是四幕剧本版（v85/v86 高光 + 扩写，v87/v88 时间轴 + 明信片页），已验证：

- 封面 → 一渡 → 二渡 → 三渡 → 四渡 → 落点页，四幕答对路径全线走通，无控制台报错
- 选错分支：「如果当时…」+「真实历史上」两段式，照常推进
- 四枚渡口章（右上角）逐幕点亮
- 面板字号按 DESIGN.md：标题 19、正文 16 / 行高 1.75 提亮到 `--ink-body`；高光 `strong` 700 米白、`em` 700 金
- 四幕正文 bodyLen 315 / 224 / 162 / 212（原 40–90），strong 2/2/1/1，em 2/3/2/3；揭晓页 result 也走 rich
- 行进层：选完光点沿该幕路线走 1.6 到 5 秒，走完才揭晓
- 地形：1100×720 网格，高程 / 法线 / AO 三张 RGBA8 贴图，真实高程 181 到 2997 米
- **时间轴**（v87 新增）：底部 99 天滑块 + 当天事件 readout + 「全部节点」抽屉（26 个节点）；`web/app/days.js` 存节点，`web/app/timeline.js` 管交互
- **明信片页** `web/postcards.html`（v89 水彩版）：四张 1280×853 水彩微缩明信片（`web/postcards/01–04.jpg`），各带 起风 / 落雨 / 入夜 / 移轴 四个开关；「走进」开全屏三站旅程（水彩图 scale+translate 镜头推近），终点盖「x渡」邮戳；集章册 4 圆章；导出单文件 HTML。封面 `#cover` 也铺了 01.jpg 水彩底图
- 标注：12 段行军路线（lane 偏移防重叠）、17 个地名、4 个渡口章，按天出现
- 部署：`ship_site_retry.py`（断线重试版）上传 22 个文件：index / postcards.html / 9 个 js + play.css / 4 张 postcards 图 / 6 个 data 文件
- **时间轴正文**（v90）：readout 显示当前节点的日期+标题+地点+正文（`timeline.js` 的 `.tl-readout-head` + `.tl-text`），「全部节点」抽屉 26 条
- **面板**（v90）：宽 820、max-height calc(100vh − 150px)，在 1695×931 视口第一幕 528/528 零滚动
- **遗留模块归档**（v91）：`web/app` 里 61 个早期实验文件移到 `docs/archive/legacy-web-app/`，`web/app` 只剩 10 个线上文件

- **纸卡界面**（v93，当前版本）：面板换成米黄纸卡（fg 纸色 #f8f0e1→#ede0c9，褐字 #2c2620，标题 30px，底部投影）与明信片同一套纸色；面板在左下（left 56，底 118，宽 880）
- **8 幕剧本**（v93）：遵义会议 → 一渡 → 扎西 → 二渡/娄山关 → 三渡 → 四渡 → 南渡乌江 → 贵阳城下；每个选项带 `outcome` 后果预告（选择卡片下的「→ 一句」）
- **聚光灯**（v93/v94/v96）：radial gradient 把当前幕的 focus 周围压暗、光圈边一圈暖线；`steerFocus()` 伺服把 focus 投到右上空场 NDC (0.38, 0.36)，镜头跟着幕走
- **vignette**（v93）：左压黑去掉，只留上下轻压

- **长征全景** `web/march.html`（v97）：1500×1316 山体阴影底图（`data/march-relief.jpg`，由 terrain.bin 1373×1205 烤出），43 站的红色折线（`data/march-waypoints.json`），0–42 slider + 纸卡，显示站名/日期/海拔/一句史实
- **浙江人** `web/zhejiang.html`（v97）：钱壮飞、张琴秋两张米黄纸卡 + 江南红村、南湖两个地标
- **今天的长征路** `web/today.html`（v97）：7 行古今双时间轴（1935 ↔ 2026 国防动员，杭电 5000 余本科生必修、动小明、2747 人选课）+ 浙江坐标三卡
- 封面/落点页 4 条入口：微缩明信片 / 长征全景 / 浙江人 / 今天的长征路
- 部署 28 个文件（index / postcards / march / zhejiang / today / 9 js / play.css / 4 postcards 图 / 8 data）

## 版本号与缓存

Ego 的 space 有磁盘缓存，服务端 `no-store` 拦不住。改任何被 import 的文件后，`index.html` 的 `?v=` 与 `main.js`、`play.js`、`journey.js` 里的 import 查询串一起加一。当前统一 `?v=99`。

## 已知的新问题（待改）

- `days.js` 的 26 个节点里 day66 / 77 / 84 的 title/text 属于推测口吻，出处还没逐条标来源
- 明信片「走进」三站镜头推近已做（spots/zooms），每站还没有专属动效（水波、人流）
- 音效 / 配乐仍没有
- 高度很矮的视口（<900px 高）下第一幕可能还需要轻微滚动

## 这一轮做了什么（2026-12-16）

1. **从文件历史恢复被写空的三个文件**。前一轮的版本号补丁脚本先截断文件、后读内容，导致 `main.js`、`play.js`、`journey.js` 变成 0 字节，并已部署到线上。从 `file-history` 的 `349d372d...` 目录备份（main@v13、play@v10、journey@v4）恢复，逐字节比对一致后统一改到 `?v=83`。
2. **面板尺寸**：`#play-foot` 的 margin-top 16→12、padding-top 12→10，第二幕三选项 424/423 的 1px 溢出归零（418/418）。
3. **部署去重**：`ship_site.py` 由「扫描 web/app 全部 js/css」改为「从 main.js 沿 import 收集可达模块」，只传 7 个 js + play.css；60 个早期实验模块不再上传。
4. **文档同步**：README 改为四幕版描述，STATE 重写。
5. **git 历史身份修正**：98 个 commit 全部用 git-filter-repo 改成 `NLPark-Cran <crina@tt2.li>` 并强推；本地 user.name/email 已设；备份 `C:\lm\longmarch-before-rewrite.bundle`。
6. **读了两篇 crina 点名的材料**：观猹 23387 微缩明信片、微信 134 份 DESIGN.md。记录在 [materials.md](materials.md)。
7. **DESIGN.md 落地**（根目录，九板块）：正文 16px 提亮、五级字号 68/30/19/16/12、`<strong>` 700 + `--gold` 数字做高光。
8. **ask_user 三轮对齐**（09:50）：内容要「时间轴骨架 + 四幕深读」两条都要并借鉴明信片；明信片要主线发章 + 独立页四张；高光按 DESIGN.md 重定规范。
9. **Ego space 收拾**：把当晚开的 3 个 agent space finish 掉；约定一个任务一个 space、多页 newPage、结束 finish。
10. **AGENTS.md / docs/70-agents.md 重写**：加入「做一步记一步」、不要再截断式补丁、提交身份、Ego space 复用。

## 上一轮已完成（2026-12-15）

- 剧本从 16 幕精简为 4 幕，对应四次渡河；`play.js` 只读 `SCRIPT`
- 每个错误选项带 `alternative`（如果当时…），揭晓时先显反事实、再显「真实历史上」
- 落点页改为「四渡之后」：三组兵力数字 + 六段收束文字
- 右上角新增四枚渡口章 `#stamps`，`play.js` 的 `stamp()` 点亮
- `play.css` 整理：字号收敛、行高 1.7、字距 0、边框压到 8-10%、按钮去掉句点
- 删掉旧控件：图层切换、资源条、视角按钮、限时条等

## 已知不足

1. **地名经纬度未逐条核实**。17 个地名用的是乡镇驻地常见坐标，没有与权威地名库逐条比对。陈知远那边的核实没有回来。
2. **渡口坐标**：一二三四渡的渡口坐标（`CROSSINGS`）与地名坐标高度重合（如太平渡与二渡、二郎滩与四渡），有把渡口章叠在地名点上的风险；当前 `drawCrossings` 的 hitbox 已让地名避让，但坐标本身可否区分两处渡口（一渡的土城 vs 猿猴场/元厚）没有核实。
3. **敌军位置是驻地大致方位，不是精确坐标**（`history.js` 注释里已说明）。
4. **剧本只用 4 幕，16 幕的其余十二处决策点已删**。没有回滚开关。
5. **行军带是屏幕空间画的**，不随地形起伏，山脊后面的路段不会正确遮挡。
6. **`web/app/` 里 60 个废弃模块未删**，仍被 git 跟踪，只是不再上传。删或留待定。
7. **`web/app/script.old.bak`** 是 16 幕旧剧本的备份，未跟踪，未删。
8. **没有音效和配乐**。
9. **`docs/10-architecture.md` 前半部分仍写 MoonBit 时代**，是历史记录；实际线上是 WebGL2，以 40-build.md 的「WebGL2 阶段的坑」一节为准。

## 下一步

优先级从高到低。

1. **核实地名与渡口坐标**（找权威地名库逐条比对），并修正 `history.js` 的 PLACES / CROSSINGS / ENEMY。
2. **决定 60 个废弃模块的去向**：删掉并清 git 索引，或移入 `docs/archive/`。
3. **补 10-architecture.md 的当前结论**：把「全 MoonBit」的结论改为 WebGL2 现状，旧内容折叠为历史。
4. **行军带做法线深度测试**：把屏幕坐标换算回世界坐标，与地形高度比一次。
5. 音效与配乐。

## 怎么验证改动

```sh
python tools/serve.py web 8780
```

打开 <http://127.0.0.1:8780/>。改完代码**必须递增版本号**（`index.html` 的 `play.css?v=` / `main.js?v=`，`main.js` 内的 import，`play.js` 内 import 的 `script.js?v=`，`journey.js` 内 import 的 `history.js?v=`），否则 Ego 的 space 会给缓存。

线上走查（Ego）：

```sh
ego-browser nodejs < C:/lm/verify_flow.mjs
```

会依次点封面、四幕正确答案，逐屏截图到 `docs/evidence/flow-*.png`，打印每幕的 eyebrow / title / choices / progress / stamps 与 `window.__errors`。错误路径用 `C:/lm/verify_wrong_path.mjs`。面板尺寸用 `C:/lm/measure_scene2.mjs`。

部署：

```sh
python C:/lm/ship_site.py
```

它从 `main.js` 出发沿 import 收集可达模块上传，每传一个回读 sha256 比对，最后 `nginx -t`。
