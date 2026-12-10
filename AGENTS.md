> **读我之前**：无，这是仓库根
> **我管**：仓库级约定、目录地图、从哪开始
> **相关的**：[docs/INDEX.md](docs/INDEX.md) 文档分工 · [docs/STATE.md](docs/STATE.md) 当前进度

# longmarch

红军长征主题的 3D 交互网页，用 MoonBit 写。相机沿行军路线在真实地形上飞一遍。

部署在 mil.tt2.li。

## 从哪开始

1. [docs/STATE.md](docs/STATE.md)：此刻做到哪一步、下一步是什么
2. [docs/INDEX.md](docs/INDEX.md)：文档分工表，按需取用
3. 需要历史细节再看 [docs/log/](docs/log/INDEX.md)

每个文档开头三行写着「读我之前 / 我管 / 相关的」。看这三行就能决定要不要读正文，不用整份读。

## 目录地图

```
AGENTS.md            你在这里
src/main/            MoonBit 源码
  main.mbt           启动、相机、飞行路线
  terrain.mbt        高度场和途经点
  mesh.mbt           地形网格与着色
web/
  index.html         页面壳
  assets/            terrain.bin + terrain.json
tools/
  fetch_terrain.py   烘焙高度场
  check_terrain.py   高度场体检
  ego/flight/        Ego 验证脚本
moon.work            把本地 three.mbt clone 作为 workspace member
docs/
  INDEX.md           docs 层索引
  STATE.md           当前进度
  00-overview.md     课程约束
  10-architecture.md 技术选型、地形数据源
  20-content.md      史实台账
  30-design.md       视觉、交互、镜头
  40-build.md        构建、已知坑
  50-deploy.md       部署
  60-ops.md          运维、凭据、本机环境
  log/INDEX.md       过程记录索引
  evidence/INDEX.md  证据文件索引
```

## 写文件的规矩

**正文文件用 pwsh7 写，不用 write_file。** write_file 会给 Markdown 加「（人工智能生成）」标识头。

```powershell
& 'C:\Program Files\WindowsApps\Microsoft.PowerShell_7.7.1.0_x64__8wekyb3d8bbwe\pwsh.exe' -NoProfile -File script.ps1
```

脚本里用 `[System.IO.File]::WriteAllText($path, $content, [System.Text.UTF8Encoding]::new($false))`，无 BOM。

**PATH 里的 `pwsh.exe` 是零字节的应用执行别名**，不是真的可执行文件，用上面那个绝对路径。

## 代码的规矩

- 不写防御性兜底。字段命名按项目约定，只留一种写法
- 不留玄学补丁。要加就写清为什么
- 能一行原生解决的不写两行
- 命名有业务感，不追求对称
- 界面上任何元素有 10% 概率没用就不出现

## 工具约定

- **浏览器只用 Ego**（`ego-browser`），不用浏览器桥接工具。派子代理时在任务单里写死这条
- **凭据不进 git**，位置见 [docs/60-ops.md](docs/60-ops.md)
- **起后台服务用 `C:\lm`** 目录联接，cmd 处理不了中文 `cd`

## 提交

每个逻辑单元一个 commit。不提交密钥，不改写历史。