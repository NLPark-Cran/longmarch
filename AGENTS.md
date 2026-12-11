> **读我之前**：无，这是仓库根
> **我管**：仓库级约定、目录地图、从哪开始
> **相关的**：[docs/INDEX.md](docs/INDEX.md) 文档分工 · [docs/STATE.md](docs/STATE.md) 当前进度

# longmarch

四渡赤水的三维沙盘。真实地形上还原 1935 年 1 月至 4 月的行军过程，按天推进。

部署在 <https://mil.tt2.li/>。

## 从哪开始

1. [docs/STATE.md](docs/STATE.md)：此刻做到哪一步、下一步是什么
2. [docs/INDEX.md](docs/INDEX.md)：文档分工表，按需取用
3. 需要历史细节看 [docs/20-content.md](docs/20-content.md)

每个文档开头三行写着「读我之前 / 我管 / 相关的」。看这三行就能决定要不要读正文。

## 目录地图

```
AGENTS.md            你在这里
web/
  index.html         页面
  app/main.js        渲染主循环、相机、标注
  app/shaders.js     GLSL
  app/mat.js         4x4 矩阵
  app/history.js     史实数据
  data/              烘焙好的地形贴图 + relief.json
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
  evidence/          截图证据
```

## 代码的规矩

- 不写防御性兜底。字段命名按项目约定，只留一种写法
- 不留玄学补丁。要加就写清为什么
- 能一行原生解决的不写两行
- 命名有业务感，不追求对称
- 界面上任何元素有 10% 概率没用就不出现

## 改完代码必做

**递增版本号。** Ego 的 space 有磁盘缓存，服务端的 no-store 拦不住它。
`main.js` 里三处 import 的 `?v=` 和 `index.html` 里 `main.js?v=` 必须一起加一，
否则浏览器给的是旧模块，改动看起来没生效。

## 工具约定

- **浏览器只用 Ego**（`ego-browser`），不用浏览器桥接工具。派子代理时在任务单里写死这条
- **凭据不进 git**，位置见 [docs/60-ops.md](docs/60-ops.md)
- **起后台服务用 `C:\lm`** 目录联接，cmd 处理不了中文 `cd`
- **写文件用 pwsh7**，`write_file` 会给 Markdown 加「（人工智能生成）」标识头

## 提交

每个逻辑单元一个 commit。不提交密钥，不改写历史。