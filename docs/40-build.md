> **读我之前**：[10-architecture.md](10-architecture.md)
> **我管**：工具链安装、编译、本地预览、已知编译坑、工程结构
> **相关的**：[60-ops.md](60-ops.md) 本机环境 · [50-deploy.md](50-deploy.md) 线上

# 构建与本地预览

## 装 MoonBit

工具链需要 git，本机 git 2.56.1 已装。

```powershell
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
irm https://cli.moonbitlang.com/install/powershell.ps1 | iex
```

**已装好**，版本 `moon 0.1.20261207 (454d7df)`，二进制在 `C:\Users\david\.moon\bin\moon.exe`。安装脚本会把它加进 PATH，但当前 shell 要重启才认，所以下面命令都用绝对路径。

## 验证过能跑

2026-12-10 走通了全链路，这套路线是可行的：

1. `git clone --depth 1 https://github.com/moonbit-community/three.mbt.git`，当前 HEAD 是 `8c926aa Release moonbit-community/three 0.2.0`
2. `moon build --target js` 在 `examples/ocean` 下编译通过，0 error，5 个弃用警告
3. 产物 `examples/ocean/_build/js/debug/build/moonbit-community/three-ocean/main/main.js`，14.3 MB 未压缩
4. 起 HTTP 服务，用 Ego 打开 `index.html`，WebGPU 正常出画面，canvas 2542×1396

截图在 `docs/evidence/three-mbt-ocean-webgpu.png`。

three.mbt 的 clone 放在 `D:\workspace\杭电英语\大学军事\.cache-three-mbt`，只当参考和本地依赖源，不进我们的仓库。

## 构建

```powershell
moon build --target js
```

产物在 `_build/js/debug/build/<模块>/<包>/main.js`。

**只用 debug 构建。** release JS 构建会撞上 MoonBit 编译器 ordering bug，加载时失败。three.mbt 仓库里有最小复现 `repro/release_hoist_cycle`。修复时间未知。

## 本地预览

必须走 HTTP，直接双击打开 `index.html` 会因为 ES module 的 CORS 限制加载失败。

```powershell
python -m http.server 8080 --directory .
```

### 中文路径

工作区在 `D:\workspace\杭电英语\大学军事`，路径带中文。

**pwsh 7.7.1 读写中文路径没问题。** 写文件直接用中文路径，细节和 PowerShell 5.1 的区别见 [60-ops.md](60-ops.md)。

**起后台服务要绕一下。** cmd 后台模式下处理不了带中文的 `cd`，带引号的绝对路径会被整段当成命令名，报「文件名、目录名或卷标语法不正确」或「不是内部或外部命令」。

解法是建一个 ASCII 路径的目录联接，然后写个 `.bat` 放进去：

```cmd
mklink /J C:\lm "D:\workspace\杭电英语\大学军事"
```

已建好。`C:\lm\.serve.bat` 里 `cd /d C:\lm\.cache-three-mbt` 之后起 `python -m http.server`。前台起服务不需要绕。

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

`examples/ocean` 靠 `moon.work` 把仓库根模块当本地依赖拉进来（`members = [".", "../.."]`）。我们的工程要么照这个办法用 clone 里的源码，要么 `moon add moonbit-community/three@0.2.0` 走 mooncakes。

`moon.pkg` 里的导入清单和 link 选项照 `examples/ocean/main/moon.pkg` 写。两个要改的：

- 示例里 `"is-main": true` 和 `link.js.exports` 都已弃用，编译器建议改用 `pkgtype(kind: "executable")` 和源码里的 `#export_name`
- 版本号要核：根模块是 0.2.0，但示例的 moon.mod 还写 `three@0.1.0`，走 workspace 时以根模块为准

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
| 中文路径起后台服务 | cmd 后台模式处理不了中文 `cd` | 用 `C:\lm` 目录联接 + `.bat` |

## 中文资料

官方文档、mooncakes 包页、README 基本都是英文。PORTING.md 60KB，是唯一能保证 MoonBit 代码写对的依据，动手前通读。
