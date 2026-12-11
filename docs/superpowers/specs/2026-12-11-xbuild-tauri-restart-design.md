# XBuild 重启：Tauri + OpenClaudeDesktop 前端 + Pi 后端 — 设计规格

日期：2026-12-11　状态：已批准　前置决策：删除旧 XBuild 全部代码重新开始

## 1. 背景与目标

旧 XBuild 是 Electron 单体（pnpm monorepo，1.4G，21250 个跟踪文件），架构复杂度高、维护成本大。本次重启目标：

- **极简**：Tauri 桌面应用，结构清晰、代码极度干净。
- **原生前端**：复用 [OpenClaudeDesktop](https://github.com/oleyyu/OpenClaudeDesktop)（MIT）的 Claude Desktop 风格 UI（`new-2.42304.0`），纯前端使用。
- **Pi 后端**：[Pi](https://github.com/earendil-works/pi)（MIT，`@earendil-works/pi-coding-agent`）作为唯一 agent 内核。
- **可维护、可持续**：模块边界明确、协议有 spec、每次修改可验证。

已批准的关键决策：

| 决策点 | 结论 |
| --- | --- |
| Git 策略 | 旧历史归档到 `archive/legacy-v3` 分支（已含 WIP 快照 f63d9ad7 与设计资产 df808aa6），`main` 重置为孤儿起点，`--force` 覆盖远程 |
| 功能范围 | OCD UI 全功能暂时保留，砍什么后续逐项协调；但**只做原生前端**——删除 core 切换器（Codex/OpenCode/自定义端点）、DSH/Cordis 插件栈、DeepSeek 专属卡片 |
| 平台 | 先只做 macOS（Apple Silicon）；Windows/Linux 后续 |

## 2. 研究结论（设计依据）

- OCD renderer（`app/src`，38 万行）只依赖 58 行 preload 暴露的 `window.desktop` 桥：
  - `call(action, params)`：单一多路复用 RPC（main 侧按 action 分发到 200+ 服务模块）
  - `onEvent(handler)`：main→renderer 单一事件流通道
  - `terminal.{call,write,onEvent}`：独立终端通道（避免终端输出污染事件 reducer）
  - 少量同步/辅助：`appearance`（首帧主题）、`mediaUrl`（本地媒体 URL）、`pathForFile`（拖放文件）、`setFileEditDirty`/`onFileAutosaveFlush`（自动保存）
- OCD Electron main（`app/electron`，8.1 万行）拉起内核子进程，走 **Codex v2 JSON-RPC（stdio、换行分帧）**；默认内核是 DSH 桥接层（4.6 万行，对外说 Codex 协议、对内驱动 DeepSeek Harness）。
- Pi 提供 `createAgentSession` SDK（进程内完整 API：prompt/steer/abort、事件订阅、SessionManager 持久化 JSONL、AgentSessionRuntime 会话切换/分叉）。Pi **无内建权限系统**，审批门必须由宿主实现。
- OCD 构建需要 `reference/` 字体图标资产（仓库不含），可从本机 Claude Desktop 2.42304.0 用其自带 extract 脚本提取（本机已装 Claude.app）。

## 3. 总体架构（方案 A：壳 + host + core 三层）

```
┌─ Renderer：OCD src/ 原样复用 ─────────────────────────────┐
│ 删除：core 切换器 UI、DSH 插件入口、DeepSeek 专属卡片        │
│ 唯一平台依赖：window.desktop.*（preload shim 提供同名 API）  │
└─────────────────┬───────────────────────────────────────┘
                  │ Tauri IPC（字节转发，Rust 不解析内容）
┌─────────────────▼───────────────────────────────────────┐
│ Tauri 壳（Rust）                                          │
│ 职责：窗口/webview、sidecar 拉起与监管、对话框/剪贴板、      │
│ media 资产协议、更新器。零业务逻辑、零业务状态。             │
└─────────────────┬───────────────────────────────────────┘
┌─────────────────▼───────────────────────────────────────┐
│ xbuild-host（Node sidecar）—— 桌面服务唯一所有者           │
│ 复用 OCD electron/ 服务模块（files/git/terminal/preview/   │
│ history/settings…），core-manager 拥有 pi-core 生命周期     │
└─────────────────┬───────────────────────────────────────┘
                  │ Codex v2 JSON-RPC（stdio，换行分帧）
┌─────────────────▼───────────────────────────────────────┐
│ xbuild-pi-core（Node sidecar，新写）                       │
│ 对外：Codex app-server 协议子集（与 OCD 桥同形状）          │
│ 对内：Pi SDK createAgentSession；审批门在此实现             │
└─────────────────┬───────────────────────────────────────┘
                  ▼ Pi runtime → provider API
```

**依赖方向**（单向，禁止反向）：Renderer → host → pi-core → Pi SDK。

**职责边界**：

| 层 | 拥有 | 禁止 |
| --- | --- | --- |
| Rust 壳 | 窗口、进程监管、原生对话框、资产协议 | 解析业务消息、保存业务状态 |
| host | 桌面服务（文件/终端/历史/设置）、core 生命周期、桌面元数据（会话名/归档） | 理解 agent 语义、直连 provider |
| pi-core | 会话事实（Pi SessionManager JSONL）、审批决策流、模型选择 | 直接操作 UI、持久化桌面元数据 |
| renderer | 视图与乐观 overlay | 持久化业务事实（除 UI 偏好） |

## 4. 协议契约

两个进程间协议都必须有 spec 文档并随改动同步更新（本仓库的强制规范）：

1. **renderer ↔ host**：`desktop.call(action, params)` 的 action 面。以 OCD `app/electron/main.cjs` 的分发表为准在 planning 阶段枚举，落为 `docs/protocols/desktop-actions.md`。M1 只实现对话闭环所需的子集，未实现动作返回显式 `{ ok: false, error: { code: "NOT_IMPLEMENTED" } }`，不静默。
2. **host ↔ pi-core**：Codex v2 app-server 协议子集（thread/start、thread item 流、审批 request/response、会话列表、model 配置、account/usage 等实际用到的记录）。参考实现 = OCD `harness/packages/codex-app-server`（已归档），落为 `docs/protocols/core-protocol.md`。

## 5. 数据所有权与持久化

- 数据根：`~/Library/Application Support/XBuild/`
  - `sessions/` — Pi SessionManager JSONL（会话事实的唯一权威）
  - `state/` — host 桌面元数据（threads.json 语义：名称/归档/lastPromptAt，按旧实现经验：读改写单条，防并发覆盖）
  - `settings/` — Provider key 与应用设置（host 写入，pi-core 启动时注入）
- renderer 只做乐观 overlay，不持久化业务事实；广播同步字段防回环。

## 6. 关键数据流

**发消息**：renderer `call("agent:prompt")` → Rust → host →（校验会话归属、更新 threads 元数据）→ core `thread/start`+`prompt` → pi-core `session.prompt()` → 事件流回 host →（stream-coalescer 合流）→ `desktop:event` → renderer。

**审批**：Pi SDK 工具调用前拦截 → pi-core 发审批 request record → renderer 审批卡 → 决策 response → pi-core 恢复/中止执行。

**core 崩溃/重启**：host core-manager 指数退避重启（有限次）→ 广播 core 状态事件 → 会话列表以 Pi JSONL 为准恢复，UI 无感。Restart core 语义保留（host 重启 core，不影响其他桌面服务）。

## 7. 错误处理

- 所有 IPC 动作返回显式结果对象；错误分类（`NOT_IMPLEMENTED` / `CORE_UNAVAILABLE` / `INVALID_PARAMS` / `IO_*` …），不吞异常。
- stdio 断线 → core-manager 有限重试（指数退避）→ renderer 显示内核状态。
- provider 鉴权失败 → 通过事件驱动设置页提示，不静默降级。
- host/pi-core 日志走 stderr + 本地日志文件（结构化），stdout 严格保留给协议帧。

## 8. 测试策略

- **pi-core 协议级单测**：fake 渲染端驱动适配器，验证 record 收发与审批流（参照 OCD harness 的 fake-model-smoke 思路）。
- **host 动作面回归**：fake renderer 逐 action 调用（实现一个测一个）。
- **E2E 冒烟**：Tauri 启动 + fake provider 全流程；真实对话需 key（手动验证项如实标注）。
- **工程门禁**：typecheck + lint（轻量重建，不复制旧仓库的门禁复杂度）。

## 9. 里程碑

| 阶段 | 内容 | 验收 |
| --- | --- | --- |
| M0 | 仓库重置 + Tauri 壳 + preload shim + host 引导 + pi-core 骨架 + 门禁 | 壳启动、桥连通（echo 动作） |
| M1 | 极简对话闭环：会话列表/发送/流式/工具行/diff/中止/新会话/Provider 设置/审批 | fake provider E2E + 真实对话手动验证 |
| M2 | 服务面逐个恢复（files/git/terminal/preview/history…按优先级） | 每模块回归测试 |
| M3 | 打包 dmg、更新器、i18n/主题收尾、砍功能清单执行 | 产物安装验证 |

## 10. 风险与开放问题

- **磁盘紧张**（约 13Gi 可用）：Rust target 与 node_modules 占用大，构建前清理、不重复安装。
- **reference/ 资产**：需一次性从本机 Claude.app 提取；提取失败则 UI 字体/图标缺失（降级方案：系统字体替代，如实记录）。
- **OCD main 进程 Electron API 面**：host 复用 8.1 万行服务代码需要 electron-compat 垫片（app/dialog/shell/nativeTheme/protocol…）。策略：import 期全部满足、调用期未实现功能显式 NOT_IMPLEMENTED，M2 逐个补真实现。
- **协议子集的完整性**：renderer 实际调用的 action/record 面需以 planning 阶段的枚举为准，spec 同步修订。
- **合规**：OCD UI 为社区对 Claude Desktop 的非官方复刻（MIT）；Pi/OCD 均 MIT。已知悉并接受。

## 11. 引用资产

- 归档：`archive/legacy-v3`（旧 XBuild 全部历史 + 未跟踪设计资产）
- 参考源码（只读副本）：`/tmp/xbuild-research/ocd`（OCD）、`/tmp/xbuild-research/pi`（Pi）
- 协议参考实现：OCD `harness/packages/codex-app-server`（归档分支内）
- Pi SDK 文档：`packages/coding-agent/docs/sdk.md`、`rpc.md`、`session-format.md`
