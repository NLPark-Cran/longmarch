# 当前状态

更新：2026-12-10

## 做到哪了

- 仓库建好，`main` 分支，docs 骨架在位
- 技术选型定案：MoonBit JS 后端 + moonbit-community/three，见 [10-architecture.md](10-architecture.md)
- MoonBit 工具链已装：`moon 0.1.20261207`，在 `C:\Users\david\.moon\bin\moon.exe`
- **技术路线已验证跑通。** clone 了 three.mbt 0.2.0，`examples/ocean` 用 `moon build --target js` 编译通过（0 error，5 个弃用警告），Ego 里用 WebGPU 渲染出画面，截图存 `docs/evidence/three-mbt-ocean-webgpu.png`。本机能出 3D。
- 浙里办国防动员 H5 登录页抓到了，见下面「浙里办」一节
- 服务器探查完毕，nginx 1.26.3 和 certbot 4.0 已在位，mil.tt2.li 已解析到 103.42.182.181，见 [50-deploy.md](50-deploy.md)
- **地形数据源实测可用。** AWS Terrain Tiles 不要 key，z12 采样长征沿线 14 个点全部返回真实高程，泸定桥 1331 米对资料 1330 米。方向二（全程真实地形飞行）可行。细节和备选见 [10-architecture.md](10-architecture.md)

## 还没做

- 创意方案没定，见 [30-design.md](30-design.md)
- 史实台账初稿在 [20-content.md](20-content.md)，全部标 [自]。调研子代理跑了 44 轮定位到权威页面，但没交出成文报告，结论要再核
- 自己的 MoonBit 工程还没建，一行代码没写
- 夹金山垭口坐标要重新定位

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

无。工具链安装和创意定案可以并行推进。
