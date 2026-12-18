# DSH API 余额栏

[![License: MIT](https://img.shields.io/badge/License-MIT-2ea44f.svg)](LICENSE)
[![DeepSeek Harness](https://img.shields.io/badge/DeepSeek%20Harness-0.3.0--rc.2%2B-4D6BFE.svg)](#环境要求)
[![GitHub](https://img.shields.io/badge/GitHub-You--guess110%2Fdsh--api--balance--bar-24292f.svg)](https://github.com/You-guess110/dsh-api-balance-bar)
![Unofficial community plugin](https://img.shields.io/badge/community-unofficial-6b7280.svg)

一个 DeepSeek Harness（DSH）插件：在窗口底部常驻显示 **DeepSeek 官方 API Key 余额**，并可以在会话运行完成后播放一段短提示音。

点击余额栏可进入已安装的 `dsh-context` 插件的「上下文洞察」页面；未安装或未启用 `dsh-context` 时会弹出带插件地址的安装提示。插件为非官方社区项目，详见[非官方说明](#非官方说明)。

> **开发者：蓝色大肥鱼**　·　**用途：作者个人使用**。

![浅色主界面：底部 API 余额栏（演示数据）](docs/screenshots/overview-light.png)

> **截图说明**：本文所有截图都是按 DSH 当前界面风格重绘的演示图，金额、时间、会话名称和统计数据均为虚构内容，不来自任何真实账号或本地会话。截图生成模板见 [`docs/screenshots/source`](docs/screenshots/source)。

## 目录

- [功能特性](#功能特性)
- [界面预览](#界面预览)
- [环境要求](#环境要求)
- [安装](#安装)
- [使用指南](#使用指南)
- [余额口径](#余额口径)
- [刷新机制](#刷新机制)
- [会话完成提示音](#会话完成提示音)
- [安全与隐私](#安全与隐私)
- [配置项](#配置项)
- [故障排查](#故障排查)
- [已知限制](#已知限制)
- [开发与测试](#开发与测试)
- [项目结构](#项目结构)
- [开发者与用途](#开发者与用途)
- [非官方说明](#非官方说明)
- [许可证与第三方声明](#许可证与第三方声明)

## 功能特性

- **底部余额栏**：使用 DSH 官方 `shell.bottom` 槽位，显示总额、赠送、充值，采用等宽数字，并适配浅色/深色主题。
- **点击上下文洞察**：点击余额栏调用 DSH 的布局服务，打开已安装的 `dsh-context` 主面板；进入后同一入口变为「返回会话」，点击即可回到原来的 Session。
- **缺失依赖提示**：未安装或未启用 `dsh-context` 时弹出可访问的安装提示框，显示插件地址 `https://github.com/bowenliang123/dsh-context`，支持 Esc、遮罩和关闭按钮，关闭后焦点回到余额栏。
- **自动与手动刷新**：模型请求结束后去抖刷新；五分钟兜底；窗口聚焦或重新可见时检查；右侧按钮可立即刷新。
- **多币种、精确金额**：支持接口返回的 CNY 和 USD，每个币种分开显示，不换算、不相加；金额字符串不经过 `Number` 转换。
- **失败不伪装成零**：未配置 API Key、非官方地址、无效凭证、超时或接口异常都有明确状态；刷新失败时保留上次成功结果并标明可能已过期。
- **会话完成提示音**：在 **设置 → 通用设置 → 通知 → 会话完成提示音** 中开启或关闭，默认开启；开关即时保存并立即生效，开启时会试听。
- **安全边界**：API Key 只在 Host 侧通过 `deepseekAuth` 解析并发送至官方地址；浏览器只收到金额、状态和更新时间。

## 界面预览

### 浅色与深色

底栏在窗口底部居中显示，切换主面板时仍然保留；颜色全部来自 DSH 主题 token。

![深色主界面：底部 API 余额栏（演示数据）](docs/screenshots/overview-dark.png)

### 会话完成提示音开关

位置：**设置 → 通用设置 → 通知**。开关默认开启，开启时会试听一次提示音。

![通用设置中的会话完成提示音开关（演示数据）](docs/screenshots/settings-completion-sound.png)

### 上下文洞察与返回会话

点击余额栏打开 `dsh-context` 的「上下文洞察」页面。进入后，底栏右侧从「上下文洞察 →」变为「返回会话 ←」，点击即可回到刚才的会话，不改变当前 Session。

![上下文洞察页面与底部“返回会话”入口（演示数据）](docs/screenshots/context-insights-return.png)

### 未安装 dsh-context 时

点击余额栏时如果 `dsh-context` 不可用，会弹出提示框并附上插件地址。

![未安装 dsh-context 时的安装提示对话框（演示数据）](docs/screenshots/missing-dsh-context.png)

## 环境要求

| 项目              | 要求                                                                                          |
| ----------------- | --------------------------------------------------------------------------------------------- |
| DeepSeek Harness  | `^0.3.0-rc.2`；已在 `0.3.0-rc.4` 上验证                                                       |
| 运行界面          | DSH Desktop / Web GUI（需要 `webServer` 与 `deepseekAuth` 服务）                              |
| 官方 API Key      | 用于查询余额；只需在 Models/凭据中配置一次，扩展会通过 DSH 运行时取得                         |
| `dsh-context`     | **可选**；仅点击余额栏打开「上下文洞察」和返回会话时需要，版本以当时安装的 `dsh-context` 为准 |
| Node.js（仅开发） | DSH 0.3.0-rc.4 自带环境；测试使用 Node 内置 `node:test`                                       |

## 安装

源码托管在 [You-guess110/dsh-api-balance-bar](https://github.com/You-guess110/dsh-api-balance-bar)，发布包见 [Releases](https://github.com/You-guess110/dsh-api-balance-bar/releases)。目前**尚未发布到 npm**。

在 DSH 的 **插件** 页面中使用「添加插件」，选择包含 `package.json` 的 `dsh-api-balance-bar` 文件夹，然后启用。安装完成后如果页面尚未更新，刷新一次 DSH 页面即可。

从源码使用或开发时：

```powershell
git clone https://github.com/You-guess110/dsh-api-balance-bar.git
cd dsh-api-balance-bar
npm install
```

`npm install` 会安装唯一的运行时依赖 `@deepseek-ai/schemastery`（用于宿主 Config 校验）。客户端 `client.js` 是手写的 `window.__ModuleLoader__.load(...)` 模块，不需要构建步骤。

## 使用指南

### 查看余额

1. 启用插件后，底部出现一条余额栏：`API 余额：总额 ¥… ｜ 赠送 ¥… ｜ 充值 ¥…`。
2. 右侧 `↻` 按钮会强制刷新，并显示上次成功更新的时间。
3. 数据来自 DeepSeek 官方 API Key 余额接口，**不是** Token 用量估算，也不是 DSH 登录账户的钱包余额。

### 打开和离开上下文洞察

- 在普通会话中，点击余额文字（包括时间与右侧「上下文洞察 →」文字）会请求 DSH 打开 `dsh-context` 的「上下文洞察」面板。
- 进入后，同一个入口显示「返回会话 ←」；点击会回到刚才的 Session，不会切换或新建会话。
- 如果未安装或未启用 `dsh-context`，会弹窗提示安装，显示插件地址并提供关闭；安装并启用后再次点击余额栏即可。

### 余额栏上的提示

| 余额栏提示                                | 含义                                                                              |
| ----------------------------------------- | --------------------------------------------------------------------------------- |
| `未配置官方 API Key`                      | 当前 DSH 中找不到可用于官方 API 的 API Key                                        |
| `仅支持 DeepSeek 官方 API`                | API 地址被改成了非官方 origin；为避免泄露 Key，插件不会向该地址发送请求           |
| `余额不足，无法调用 API`                  | 接口返回 `is_available: false`；仍会显示返回的金额                                |
| `API Key 无效或无权查询` / `余额获取失败` | 官方接口拒绝请求或发生异常；保留上一次结果时显示「更新失败，显示上次结果 · 时间」 |
| `正在刷新…`                               | 正在请求余额；刷新按钮暂时禁用                                                    |

## 余额

请求由 Host 通过 DSH 的 `deepseekAuth` 运行时能力解析 **官方 API Key** 后发起：

```text
GET https://api.deepseek.com/user/balance
```

每个币种返回：

- `total_balance`：总额
- `granted_balance`：赠送余额
- `topped_up_balance`：充值余额

插件校验 `is_available` 为布尔值、`balance_infos` 非空、金额为合法十进制字符串、币种只接受 `CNY` / `USD` 且不重复；展示时保留 API 返回的精度（至少两位小数），不做汇率换算。`CNY` 显示 `¥`，`USD` 显示 `$`。

## 刷新机制

| 触发                    | 行为                                                                                                                       |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 插件启动 / 页面加载     | 首次获取；已有缓存且五分钟内成功检查过时直接复用                                                                           |
| 模型请求结束            | 监听 `llm/stream` 的结束/取消（不阻塞流式输出），1.5 秒后刷新；6 秒后再复查一次；多次请求会合并并保持至少 2.5 秒的启动间隔 |
| 页面可见时的轮询        | 每 2 秒读取本地缓存状态（不请求 DeepSeek）；每 60 秒调用一次“新鲜度检查”                                                   |
| 兜底                    | 距上次检查超过 5 分钟时重新向官方接口查询                                                                                  |
| 窗口聚焦 / 页面重新可见 | 触发新鲜度检查；到期才向官方查询                                                                                           |
| 手动刷新                | 立即强制查询，不受缓存和冷却间隔限制                                                                                       |
| 凭证或 API 适配器变更   | 250ms 去抖后强制刷新                                                                                                       |

Host 的定时器只做本地调度；`fetch` 超时为 10 秒并拒绝重定向。多次刷新共享一次进行中的请求，避免并发重复查询。

## 会话完成提示音

在 **设置 → 通用设置 → 通知 → 会话完成提示音** 中可以打开或关闭（默认开启）。设置保存在插件 Host Config 的 `completionSound` 字段中，标记为 volatile，因此切换不会重启余额服务。

- 当前选用的提示音是 **02 · 三音上行**：三个依次上行的 C 大调音（约 1.16 秒），声音文件为 [`assets/completion-sound.wav`](assets/completion-sound.wav)，由插件自己的 Host 路由提供，不访问外部服务。
- 任意会话的 Agent 从运行中变为完成（`running: true → false`）时播放；500ms 内只播放一次，避免多个会话同时完成时叠音。
- 打开开关成功保存时会立即试听一次；关闭后不再播放。
- 浏览器要求先有一次用户手势才能启动音频。插件在页面首次 `pointerdown` 或 `keydown` 时解锁 `AudioContext`；发送消息本身就会触发它。页面刚加载且没有任何交互时，浏览器可能阻止自动播放。

## 安全与隐私

- API Key 仅在 Host 进程内使用，不会进入浏览器代码、HTTP 响应或日志。前端只接收币种、金额、状态、时间戳和错误代码。
- 只向 `https://api.deepseek.com/user/balance` 这个精确地址发送请求；只接受官方 origin 与固定路径，自定义 Base URL、中转地址、带查询串的地址和重定向均不会携带 API Key。
- 余额接口与提示音路由均为 DSH WebServer 的认证路由（`auth: 'required'`），未登录的页面不能直接调用。
- 不发送遥测数据；提示音完全在本地解码播放。
- 余额以 DeepSeek 服务端返回为准，插件不会根据 Token 数量自行扣减余额。

## 配置项

| 字段              | 类型    | 默认值 | 说明                                                                                     |
| ----------------- | ------- | ------ | ---------------------------------------------------------------------------------------- |
| `completionSound` | boolean | `true` | 是否播放会话完成提示音。推荐在 **设置 → 通用设置 → 通知** 中修改；修改立即生效且无需重启 |

这是当前唯一的可配置字段，通过 `configForms` 接口读写 DSH 的 Host settings。

## 故障排查

| 现象                             | 检查与处理                                                                                                      |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 看不到底部余额栏                 | 确认插件在 **插件** 页面已启用；确认 DSH 版本在支持范围；刷新页面                                               |
| 显示「未配置官方 API Key」       | 在 Models/凭据设置中配置官方 DeepSeek API Key；或检查 `DEEPSEEK_API_KEY` 是否可用                               |
| 显示「仅支持 DeepSeek 官方 API」 | 当前 API Base URL 不是官方地址；本插件不会向第三方/中转地址发送 Key，请恢复官方地址或使用官方 Key               |
| 点击余额栏弹安装提示             | 安装并启用 `dsh-context`，然后再次点击余额栏；插件地址见弹窗中的链接                                            |
| 提示音不响                       | 确认 **设置 → 通用设置 → 通知 → 会话完成提示音** 为开启；页面加载后必须至少点击或按键一次；确认系统输出设备音量 |
| 提示音一直重复                   | 只有会话从运行中变为完成时才播放，且 500ms 内的连续完成会合并；静音可在同一个开关关闭                           |
| 余额停留在旧值                   | 点击右侧刷新；如果仍失败，界面会提示上次成功时间，等待网络恢复后请求结束或聚焦窗口会再次尝试                    |

## 已知限制

- 只显示 **官方 API Key** 的余额；不读取、也不合并 DSH 登录账户钱包。
- 只支持官方地址和 `CNY` / `USD` 余额；自定义或中转地址不会收到 API Key，也不会显示伪造的 `0.00`。
- 余额是官方快照，平台计费更新可能有延迟；因此请求结束后会在 1.5 秒和 6 秒分别复查。
- 点击进入 `dsh-context` 依赖它注册的主面板 id `dsh-context`（目前为名称巧合式的可选耦合）；未来该插件若改 id，可能表现为安装提示。
- 浏览器自动播放策略要求页面至少有一次用户手势；纯后台无交互的页面首次可能没有声音。
- 提示音固定为内置的三音上行；本版本不提供音量、音色或自定义音频文件设置。

## 开发与测试

```powershell
cd dsh-api-balance-bar
npm install
node --check index.js
node --check client.js
node --test test/balance.test.mjs
npm pack --dry-run
```

- `test/balance.test.mjs` 覆盖官方余额响应归一化、CNY/USD 排序、异常/重复币种拒绝，以及官方端点校验。
- 已在 DSH `0.3.0-rc.4` 中实际验证：真实余额读取、请求后自动刷新、手动刷新、点击进入/返回 `dsh-context`、未安装提示框与焦点恢复、提示音开关的保存/重载持久性，以及临时会话完成后自动播放。
- 本插件不修改 DSH 核心；所有扩展都通过官方槽位、`deepseekAuth`、Host Config 与 `configForms` 完成。

## 项目结构

```text
dsh-api-balance-bar/
├── index.js                    # Host：余额查询、Config、认证路由、提示音文件路由、请求监听
├── client.js                   # Client：余额栏、设置开关、缺失依赖弹窗、提示音引擎
├── assets/
│   └── completion-sound.wav    # 内置三音上行提示音
├── locale/
│   ├── en.json                 # 插件管理页英文元数据
│   └── zh.json                 # 插件管理页中文元数据
├── docs/
│   └── screenshots/            # README 演示截图与 HTML 模板（全部使用虚构演示数据）
├── test/
│   └── balance.test.mjs        # 响应归一化与端点校验测试
├── cordis.patch.yml            # 向 DSH 组合树插入插件行
├── package.json                # DSH bundle / client 入口、依赖、MIT 许可证
├── README.md
├── LICENSE
└── THIRD_PARTY_NOTICES.md
```

## 开发者与用途

- **开发者**：蓝色大肥鱼
- **用途**：作者个人使用，为日常查看 DeepSeek API Key 余额和接收会话完成提醒而开发
- **性质**：非官方个人项目；与 DeepSeek 官方及 `dsh-context` 作者无隶属、赞助或背书关系

## 非官方说明

这是非官方社区插件，与 DeepSeek 官方以及 `dsh-context` 的作者无隶属、赞助或背书关系。`DeepSeek`、`DeepSeek Harness` 等名称仅用于说明兼容性和功能；本插件不包含 `dsh-context` 的源代码或素材，只在用户点击时通过 DSH 的布局服务请求打开它注册的主面板。`dsh-context` 本身以 Apache-2.0 发布，项目地址：<https://github.com/bowenliang123/dsh-context>。

## 许可证与第三方声明

本插件由蓝色大肥鱼开发，以 [MIT License](LICENSE) 发布。开关、设置行与弹窗的样式和可访问性做法改编自 DSH 官方 MIT 组件，运行时依赖 `@deepseek-ai/schemastery` 也为 MIT；完整说明与许可文本见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

相关链接：

- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)
- [DSH 官方插件索引说明](https://deepseek-harness.github.io/deepseek-harness/en/guide/plugin-market)
- [dsh-context](https://github.com/bowenliang123/dsh-context)
