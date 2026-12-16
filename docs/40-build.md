> **读我之前**：[10-architecture.md](10-architecture.md)
> **我管**：工具链安装、编译、本地预览、已知编译坑、工程结构
> **相关的**：[60-ops.md](60-ops.md) 本机环境 · [50-deploy.md](50-deploy.md) 线上

# 构建与本地预览

> **现状（2026-12-16）**：线上是纯 WebGL2，没有编译步骤。改完 `web/` 下文件直接部署：`python C:/lm/ship_site.py`。
> 下面从「装 MoonBit」到「工程结构」是 2026-12-10 到 12-11 MoonBit 阶段留下的记录，已不用于当前线上；**当前有效的内容在文末「WebGL2 阶段的坑（2026-12-14 补）」一节**。

## 当前构建（WebGL2）

没有编译。`web/index.html` 直接加载 `web/app/main.js`，所有模块原生 ES module。
唯一要记的是版本号：改完代码把 `index.html` 里的 `?v=` 和模块 import 的 `?v=` 一起加一（当前是 84），否则 Ego 的 space 缓存会给旧文件。

本地预览：`python tools/serve.py web 8780`；部署：`python C:/lm/ship_site.py`（只上传从 main.js 沿 import 可达的模块）。

## MoonBit 阶段（已废弃）

## 装 MoonBit

工具链需要 git，本机 git 2.56.1 已装。

```powershell
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
irm https://cli.moonbitlang.com/install/powershell.ps1 | iex
```

**已装好**，版本 `moon 0.1.20261207 (454d7df)`，二进制在 `C:\Users\david\.moon\bin\moon.exe`。安装脚本会把它加进 PATH，但当前 shell 要重启才认，所以下面命令都用绝对路径。

## 构建

```powershell
moon build --target js
```

产物 `_build/js/debug/build/crina/longmarch/main/main.js`。页面壳按这个路径 import。

**只用 debug 构建。** release JS 构建会撞上 MoonBit 编译器 ordering bug，加载时失败。three.mbt 仓库里有最小复现 `repro/release_hoist_cycle`。修复时间未知。

### three.mbt 不走 registry

`moon update` 拉 registry index 在这台机器上过不去：

```
error: RPC failed; curl 56 OpenSSL SSL_read: OpenSSL/3.5.9: error:0A000126:
SSL routines::unexpected eof while reading, errno 10004
```

连的是 `mooncakes` 的 git index，重试四次都断在同一个地方。所以改用 workspace：`moon.work` 把本地 clone 拉进来当 member。

```
members = [
  ".",
  "../.cache-three-mbt",
]
```

clone 在 `D:\workspace\杭电英语\大学军事\.cache-three-mbt`，锁在 `8c926aa Release moonbit-community/three 0.2.0`，不进我们的仓库。换机器要从这个 commit 重新 clone，否则 API 可能对不上。

## 本地预览

必须走 HTTP，直接双击 `index.html` 会因为 ES module 的 CORS 限制加载失败。

```cmd
C:\lm\.serve-lm.bat
```

监听 `127.0.0.1:8770`，页面在 `http://127.0.0.1:8770/web/index.html`。

## 地形数据

`web/assets/terrain.bin` 和 `terrain.json` 是烘焙产物，已提交。重新烘焙：

```cmd
C:\lm\.fetch-terrain.bat
```

脚本从 AWS Terrain Tiles 拉 600 张 z9 瓦片，缓存到 `.tile-cache/`（不进 git），解码 Terrarium 高程，输出 824×724 Float32。耗时约四分钟。体检用 `tools/check_terrain.py`。

### 中文路径

工作区在 `D:\workspace\杭电英语\大学军事`，路径带中文。

**pwsh 7.7.1 读写中文路径没问题。** 写文件直接用中文路径，细节和 PowerShell 5.1 的区别见 [60-ops.md](60-ops.md)。

**起后台服务要绕一下。** cmd 后台模式下处理不了带中文的 `cd`，带引号的绝对路径会被整段当成命令名。解法是 `C:\lm` 目录联接（已建好），所有 `.bat` 放在 `C:\lm` 下，`cd /d C:\lm\longmarch` 之后再执行。

## 工程结构

```
moon.mod             模块 crina/longmarch
moon.work            workspace：根 + 本地 three.mbt clone
src/main/
  moon.pkg           导入清单、link 选项
  main.mbt           renderer、场景、光照、飞行相机
  terrain.mbt        高度场解析、双线性采样
  mesh.mbt           地形网格、高程渐变、路线折线
web/
  index.html         页面壳，滚轮驱动进度
  assets/            terrain.bin + terrain.json
```

页面调 `module.start(canvas, w, h, pixel_ratio, terrain_json, heights, on_ready, on_place)`。`on_ready(err, backend)` 在 renderer 初始化后回调，`on_place(name)` 在途经点变化时回调。

## 已知的坑

| 坑 | 表现 | 处理 |
|---|---|---|
| release 构建 | 加载失败 | 只用 debug |
| `moon update` | registry index clone 断流 | 用 `moon.work` 指本地 clone |
| 三角面绕序 | 地形全被剔除，只剩天空色 | 行序自南向北且 z 取负，正确顺序 a-b-c / b-d-c |
| 顶点色 | 看着像没生效，其实是面根本没画 | 先查 `material.side` 和绕序，别急着怀疑颜色 |
| 配色硬色带 | 山体出现成块贴片 | 高程 ramp 要做插值，不能 if-else 硬切 |
| 高位太阳 | 地形压平成一张黄板 | 太阳压到 30 度，山脊才有长影 |
| API 命名 | 网上 three.js 教程的驼峰写法全对不上 | 对照 PORTING.md，驼峰转 snake_case |
| 构造器签名 | 带具名参数 | `PerspectiveCamera::new(fov=45.0, aspect=..., near=0.5, far=4000.0)` |
| 常量类型 | `const` 不接受数组 | 数组用 `fn` 返回，或顶层 `let`（小写名） |
| 表达式返回值 | `Vector3::set` 等返回自身，不能裸当语句 | 加 `\|> ignore` |
| 中文路径起后台服务 | cmd 后台模式处理不了中文 `cd` | 用 `C:\lm` 目录联接 + `.bat` |

## 中文资料

官方文档、mooncakes 包页、README 基本都是英文。PORTING.md 60KB，是唯一能保证 MoonBit 代码写对的依据，动手前通读。

## WebGL2 阶段的坑（2026-12-14 补）

| 坑 | 表现 | 处理 |
|---|---|---|
| 部署清单手写 | 页面停在「加载地形」，canvas 还是默认 300×150，控制台无报错 | `ship_site.py` 的 INCLUDE 曾漏掉 18 个模块，`play.js` import 失败导致整张模块图崩掉，main.js 一行都没跑。已改成扫描 `web/app` 自动生成，不要再手写清单 |
| 法线梯度单位 | 地形是一团绿色渐变，看不出山 | `bake_relief.py` 曾把米换成公里再求梯度，但顶点着色器的夸张系数乘在米上，法线小了 1000 倍，量化成 8 位后整张图塌成 127。梯度必须保持「米/公里」。体检方法：读 normal PNG，R、G 若恒等于 127/128 就是这个病 |
| 光照方向被颜色覆盖 | 山坡没有明暗，像从正上方打光 | `uLight` 参与 `dot(n, uLight)`，只能是归一化方向。日夜循环的色调曾被塞进这个 uniform。色调走独立的 `uTint`，方向永远用 `LIGHT` 常量 |
| 夜间色调压亮度 | 方向修对之后整片地形黑掉 | 凌晨曾用 intensity 0.6、颜色 [0.4, 0.5, 0.7]。夜间只偏色，强度不低于 0.95 |
| 贴图 URL 没版本号 | 重烤的贴图不生效 | 三张地形贴图现在带 `?v=`，重烤后要递增。`play.css` 同样要加版本号 |
| 山脊碎成颗粒 | 地形像噪声不像山 | 求梯度前把高程做两遍 3×3 均值，山脊就连成线。`C:\lm\rebake_normals.py` 可以从已发布的 height PNG 直接重算法线，不必碰源高程 |
| 信息块堆满剧本面板 | 标题被压，正文没地方放 | 四十多个背景模块各自往正文塞一条带竖条的段落。现在由 `archive.js` 收进一个默认折叠的 `details`，正文只留无 class 的段落 |

