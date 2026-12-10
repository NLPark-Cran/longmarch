# longmarch

红军长征主题的 3D 交互网页，用 MoonBit 写。

## 这是什么

一个跑在浏览器里的三维场景：真实地形上重走长征路，相机沿行军路线推进，途经的地名随行程亮起。

服务端部署在 mil.tt2.li。

## 为什么用 MoonBit

moonbit-community/three 是 three.js r187 的完整 MoonBit 移植，编译到 JS 后端。地形网格、飞行路线、相机运动全部用 MoonBit 写，页面壳只有一段启动脚本。选型依据见 [docs/10-architecture.md](docs/10-architecture.md)。

## 目录

```
src/main/            MoonBit 源码
  main.mbt           启动、相机、飞行路线
  terrain.mbt        高度场和途经点
  mesh.mbt           地形网格与着色
web/                 页面壳
  index.html         唯一的页面
  assets/            烘焙好的地形数据
tools/
  fetch_terrain.py   从 AWS Terrain Tiles 烘焙高度场
  check_terrain.py   高度场体检
  ego/flight/        Ego 验证脚本
docs/                工程文档，入口是 docs/INDEX.md
```

## 文档

先读 [docs/INDEX.md](docs/INDEX.md)。它会告诉你当前进度、下一步做什么、每个文档负责哪一块。上下文被截断或者换了 Agent，从那里恢复。

## 构建

```
moon build --target js
```

产物在 `_build/js/debug/build/crina/longmarch/main/main.js`，页面按这个路径加载。

three.mbt 不走 registry，靠 `moon.work` 指向本地 clone（`.cache-three-mbt`，锁在 0.2.0）。原因见 [docs/40-build.md](docs/40-build.md)。

## 本地预览

```
python -m http.server 8770 --bind 127.0.0.1
```

打开 `http://127.0.0.1:8770/web/index.html`。