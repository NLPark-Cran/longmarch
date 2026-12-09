# longmarch

红军长征主题的 3D 交互网页，用 MoonBit 写。

## 这是什么

一个跑在浏览器里的三维场景：真实地形上重走长征路，相机沿行军路线推进，途经的战役、渡口、雪山、草地按时间顺序出现。

服务端部署在 mil.tt2.li。

## 为什么用 MoonBit

moonbit-community/three 是 three.js r187 的完整 MoonBit 移植，编译到 JS 后端。地形生成、路线曲线、相机运动、事件触发全部用 MoonBit 写，页面只有一个 canvas 加一段启动壳。选型依据见 [docs/10-architecture.md](docs/10-architecture.md)。

## 目录

```
docs/         工程文档，入口是 docs/INDEX.md
```

MoonBit 源码和页面壳还没建，建的时候再往这里加。

## 文档

先读 [docs/INDEX.md](docs/INDEX.md)。它会告诉你当前进度、下一步做什么、每个文档负责哪一块。上下文被截断或者换了 Agent，从那里恢复。

## 构建

MoonBit 工程还没建，代码一行没写。目前只验证过 three.mbt 官方示例能编译出 3D 画面，构建方式见 [docs/40-build.md](docs/40-build.md)。
