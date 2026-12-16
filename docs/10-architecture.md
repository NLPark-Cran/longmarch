> **读我之前**：[00-overview.md](00-overview.md)
> **我管**：技术选型和理由、地形数据源、编译链、备选方案代价
> **相关的**：[40-build.md](40-build.md) 怎么跑起来 · [30-design.md](30-design.md) 要做成什么样

# 架构与技术选型

> **现状（2026-12-16）**：线上是纯 WebGL2 手写渲染，不用 MoonBit，也不用 three.mbt。
> 入口 `web/index.html` → `web/app/main.js`，只加载 7 个模块：main / shaders / mat / history / script / play / journey，加一份 play.css。
> 下面「全 MoonBit」的结论是 2026-12-10 到 12-11 的选型记录。12-11 晚因 MoonBit 引擎画面出不来，整体换到 WebGL2，过程见 [log/2026-12-11-webgl.md](log/2026-12-11-webgl.md) 与 [40-build.md](40-build.md) 的「WebGL2 阶段的坑」。

## 结论（2026-12-11 起）

全 WebGL2，不依赖任何框架。地形一个网格加三张 RGBA8 贴图（16 位高程存 RG、法线、AO），投影矩阵自写；文字、标注、行军带、渡口章走一层 2D 画布。

## 早期结论（2026-12-10，已废弃）

全 MoonBit，编译到 JS 后端，3D 用 moonbit-community/three（three.js r187 的 MoonBit 移植）。页面只有一个 canvas 加一段启动壳。

## 为什么是 JS 后端

MoonBit 有五个后端：Wasm、Wasm GC、JavaScript、C、LLVM。生态里成型的 3D 方案全部落在 JS 后端。

wasm 路线能跑，但只有自研引擎的孤例（asdshuaishuai/a3dfm、t-ujiie-g/mbt-map）。走 wasm 做 3D，WebGL 的每个 GL 调用都要自己声明成宿主导入，标准库的 `env` 包还得避开。周期内不划算。

t-ujiie-g/mbt-map 的能力清单（3D 地形、视域、路由）几乎是为长征叙事量身定做的，但它是 wasm-gc 路线，要自己搭 MapLibre 风格的底图服务，代价明显更高。

## 为什么是 three.mbt

- three.js r187 的完整移植，`src/renderers/webgl/` 下 40 个 `.mbt` 文件，是真移植不是绑定
- 自带 ocean、showroom、fluid、galaxy 四个示例和在线 gallery，出问题能对照
- 1826 个移植单测，shader 1849 场景字节一致，44 个 WebGPU 场景加 21 个经典场景加 5 个 glTF 模型浏览器像素一致
- 根 `moon.mod` 写着 `preferred_target = "js"`

## 代价

**API 名全是 snake_case。** `applyMatrix4` 变成 `apply_matrix4`，构造器带具名参数：`PerspectiveCamera::new(fov=45.0, aspect=..., near=0.25, far=20.0)`。网上所有 three.js 教程的驼峰写法都对不上，查阅时要反复对照 PORTING.md。

**只能用 debug 构建。** README 原话：release JS 构建会撞上 MoonBit 编译器 ordering bug，加载时失败。仓库里有最小复现 `repro/release_hoist_cycle`。debug 产物更大、运行略慢，课程作业够用。

**库是 0.2.0，个人维护，star 为 0。** 2026-12-09 才推送，真实项目的踩坑经验查不到。

**示例的依赖版本没跟上。** 根模块是 0.2.0，但 `examples/ocean` 和 `examples/showroom` 的 moon.mod 还写 `three@0.1.0`。照抄示例前先本地 `moon check --target js` 验一次。

## 备选方案

| 方案 | 做法 | 没选的理由 |
|---|---|---|
| MoonBit 逻辑层 + JS/Three.js 渲染层 | tetetennis 架构，两套语言两套构建 | MoonBit 只占一半，「用 MoonBit 开发」说服力下降；FFI 边界要自己设计 |
| mizchi/three typed bindings | 直接用 npm 上的 three.js 0.185.1 | 工具链最重：moon add、pnpm link、vite-plugin-moonbit；bindings 覆盖有限，版本 0.1.4 |
| wasm 后端 + 自写 WebGL 绑定 | 全部 GL 调用手写宿主导入 | 工作量最大，只有孤例 |

## 长征场景要用到的能力

**地形**：用真实高程数据，不用程序化生成。数据源已实测可用，见下面「地形数据源」一节。`geometries` 包拼 `BufferGeometry`，`pixel_compare` 示例的 `data_texture` 场景给了 `TypedArray` + `DataTexture` 的写法范本。

**路线**：core 包里的 CatmullRom 曲线类做长征路径，相机沿曲线推进，节点处触发文字和图片面板。

**氛围**：`addons/objects` 有 Sky、Water、Reflector、MarchingCubes，`addons/tsl` 有全部后处理节点含 bloom。雪山的粒子、泸定桥的铁索、草地的雾都能对上。

**空间索引**（如果路线吸附需要）：`moonbit-community/kdtree`、`LING71671/MoonSTRtree`。

## 地形数据源

**用 AWS Terrain Tiles。** 公开、免费、不要 key，z12 到 z15 分辨率约 30 米到 5 米。

```
https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png
```

PNG 是 RGB 编码的高程，不是颜色：

```
elevation = R × 256 + G + B / 256 − 32768
```

### 实测结果

2026-12-10 用 Python 直连采样，长征沿线 14 个点全部返回真实高程，没有空洞值。z12，3×3 中值。

| 地点 | 实测 | 公开资料 | 差 |
|---|---|---|---|
| 泸定桥 | 1331 m | 1330 m | +1 |
| 遵义 | 862 m | 865 m | −3 |
| 瑞金 | 198 m | 190 m | +8 |
| 松潘 | 2859 m | 2850 m | +9 |
| 土城 | 404 m | 380 m | +24 |
| 会宁 | 1728 m | 1700 m | +28 |
| 哈达铺 | 2442 m | 2300 m | +142 |
| 娄山关 | 1095 m | 1440 m | −345 |
| 安顺场 | 1217 m | 880 m | +337 |
| 夹金山垭口 | 3615 m | 4114 m | −499 |
| 腊子口 | 3293 m | 2700 m | +593 |
| 吴起镇 | 1312 m | 1700 m | −388 |

差值大的都是垭口和渡口这类几十米宽的地形特征，手填坐标不一定落在特征点上，加上 z12 约 30 米分辨率。**夹金山垭口差 499 米，要重新定位坐标再采。** 城镇类点（泸定桥、遵义、瑞金、松潘）吻合得很好。

### 备选：Copernicus GLO-30

`copernicus-dem-30m.s3.amazonaws.com`，全球 26450 个瓦片，1 度一格。长征沿线（经度 100 到 118、纬度 24 到 38）有 285 个，中国在覆盖范围内。

```
https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N{lat}_00_E{lon}_00_DEM/Copernicus_DSM_COG_10_N{lat}_00_E{lon}_00_DEM.tif
```

GeoTIFF 格式，要解码器。AWS Terrain Tiles 的 PNG 解码只有几十行，优先用它。

### 流程

构建阶段预取瓦片，解码成高度场，烘焙进产物。不要在浏览器里实时拉瓦片：一是 S3 的 CORS，二是飞行时网络抖动会卡。

瓦片数估算：长征路线走廊按 200 公里宽、z12 算，大约几百张，每张几十 KB，总量在几十 MB 量级，可以接受。

## 编译链

`moon build --target js` 产出在 `_build/js/debug/build/<模块>/<包>/main.js`，页面用 `<script type="module">` 动态 import。

`examples/shell.js` 的 `boot(name)` 依次尝试 `./main.js`、`./_build/js/debug/build/...`、`./_build/js/release/build/...`，debug 在前。页面调 `module.start(canvas, w, h, pixel_ratio, on_ready)`。

工程结构抄 `examples/ocean`：`moon.mod` + `main/moon.pkg` + `main/main.mbt` + `index.html`。

## 工具链成熟度

2026-11-26 发布 1.0 release candidate，官方声明编译器稳定，到正式版只修 bug。正式 1.0（含稳定 core 库）目标 2027-02-18。core 库除 `moonbitlang/core/async` 和 `moonbitlang/core/archive` 外已稳定。mooncakes 注册表近 36000 个包。

升级时用 `moon fix` 自动套用编译器建议的修复。

## 叙事参考

hopechen067/MapStage 是 MapLibre 历史地图叙事工具，做过长征系列第 14 期《西路军》。不是 MoonBit 写的，但长征路线的分段、节点叙事、镜头节奏可以直接借鉴。它内置的地图合规规则也值得抄：不画省界国界、无雾无暗角、台湾海南南海完整、十段线只在全国镜头出现。

## 来源

- [MoonBit 1.0 RC 公告](https://www.moonbitlang.com/blog/moonbit-1-0-rc)
- [MoonBit 全栈工作流](https://www.moonbitlang.com/blog/moonbit-multiple-targets)
- [FFI 官方文档](https://raw.githubusercontent.com/moonbitlang/moonbit-docs/main/next/language/ffi.md)
- [moonbit-community/three.mbt](https://github.com/moonbit-community/three.mbt)
- [three.mbt PORTING.md](https://github.com/moonbit-community/three.mbt/blob/main/PORTING.md)
- [three.mbt 在线 gallery](https://moonbit-community.github.io/three.mbt/)
- [examples/ocean 的 moon.pkg](https://raw.githubusercontent.com/moonbit-community/three.mbt/main/examples/ocean/main/moon.pkg)
- [examples/shell.js](https://raw.githubusercontent.com/moonbit-community/three.mbt/main/examples/shell.js)
- [ZSeanYves/SimplexNoise](https://github.com/ZSeanYves/SimplexNoise)
- [AWS Terrain Tiles（Mapzen terrarium）](https://registry.opendata.aws/terrain-tiles/)
- [Copernicus DEM GLO-30 on AWS](https://registry.opendata.aws/copernicus-dem/)
- [t-ujiie-g/mbt-map](https://github.com/t-ujiie-g/mbt-map)
- [hopechen067/MapStage](https://github.com/hopechen067/MapStage)
