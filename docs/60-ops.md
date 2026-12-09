> **读我之前**：无，要登服务器或查本机环境时读
> **我管**：服务器常驻服务、凭据位置、本机工具清单、中文路径限制、浏览器操作约定
> **相关的**：[50-deploy.md](50-deploy.md) 部署 · [40-build.md](40-build.md) 构建

# 运维与凭据

## 服务器上跑着什么

2026-12-10 探查到的常驻服务，共 27 个 unit。跟本项目无关，但登服务器前要知道它们在跑。

**Web 服务**
- `nginx`：80/443，10 个站点
- `benda-backend`：Benda FastAPI，loopback 8000
- `tt2-api`：tt2-api 控制面，FastAPI/uvicorn，loopback 8902
- `tt2-chaxunma`：猹询码 worker，任务队列消费
- `tokenbike`：Tokenbike API（bike.hub.tt2.li）
- `idcard`：HDU idcard backend
- `cran-code`：Cran Code Web Server
- `cnb-server` / `cnb-preview`：Cha Native Build 控制面与预览
- `deep-research-agent`：Gradio Web UI，7860
- `cha`：股猹猹，观猹概念股指实时追踪
- `brook-pf`：端口转发
- `mita`：Mieru 代理，12125

**数据与调度**
- `postgresql@17-main`：5432
- `cron`
- `scx` / `scx_loader`：sched-ext 调度器
- `vnstat`：流量监控
- `qemu-guest-agent`

**别动的**：内核、BBR/Cake、xanmod、scx 调度器、已有 nginx 站点和证书。

## 凭据

**不进 git。** 这条没有例外。

| 凭据 | 用途 | 存放位置 |
|---|---|---|
| 服务器 root 密码 | SSH 登录 103.42.182.181 | 本机 `.secrets/`，不提交 |
| GitHub PAT（fine-grained） | 推仓库 | 同上 |

`.secrets/` 在仓库外。`.gitignore` 里也写上 `*.secrets*` 防手滑。

本地开发时 SSH 用 paramiko 或配好 SSH key。探查那次用的是 Python `paramiko`（已装，版本 5.1.0），Windows 自带 OpenSSH 9.5 但没配 key，`BatchMode=yes` 会被拒。

## 本机环境

| 工具 | 状态 |
|---|---|
| git | 2.56.1.windows.1 |
| Python | 3.12（`C:\Users\david\AppData\Local\Programs\Python\Python312`），另有两个 python.exe |
| paramiko | 5.1.0 |
| pwsh | 7.7.1（Core），`C:\Program Files\WindowsApps\Microsoft.PowerShell_7.7.1.0_x64__8wekyb3d8bbwe\pwsh.exe` |
| Node / npm | 本机没有。服务器上有 |
| moon | 0.1.20261207，`C:\Users\david\.moon\bin\moon.exe` |
| ffmpeg | 没有，录屏剪辑要用 |
| ego-browser | `C:\Users\david\.local\share\ego\active_version_dir\ego-browser.exe`，0.6.3.17 |
| uv | `C:\Users\david\.local\bin\uv.exe` |
| watcha-cli | `C:\Users\david\AppData\Roaming\npm\watcha.cmd`，观猹命令行 |

`node` 和 `npm` 在本机找不到，`where` 返回 not recognized。MoonBit 的 JS 后端构建只需要 `moon`，Vite 那条路才需要 Node，本项目不走那条。

## 中文路径

工作区在 `D:\workspace\杭电英语\大学军事`，路径带中文。

**PATH 里的 `pwsh.exe` 是应用执行别名，零字节占位文件。** 真正可执行文件在 `C:\Program Files\WindowsApps\Microsoft.PowerShell_7.7.1.0_x64__8wekyb3d8bbwe\pwsh.exe`。用绝对路径调它，或者先 `Set-Alias pwsh "<那个路径>"`。

**pwsh 7.7.1 没有中文路径问题。** 2026-12-10 实测：

- 脚本里直接写 `D:\workspace\杭电英语\大学军事\longmarch`，递归读出 11 个 md 文件
- `[System.Text.UTF8Encoding]::new($false)` 写无 BOM UTF-8，中文读回来不乱码

**PowerShell 5.1 有。** 它按 GBK 解 `.ps1` 里的中文路径，变成 `鏉數鑻辫語` 这种乱码。所以写文件用 pwsh7，不用 5.1。

### C:\lm 目录联接

```cmd
mklink /J C:\lm "D:\workspace\杭电英语\大学军事"
```

已建好。它的用途收窄到两处，这两处 pwsh7 也解决不了：

- **cmd 后台跑服务。** cmd 后台模式处理不了带中文的 `cd`，带引号的绝对路径会被整段当成命令名。用 `C:\lm\.serve.bat` 这种 ASCII 路径起进程。
- **ego-browser 的输入重定向。** `ego-browser nodejs < "C:\lm\...\round-01.mjs"` 能跑，`cd` 到中文目录再 `< tools\ego\...` 报「系统找不到指定的路径」。

其他场景直接用中文路径就行。

## 没找到的东西

小 crina 说装了 `zhihu-cli`，我在这些地方都没找到：PATH 全量、`C:\Users\david\.local\bin`、`AppData\Roaming\npm` 全局包、uv tools、pipx、cargo bin、C 盘五层深度递归。

全局 npm 只装了 `watcha-cli`（观猹）和 `electronics-workbench-decoder`。可能装在别的地方，或者名字不叫这个，需要她给个路径或确认一下。

## 浏览器操作

一律用 Ego，不用浏览器桥接工具。2026-12-09 小 crina 明确要求，并抄送了陈知远。

用法：`ego-browser skill` 取官方指南，脚本用 cmd 输入重定向 `ego-browser nodejs < xxx.mjs`，每轮新写 `.mjs`，靠打印的 `spaceId` 复用 space。完整手册在账号技能 `ego-browser-playbook`。

**输入重定向要用 ASCII 路径。** `ego-browser nodejs < "C:\lm\...\round-01.mjs"` 能跑，`cd` 到中文目录再 `< tools\ego\...` 会报「系统找不到指定的路径」。

收尾的 `finish()` 单独放最后一轮，跑完同一个脚本里不能再碰 Page。
