> **读我之前**：无，接手第一份读这个
> **我管**：此刻做到哪一步、下一步是什么、哪些结论还没定
> **相关的**：[INDEX.md](INDEX.md) 找其他文档 · [log/](log/INDEX.md) 过程记录

# 当前状态

更新：2026-12-10

## 做到哪了

- 仓库建好，`main` 分支，docs 骨架在位
- 技术选型定案：MoonBit JS 后端 + moonbit-community/three，见 [10-architecture.md](10-architecture.md)
- MoonBit 工具链已装：`moon 0.1.20261207`，在 `C:\Users\david\.moon\bin\moon.exe`
- 服务器探查完毕，nginx 1.26.3 和 certbot 4.0 已在位，mil.tt2.li 已解析到 103.42.182.181，见 [50-deploy.md](50-deploy.md)
- **创意方向定案。** 方向二（全程飞行）做主干，方向一（赤水沙盘）和方向三（泸定桥）做成两处场景，见 [30-design.md](30-design.md)
- **地形烘焙完成。** `tools/fetch_terrain.py` 拉 600 张 z9 瓦片，出 824×724 Float32 高度场（2.4 MB）和 43 个途经点坐标，产物在 `web/assets/`。高程已核：梦笔山 4329 m、毛尔盖 4047 m、夹金山 3604 m
- **MoonBit 工程建好并跑通。** `src/main/` 四个文件，`moon build --target js` 0 error。Ego 里 WebGPU 渲染出真实地形，路线贴地，滚轮推进，地名联动到 7 个停靠点。截图 `docs/evidence/flight-01..06.png`
- **文档体系建好。** 每级目录一个索引，每个文件开头三行写着「读我之前 / 我管 / 相关的」。从 [AGENTS.md](../AGENTS.md) 或 [INDEX.md](INDEX.md) 进

## 还没做

- **兵力数字没上屏。** `#troop` 元素还空着。文字口径等史实复核
- 史实台账初稿在 [20-content.md](20-content.md)，全部标 [自]。调研子代理跑了 44 轮定位到权威页面，但没交出成文报告，结论要再核
- 配色和光照刚调过一轮，还没到能交付的观感。地形 z9 约 300 m 分辨率，四川段能看出网格
- 赤水沙盘和泸定桥两处场景一行没写
- 夹金山垭口坐标要重新定位

## 怎么跑

```
C:\lm\.moon-build.bat                 编译
C:\lm\.serve-lm.bat                   起静态服务，8770 端口
ego-browser nodejs < C:\lm\longmarch\tools\ego\flight\capture.mjs
```

页面在 `http://127.0.0.1:8770/web/index.html`。

## 浙里办

那个下载页链接里的 H5 地址是 `https://mapi.zjzwfw.gov.cn/web/mgop/gov-open/zj/2002435815/reserved/index.html`，直接用 Ego 打开能进「国防动员」登录页，手机号加验证码登录，或微信扫码。

**模拟不了。** 三个原因：

1. 页面依赖浙里办自己的 JSBridge（`ZWJSBridge`），App 外拿不到 `appId`，微信扫码区直接报「AppID 参数错误」
2. 登录要手机验证码或微信扫码，我没有你的手机号，也不该拿
3. 登录后的课程内容在接口后面，抓不到

所以刷课这事只能你自己在浙里办 App 里做。调研到的操作清单和 412 条视频时长清单在 `D:\workspace\杭电英语\大学军事\视频清单_全部412.json`。

## 待确认

- **课堂展示是哪天。** 11 月 19 日老师说「下次课课堂展示，期末可以加分」，具体日期没记录。决定了交期压力。
- **史实口径。** 出发兵力 8.6 万和 86859 两说，泸定桥桥板全拆还是拆一半两说。作品里用到就得先定哪一说。
- **浙江元素怎么落。** 课程要求融入浙江元素，手里只有「长兴江南红村」一个名字，材料很薄。

## 工具约定

所有网页操作走 Ego（`ego-browser`），不用浏览器桥接工具。本机路径 `C:\Users\david\.local\share\ego\active_version_dir\ego-browser.exe`。用法见账号技能 `ego-browser-playbook`。

## 阻塞项

无。