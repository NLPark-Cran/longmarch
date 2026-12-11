# 四渡赤水 · 一九三五

一个跑在浏览器里的三维沙盘：真实地形上还原 1935 年 1 月至 4 月红军四渡赤水的行军过程，按天推进，可暂停、可回看。

线上地址：<https://mil.tt2.li/>

## 它做的是什么

时间从 1935 年 1 月 19 日遵义出发算起，到 4 月 8 日佯攻贵阳为止，一共 99 天。每一天都能停住，看那天部队在哪、印章盖在哪个渡口、敌军摆在什么位置。

地形不是画出来的，是从公开高程数据烘焙的真山。范围 385 × 289 公里，覆盖川黔滇边，海拔 198 到 2796 米。

## 怎么读这张图

- **朱红带状箭头**是主力行军路线，正在走的那段更亮，走过的是淡痕
- **方形印章**是四个渡口，一渡到四渡，带引线连到实际位置
- **菱形标记**是敌军，标注番号和主官
- **蓝线**是赤水河与乌江

拖动画面转视角，滚轮拉远近。空格暂停，左右方向键逐日走，拖底部时间轴跳到任意一天。

## 技术路线

WebGL2 逐帧渲染，不依赖任何框架。地形用一个网格加两张 RGBA8 贴图：一张存 16 位高程（高低字节分开），一张存法线（x 和 z，y 由片元还原）。标注走一层 2D 画布叠在上面，中文字形交给浏览器。

关键取舍写在 [docs/10-architecture.md](docs/10-architecture.md)，踩过的坑在 [docs/40-build.md](docs/40-build.md)。

## 史实来源

日期和地名以军事科学院曲爱国、张从田《长征记》第八、九章（人民网党史频道授权连载）为主源，辅以中国军网、中央党史和文献研究院。逐条对照表在 [docs/20-content.md](docs/20-content.md)。

## 目录

```
web/
  index.html         页面
  app/main.js        渲染主循环、相机、标注
  app/shaders.js     GLSL 着色器
  app/mat.js         4x4 矩阵
  app/history.js     史实数据：行军路线、地名、敌军、渡口
  data/              烘焙好的地形贴图 + 源高程
tools/
  fetch_terrain.py   从 AWS Terrain Tiles 抓源高程
  bake_relief.py     把源高程烤成高程图和法线图
  serve.py           本地预览（禁缓存）
  analyze_luma.py    量截图的亮度分布，判断是否欠曝
  ego/               Ego 浏览器验证脚本
deploy/
  mil.tt2.li.conf    nginx 站点配置
docs/                工程文档，入口 docs/INDEX.md
```

## 本地跑起来

```sh
python tools/fetch_terrain.py     # 抓源高程，约 600 MB 缓存，只跑一次
python tools/bake_relief.py       # 烤成 web/data/ 下的贴图
python tools/serve.py web 8780    # 起本地服务
```

打开 <http://127.0.0.1:8780/>。

`serve.py` 会发 no-store，改完代码刷新就是新的。注意 Ego 的 space 有自己的磁盘缓存，验证时要给模块 URL 带版本号。

## 数据链条

```
AWS Terrain Tiles (terrarium PNG, zoom 10)
        ↓  tools/fetch_terrain.py
web/data/source/terrain.bin         int16 高程
web/data/source/terrain.json        网格定义
        ↓  tools/bake_relief.py
web/data/relief-hi-height.png       1025×689，R 高字节 G 低字节
web/data/relief-hi-normal.png       1025×689，R 法线 x，G 法线 z
web/data/relief.json                范围、高程极值、垂直夸张
```

垂直夸张是 0.006。世界单位是公里、高程是米，真实比例 0.001，六倍既看得出起伏又不会把山拉成刀片。着色器用的是同一个数，改一边必须改另一边，否则山脊和阴影会错位。

## 许可

代码 MIT。史实引用自公开党史军史资料，出处逐条标注。