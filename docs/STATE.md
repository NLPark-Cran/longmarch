<!--AIGC: {"Label":"1","ContentProducer":"Alice-Miyang","ProduceID":"alice-doc-20261209161854-370929bc","ReservedCode1":"null","ContentPropagator":"Alice-Miyang","PropagateID":"alice-doc-20261209161854-370929bc","ReservedCode2":"null"}-->
（人工智能生成）

# 当前状态

更新：2026-12-10

## 做到哪了

- 仓库建好，`main` 分支，docs 骨架在位
- 技术选型定案：MoonBit JS 后端 + moonbit-community/three，见 [10-architecture.md](10-architecture.md)
- 服务器探查完毕，nginx 1.26.3 和 certbot 4.0 已在位，mil.tt2.li 已解析到 103.42.182.181，见 [50-deploy.md](50-deploy.md)

## 还没做

- MoonBit 工具链本机没装，`moon` 命令不存在
- 创意方案没定。三个方向已想好，等小 crina 拍板，见 [30-design.md](30-design.md)
- 地形数据没着落。备选是程序化生成，或找带经纬度的公开高程数据
- 史实台账还没整理，见 [20-content.md](20-content.md)
- 一行 MoonBit 代码都还没写

## 待确认

- **课堂展示是哪天。** 11 月 19 日老师说「下次课课堂展示，期末可以加分」，具体日期没记录。决定了交期压力。
- **史实口径。** 出发兵力 8.6 万和 86859 两说，泸定桥桥板全拆还是拆一半两说。作品里用到就得先定哪一说。
- **浙江元素怎么落。** 课程要求融入浙江元素，手里只有「长兴江南红村」一个名字，材料很薄。

## 工具约定

所有网页操作走 Ego（`ego-browser`），不用浏览器桥接工具。本机路径 `C:\Users\david\.local\share\ego\active_version_dir\ego-browser.exe`。用法见账号技能 `ego-browser-playbook`。

## 阻塞项

无。工具链安装和创意定案可以并行推进。
