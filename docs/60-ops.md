<!--AIGC: {"Label":"1","ContentProducer":"Alice-Miyang","ProduceID":"alice-doc-20261209161854-aedf19b1","ReservedCode1":"null","ContentPropagator":"Alice-Miyang","PropagateID":"alice-doc-20261209161854-aedf19b1","ReservedCode2":"null"}-->
（人工智能生成）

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
| pwsh | WindowsApps 里的占位 |
| Node / npm | 本机没有。服务器上有 |
| moon | 没有，要装 |
| ffmpeg | 没有，录屏剪辑要用 |
| ego-browser | `C:\Users\david\.local\share\ego\active_version_dir\ego-browser.exe` |
| uv | `C:\Users\david\.local\bin\uv.exe` |

`node` 和 `npm` 在本机找不到，`where` 返回 not recognized。MoonBit 的 JS 后端构建只需要 `moon`，Vite 那条路才需要 Node，本项目不走那条。

## 浏览器操作

一律用 Ego，不用浏览器桥接工具。2026-12-09 小 crina 明确要求，并抄送了陈知远。

用法：`ego-browser skill` 取官方指南，脚本用 cmd 输入重定向 `ego-browser nodejs < xxx.mjs`，每轮新写 `.mjs`，靠打印的 `spaceId` 复用 space。完整手册在账号技能 `ego-browser-playbook`。
