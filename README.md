# QX 签到脚本合集（WeTalk + PingMe）

本仓库托管自用的 [Quantumult X](https://quantumult.app) 签到脚本与重写资源，涵盖 **WeTalk**、**PingMe** 两个 App 的自动签到 + 视频奖励。

> 仅供个人学习与自用，请勿用于商业用途或二次传播。

## 文件说明

| 文件 | 说明 |
|---|---|
| `WeTalk.js` | WeTalk 自动签到 + 视频奖励脚本（原作者 TG@ZenMoFiShi） |
| `PingMe.js` | PingMe 自动签到 + 视频奖励脚本（原作者 怎么肥事） |
| `WeTalk_PingMe.snippet` | QX 重写资源：WeTalk / PingMe 的抓包规则 + MITM 域名 |

## 运行原理

这两个脚本都是「**抓包存凭证 + 定时签到**」两段式：

1. **抓包**：打开 App 触发接口时，由重写规则（`script-request-header`）截获账号参数并保存；
2. **签到**：之后由定时任务按计划自动执行签到、领取视频奖励。

因此 QX 里需要配齐三样：**重写引用 + 定时任务 + MITM（开开关、装证书）**。

## 快速开始

### 1. 引用重写资源（规则 + MITM 域名一起带进来）

QX → 配置文件，在 `[rewrite_remote]` 中加入：

```
https://raw.githubusercontent.com/ioiy/QX/main/WeTalk_PingMe.snippet, tag=签到, enabled=true
```

该 snippet 顶部已含 `hostname = api.wetalkapp.com, api.pingmeapp.net`，导入后会自动把这两个域名加入 MITM，无需手动填写。

### 2. 添加定时任务

在 `[task_local]` 中加入（也可在 App 的「任务」页面添加）：

```
20 8,20 * * * https://raw.githubusercontent.com/ioiy/QX/main/WeTalk.js, tag=WeTalk签到, enabled=true
30 8,20 * * * https://raw.githubusercontent.com/ioiy/QX/main/PingMe.js, tag=PingMe签到, enabled=true
```

- WeTalk：每天 08:20、20:20
- PingMe：每天 08:30、20:30

### 3. 开启 MITM 并信任证书

QX → MitM → 打开开关 → 生成并安装证书，再到系统「设置 → 通用 → 关于本机 → 证书信任设置」中信任该证书。

### 4. 首次使用先抓一次包

打开 WeTalk、PingMe 并登录，让 App 正常发起请求；脚本会弹出「新账号已入库」通知（凭证已保存）。之后交给定时任务自动运行即可。

## 注意事项（踩坑指南）

- **引用脚本必须用完整 raw 链接**：地址要写成 `https://raw.githubusercontent.com/.../WeTalk.js` 这种完整形式；只写 `WeTalk.js` 这类文件名会报「**该文件不存在**」（QX 会当成本地文件去查找）。
- **仓库需为公开**：私有仓库的 raw 链接需要鉴权，QX 拉取会失败。
- **务必安装并信任 MITM 证书**，否则抓不到包，签到会失败。
- 脚本失效多半是 App 接口变更，重新抓包、按最新参数更新即可。
- 引用链接中的 `main` 是分支名；若想锁定版本，可替换为具体的 commit 号。

## 致谢

- WeTalk 脚本原作者：**TG@ZenMoFiShi**
- PingMe 脚本原作者：**怎么肥事**

## 免责声明

本仓库内容仅供个人学习与技术研究使用，请勿用于任何商业用途或传播破解行为。使用本仓库脚本所产生的一切后果由使用者自行承担。
