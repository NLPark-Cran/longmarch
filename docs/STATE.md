> **读我之前**：无，接手第一份读这个
> **我管**：此刻做到哪一步、下一步是什么、哪些结论还没定
> **相关的**：[INDEX.md](INDEX.md) 找其他文档 · [log/](log/INDEX.md) 过程记录

# 当前状态

更新：2026-12-10 晚

## 做到哪了

- **上线了。** 仓库 github.com/NLPark-Cran/longmarch，站点 https://mil.tt2.li，Let's Encrypt 证书已签，自动续期已设。这一轮的取舍和两次失败记在 [log/2026-12-10-ship.md](log/2026-12-10-ship.md)
- 技术选型定案：MoonBit JS 后端 + moonbit-community/three，见 [10-architecture.md](10-architecture.md)
- **地形**：z10 烘焙，670 m 一格，int16 米数，13.2 MB，gzip 后 9.8 MB。43 个途经点高程已核（瑞金 199，哈达铺 2508，吴起镇 1288），46 个单点尖刺用中值检测清掉
- **画面**：天穹顶点色球壳，指数雾，地形顶点色带坡度项和曲率项，路线是 0.22 km 宽条带，相机 46 km 后方 17 km 上方、视线右偏 9 km
- **HUD**：日期、兵力、地名、一句话。进度条一根线加 43 个刻度。滚轮推进，触屏同款
- 创意方向定案：方向二（全程飞行）做主干，方向一（赤水）方向三（泸定桥）做成场景，见 [30-design.md](30-design.md)

## 还没做，按价值排

1. **纹理没打通。** 画面现在有低多边形感，每个 670 m 格子一个色块。地形数据够用，缺的是表面细节。自定义 ShaderMaterial 和 DataTexture 两条路都渲染成黑屏，原因写在 log 里。下一步试 `onBeforeCompile` 改 MeshStandardMaterial，这是 three 官方留的口子
2. **地形体积还可以再压。** 相邻高差中位数 33 m，改 8 位梯度编码能到 1/4 体积，13 MB 对手机流量不友好
3. **赤水沙盘**一行没写。时间轴推演，四渡同一条河
4. **泸定桥**一行没写。绕轨观察，13 根铁索
5. 夹金山垭口坐标要重新定位。资料写 4114 m，现在采到 3615 m（z10 分辨率下的谷底，不是垭口）

## 怎么跑

```
C:\lm\.moon-build.bat                 编译
C:\lm\.serve.bat                      起静态服务，8770 端口
ego-browser nodejs < C:\lm\longmarch\tools\ego\flight\capture.mjs
```

页面在 `http://127.0.0.1:8770/web/index.html`。

发布：

```
python tools/fetch_terrain.py       重烘地形（改了 ROUTE 或 STEP 才要跑）
python tools/repair_terrain.py      清尖刺
python tools/ship.py deploy         构建并上传
python tools/prune_site.py          清理线上不再产出的旧文件
```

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