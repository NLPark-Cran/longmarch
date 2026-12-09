<!--AIGC: {"Label":"1","ContentProducer":"Alice-Miyang","ProduceID":"alice-doc-20261209161744-a32555e4","ReservedCode1":"null","ContentPropagator":"Alice-Miyang","PropagateID":"alice-doc-20261209161744-a32555e4","ReservedCode2":"null"}-->
（人工智能生成）

# longmarch

红军长征主题的 3D 交互网页，用 MoonBit 写。

## 这是什么

一个跑在浏览器里的三维场景：真实地形上重走长征路，相机沿行军路线推进，途经的战役、渡口、雪山、草地按时间顺序出现。

服务端部署在 mil.tt2.li。

## 为什么用 MoonBit

moonbit-community/three 是 three.js r187 的完整 MoonBit 移植，编译到 JS 后端。地形生成、路线曲线、相机运动、事件触发全部用 MoonBit 写，页面只有一个 canvas 加一段启动壳。选型依据见 [docs/10-architecture.md](docs/10-architecture.md)。

## 目录

```
src/          MoonBit 源码
web/          页面壳与静态资源
docs/         工程文档，入口是 docs/INDEX.md
scripts/      构建与部署脚本
```

## 构建

需要 git、MoonBit 工具链（1.0 RC 及以上）。

```powershell
moon build --target js
python -m http.server 8080 --directory .
```

浏览器打开 `http://localhost:8080/web/`。目前 release 构建会撞上编译器 ordering bug，只能用 debug 产物，细节在 [docs/40-build.md](docs/40-build.md)。

## 文档

先读 [docs/INDEX.md](docs/INDEX.md)。它会告诉你当前进度、下一步做什么、每个文档负责哪一块。上下文被截断或者换了 Agent，从那里恢复。
