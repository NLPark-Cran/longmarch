<!--AIGC: {"Label":"1","ContentProducer":"Alice-Miyang","ProduceID":"alice-doc-20261209161854-3ab8305a","ReservedCode1":"null","ContentPropagator":"Alice-Miyang","PropagateID":"alice-doc-20261209161854-3ab8305a","ReservedCode2":"null"}-->
（人工智能生成）

# 服务器与部署

## 服务器现状

探查于 2026-12-10，只做了只读检查，没有改动任何配置。

| 项 | 值 |
|---|---|
| 地址 | 103.42.182.181 |
| 主机名 | hdc |
| 系统 | Debian 13 (trixie) |
| 内核 | 7.2.9-x64v3-xanmod1 |
| CPU / 内存 | 8 核 / 7 GB |
| 磁盘 | 根分区 69G，已用 39G，剩 26G |
| nginx | 1.26.3，占 80 和 443 |
| certbot | 4.0.0 |
| Node | `/usr/local/bin/node`，npm 同在 |
| git / python3 | 已装 |
| moon / ffmpeg | 未装 |

`mil.tt2.li` 已 A 记录解析到 103.42.182.181，dig 验证通过。

## 已有的站点

`/etc/nginx/sites-enabled/` 下有 10 个配置：`benda.life`、`benda-www.life`、`bike.hub.tt2.li`、`cha.hub.tt2.li`、`cli.tt2.li`、`cnb.tt2.li`、`crys.tt2.li`、`free.hub.tt2.li`、`id.hub.tt2.li`、`research.hub.tt2.li`。

`/etc/letsencrypt/live/` 下已有证书：`benda.life`、`cha.hub.tt2.li`、`cnb.tt2.li`、`id.hub.tt2.li`、`www.benda.life`。

**这些都不能碰。** 新增 mil 的配置是加法，不改已有文件。

## 部署方案

静态托管。`moon build --target js` 的产物加上页面壳，整目录同步到服务器，nginx 直接 serve。不用容器，不用 Node 进程。

理由：产物是纯静态文件，nginx 直接发最快；服务器上已经跑着 20 多个服务，再起一个 Node 进程只是多一个要照看的东西。

### 目录

```
/var/www/mil.tt2.li/
```

### nginx 配置

新增 `/etc/nginx/sites-available/mil.tt2.li`，软链到 `sites-enabled/`。

静态资源加 `Cache-Control` 和 gzip。MoonBit debug 产物是未压缩的 JS，gzip 后体积差别明显。

### 证书

```sh
certbot --nginx -d mil.tt2.li
```

certbot 4.0 会自动改 nginx 配置并设置续期定时任务。

### 发布

`scripts/deploy.sh`：本地构建，rsync 同步产物到 `/var/www/mil.tt2.li/`，`nginx -t` 校验后 reload。rsync 加 `--delete` 保证线上和产物一致。

## 网络

三网精品线，已配 BBRv3 + Cake + xanmod 内核。这一块不动。

## 凭据

root 密码和 GitHub token 不进 git，见 [60-ops.md](60-ops.md)。
