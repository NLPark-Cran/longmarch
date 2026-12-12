<!--AIGC: {"Label":"1","ContentProducer":"Alice-Miyang","ProduceID":"alice-doc-20261212065909-52337011","ReservedCode1":"null","ContentPropagator":"Alice-Miyang","PropagateID":"alice-doc-20261212065909-52337011","ReservedCode2":"null"}-->
（人工智能生成）

# 贡献指南

## 怎么开始

1. 读 [docs/STATE.md](docs/STATE.md)，知道此刻做到哪一步
2. 读 [docs/INDEX.md](docs/INDEX.md)，知道文档怎么分工
3. 挑一个已知问题，或者提一个新的

## 代码规矩

- 不写防御性兜底。字段命名按项目约定，只留一种写法
- 不留玄学补丁。要加就写清为什么
- 能一行原生解决的不写两行
- 命名有业务感，不追求对称
- 界面上任何元素有 10% 概率没用就不出现

## 改完代码必做

**递增版本号。** `main.js` 里三处 import 的 `?v=` 和 `index.html` 里的 `main.js?v=` 必须一起加一，否则浏览器给缓存。

**验证。** 改完必须验证：
- 本地跑起来，零报错
- 截图确认效果
- 线上部署后再验证一次

## 提交

每个逻辑单元一个 commit。不提交密钥，不改写历史。

## 工具约定

- **浏览器只用 Ego**（`ego-browser`），不用浏览器桥接工具
- **凭据不进 git**，位置见 [docs/60-ops.md](docs/60-ops.md)
- **起后台服务用 `C:\lm`** 目录联接，cmd 处理不了中文 `cd`
- **写文件用 pwsh7**，`write_file` 会给 Markdown 加「（人工智能生成）」标识头

## 史实

日期和地名以军事科学院曲爱国、张从田《长征记》第八、九章为主源。改史实必须给出出处，逐条标注在 [docs/20-content.md](docs/20-content.md)。
