<!--AIGC: {"Label":"1","ContentProducer":"Alice-Miyang","ProduceID":"alice-doc-20261212070008-e6ca77f9","ReservedCode1":"null","ContentPropagator":"Alice-Miyang","PropagateID":"alice-doc-20261212070008-e6ca77f9","ReservedCode2":"null"}-->
（人工智能生成）

> **读我之前**：[INDEX.md](INDEX.md) 文档分工表
> **我管**：从需求到上线的完整工作流程
> **相关的**：[STATE.md](STATE.md) 当前进度 · [70-agents.md](70-agents.md) Agent 分工

# 工作流程

从需求到上线的完整流程。

## 1. 需求明确

主 Agent 明确要做什么，写成可验证的目标。

例：
- 「剧本从 9 幕扩到 16 幕」
- 「加地形环境光遮蔽」
- 「加移动端布局」

## 2. 分工派发

按专长派给对应 Agent。

- 史实核查 → 陈知远
- 复杂代码 → 张予
- 视觉设计 → 周念
- 整体协调 → 白艾莉

## 3. 并行工作

独立任务可以并行。

例：
- 陈知远核实地名坐标
- 张予写行军带深度测试
- 周念调移动端布局

## 4. 结果整合

主 Agent 整合结果，确保各部分能一起工作。

## 5. 验证部署

验证后部署上线。

验证清单：
- [ ] 本地跑起来，零报错
- [ ] 截图确认效果
- [ ] 线上部署后验证

## 6. 文档更新

更新相关文档：
- [STATE.md](STATE.md)：当前进度
- [README.md](../README.md)：功能列表
- 其他相关文档

## 7. 提交推送

每个逻辑单元一个 commit，推送到 GitHub。

## 迭代

回到第 1 步，继续下一个需求。
