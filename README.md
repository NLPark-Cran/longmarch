# 四渡赤水 · 一九三五

一个可以走进去的交互式历史作品：你扮演一名穿越者，在 1935 年的川黔滇边界跟着红军走一遍四渡赤水。

不是自动播放的沙盘，是可以做选择的游戏。

线上地址：<https://mil.tt2.li/>

## 它做的是什么

从 1935 年 1 月 19 日遵义出发，到 4 月 8 日佯攻贵阳，一共 99 天。每一天都能停住，看那天部队在哪、敌军摆在什么位置、你当时会怎么选。

地形不是画出来的，是从公开高程数据烘焙的真山。范围 464 × 333 公里，海拔 181 到 2997 米。

## 怎么玩

- **读场景**：每一幕告诉你当时在什么地方、发生了什么
- **做选择**：关键节点给两到三个方向，你选一条
- **看历史**：选完才揭晓真实历史上红军怎么走的
- **走一遍**：队伍在地图上真的从 A 走到 B，镜头跟着推
- **切视角**：同一段历史，可以换成士兵、指挥官、地图三种讲法
- **点地名**：随时点击地图上的地名，看它的背景资料

走完九十八天之后，按剩余兵力和士气给一份评价。

## 技术路线

WebGL2 逐帧渲染，不依赖任何框架。地形用一个网格加两张 RGBA8 贴图：一张存 16 位高程（高低字节分开），一张存法线（x 和 z，y 由片元还原）。标注走一层 2D 画布叠在上面，中文字形交给浏览器。

剧本、行进、探索、资源、结局五层各自独立，通过回调和主循环通信。

## 史实来源

日期和地名以军事科学院曲爱国、张从田《长征记》第八、九章（人民网党史频道授权连载）为主源，辅以中国军网、中央党史和文献研究院。逐条对照表在 [docs/20-content.md](docs/20-content.md)。

## 目录

```
web/
  index.html         页面
  app/
    main.js          渲染主循环、相机、标注
    shaders.js       GLSL 着色器
    mat.js           4x4 矩阵
    history.js       史实数据：行军路线、地名、敌军、渡口
    script.js        剧本：场景、选项、历史揭晓
    play.js          剧本推进器
    play.css         剧本面板样式
    journey.js       行进层：队伍真的从 A 走到 B
    explore.js       探索层：点击地名看背景
    resources.js     资源层：兵力、补给、士气
    perspectives.js  多视角：士兵、指挥官、地图
    ending.js        结局层：走完给评价
  data/              烘焙好的地形贴图 + relief.json
  data/source/       源高程（不进 git，用 tools/fetch_terrain.py 重抓）
tools/
  fetch_terrain.py   抓源高程
  bake_relief.py     烤高程图和法线图
  serve.py           本地预览（禁缓存）
  analyze_luma.py    量截图亮度，判断是否欠曝
  ego/shot.mjs       截图验证
deploy/
  mil.tt2.li.conf    nginx 站点配置
docs/
  INDEX.md           文档分工表
  STATE.md           当前进度和已知不足
  10-architecture.md 技术选型
  20-content.md      史实台账
  30-design.md       视觉与交互
  40-build.md        构建、已知坑
  50-deploy.md       部署
  60-ops.md          运维、凭据
  evidence/          截图证据
  log/               过程记录
```

## 本地跑起来

```sh
python tools/fetch_terrain.py     # 抓源高程，约 600 MB 缓存，只跑一次
python tools/bake_relief.py       # 烤成 web/data/ 下的贴图
python tools/serve.py web 8780    # 起本地服务
```

打开 <http://127.0.0.1:8780/>。

改完代码必须递增 `main.js` 里三处 import 的 `?v=` 和 `index.html` 里的 `main.js?v=`，否则 Ego 的 space 会给缓存，看起来像没生效。

## 许可

代码 MIT。史实引用自公开党史军史资料，出处逐条标注。