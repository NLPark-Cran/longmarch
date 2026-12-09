<!--AIGC: {"Label":"1","ContentProducer":"Alice-Miyang","ProduceID":"alice-doc-20261209161911-71cba2b4","ReservedCode1":"null","ContentPropagator":"Alice-Miyang","PropagateID":"alice-doc-20261209161911-71cba2b4","ReservedCode2":"null"}-->
（人工智能生成）

# 构建与本地预览

## 装 MoonBit

工具链需要 git，本机 git 2.56.1 已装。

```powershell
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
irm https://cli.moonbitlang.com/install/powershell.ps1 | iex
```

装完 `moon version` 确认。调研时没能拿到当前版本号（`cli.moonbitlang.com/version` 被 CORS 拦），已知 1.0 RC 于 2026-11-26 发布，正式 1.0 目标 2027-02-18。

## 构建

```powershell
moon build --target js
```

产物在 `_build/js/debug/build/<模块>/<包>/main.js`。

**只用 debug 构建。** release JS 构建会撞上 MoonBit 编译器 ordering bug，加载时失败。three.mbt 仓库里有最小复现 `repro/release_hoist_cycle`。修复时间未知。

## 本地预览

```powershell
python -m http.server 8080 --directory .
```

浏览器开 `http://localhost:8080/web/`。必须走 HTTP，直接双击打开 `index.html` 会因为 ES module 的 CORS 限制加载失败。

## 工程结构

抄 three.mbt 的 `examples/ocean`：

```
moon.mod
main/
  moon.pkg
  main.mbt
web/
  index.html
  shell.js
```

`moon.pkg` 里的导入清单和 link 选项照 `examples/ocean/main/moon.pkg` 写，版本号要核：根模块是 0.2.0，但示例的 moon.mod 还写 `three@0.1.0`。

`shell.js` 的 `boot(name)` 依次尝试 `./main.js`、`./_build/js/debug/build/...`、`./_build/js/release/build/...`，debug 在前。页面调 `module.start(canvas, w, h, pixel_ratio, on_ready)`。

## 已知的坑

| 坑 | 表现 | 处理 |
|---|---|---|
| release 构建 | 加载失败 | 只用 debug |
| API 命名 | 网上 three.js 教程的驼峰写法全对不上 | 对照 PORTING.md，驼峰转 snake_case |
| 构造器签名 | 带具名参数 | `PerspectiveCamera::new(fov=45.0, aspect=..., near=0.25, far=20.0)` |
| 示例依赖版本 | ocean/showroom 还写 `three@0.1.0` | 照抄前先 `moon check --target js` |
| 数组 ABI | 数值型 `FixedArray[T]` 未来可能改用 TypedArray | 只用 JS `Array` 和 `TypedArray` 共有的 API，别依赖 `push`/`pop` |
| 异步 API | 用回调不用 Promise | 写代码时按回调来 |
| toplevel 反向引用 | moonc 1.0.0-rc2 会拒绝 | 拆成显式函数 |

## 中文资料

官方文档、mooncakes 包页、README 基本都是英文。PORTING.md 60KB，是唯一能保证 MoonBit 代码写对的依据，动手前通读。
