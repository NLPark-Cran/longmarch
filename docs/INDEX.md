<!--AIGC: {"Label":"1","ContentProducer":"Alice-Miyang","ProduceID":"alice-doc-20261209161818-4e585034","ReservedCode1":"null","ContentPropagator":"Alice-Miyang","PropagateID":"alice-doc-20261209161818-4e585034","ReservedCode2":"null"}-->
（人工智能生成）

# 文档索引

新来的 Agent 从这里开始。按顺序读，读到够用为止。

## 恢复上下文

1. [STATE.md](STATE.md)：此刻做到哪一步、下一步是什么、哪些结论还没定
2. [log/](log/)：按日期记的进展，每天一个文件

## 文档分工

| 文件 | 负责什么 | 什么时候读 |
|---|---|---|
| [00-overview.md](00-overview.md) | 项目目标、课程交付约束、选题边界 | 刚接手 |
| [10-architecture.md](10-architecture.md) | 技术选型、理由、备选方案与代价 | 要写代码之前 |
| [20-content.md](20-content.md) | 史实台账，每条带来源，口径冲突单独标出 | 要引用数据之前 |
| [30-design.md](30-design.md) | 视觉、交互、镜头节奏、文案口径 | 要改界面之前 |
| [40-build.md](40-build.md) | 工具链安装、编译、本地预览、已知编译坑 | 环境出问题 |
| [50-deploy.md](50-deploy.md) | 服务器现状、nginx 配置、证书、发布步骤 | 要发布或改线上 |
| [60-ops.md](60-ops.md) | 服务器上跑着什么、凭据放在哪、哪些不能碰 | 要登服务器 |

## 写文档的规矩

- 一个文件只管一件事，内容多了就拆新文件并在上表登记
- 结论写结论，理由写理由，不要在理由里重复结论
- 数字和日期必须带来源，没核实的标「待确认」，不要凭印象填
- 决策变了就改掉旧结论，不要在后面加一段「之前是错的」
- 凭据不进 git，位置见 [60-ops.md](60-ops.md)
