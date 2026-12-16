> **读我之前**：无，这是 docs 层入口
> **我管**：docs 目录的分工表和读取顺序
> **相关的**：[STATE.md](STATE.md) 当前进度 · [../AGENTS.md](../AGENTS.md) 仓库级约定

# 文档索引

## 怎么用

每个文件开头三行写着「读我之前 / 我管 / 相关的」。只看这三行就能决定要不要读正文。

子目录有自己的索引：[log/](log/INDEX.md) · [evidence/](evidence/INDEX.md)

## 读取顺序

按依赖排，前面的不读后面的读不懂。

```
STATE.md              无依赖，接手先读
  └─ 00-overview.md   课程要什么
       ├─ 10-architecture.md   怎么实现
       │    └─ 40-build.md     怎么跑起来
       │         └─ 50-deploy.md   怎么上线
       ├─ 20-content.md        画面里放什么数字
       └─ 30-design.md         做成什么样
60-ops.md             独立，要登服务器或查本机环境时读
```

## 分工表

| 文件 | 管什么 | 什么时候读 |
|---|---|---|
| [STATE.md](STATE.md) | 进度、下一步、待确认 | 接手第一份 |
| [00-overview.md](00-overview.md) | 课程交付约束、选题边界、时间线 | 刚接手 |
| [10-architecture.md](10-architecture.md) | 技术选型、地形数据源、编译链 | 写代码之前 |
| [20-content.md](20-content.md) | 史实台账，来源分级，口径冲突 | 引用数字之前 |
| [30-design.md](30-design.md) | 视觉、交互、镜头节奏、文案口径 | 改界面之前 |
| [40-build.md](40-build.md) | 工具链、编译、本地预览、已知坑 | 环境出问题 |
| [50-deploy.md](50-deploy.md) | 服务器现状、nginx、证书、发布 | 发布或改线上 |
| [60-ops.md](60-ops.md) | 常驻服务、凭据、本机环境 | 登服务器 |
| [70-agents.md](70-agents.md) | 各级 Agent 分工和工作指南 | 派任务之前 |
| [80-workflow.md](80-workflow.md) | 从需求到上线的完整流程 | 开始新任务 |
| [materials.md](materials.md) | 外部材料索引（观猹 23387 明信片、134 份 DESIGN.md） | 借鉴参考之前 |
| [../DESIGN.md](../DESIGN.md) | 设计系统九板块：色板、字号层级、高光、Do/Don't | 改界面之前 |

## 写文档的规矩

- 一个文件只管一件事。内容多了拆新文件，在上表登记
- 结论写结论，理由写理由，不在理由里重复结论
- 数字和日期带来源，没核实的标「待确认」
- 决策变了直接改掉旧结论，不在后面加一段「之前是错的」
- 头部三行是给人看的入口，改了内容就同步改
- 凭据不进 git