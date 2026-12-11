# Core 协议（host ↔ pi-core）

来源：以 OCD `app/electron/codex.cjs`（消费端）与 OCD `harness/packages/codex-app-server`（生产端参考实现，归档分支内）的实际代码为准。本文档是 host 与 pi-core 之间的契约，改动必须同步这里。

## 帧格式（Framing）

- 传输：stdio，**每行一个 JSON 对象，LF 结束**（禁止 readline 类会按 U+2028/U+2029 分帧的通用行读取器）。
- 请求：`{"id": <number|string>, "method": "...", "params": {...}}`
- 响应：`{"id": ..., "result": {...}}` 或 `{"id": ..., "error": {"code": ..., "message": "...", "data": ...}}`
- 通知：`{"method": "...", "params": {...}}`（无 id）
- 服务端→客户端请求（审批等）：与请求同形，由客户端响应。
- 错误码/`data` 会被 UI 按值分支（如 `CodexErrorInfo`），必须透传不得归一化丢弃。

## 握手（handshake）

1. 客户端（host）发 `initialize` 请求：

```json
{"id":1,"method":"initialize","params":{"clientInfo":{"name":"xbuild_host","title":"XBuild","version":"4.0.0"},"capabilities":{"experimentalApi":true}}}
```

2. pi-core 返回 serverInfo（`result`，至少含 `model`/`models`/`approvalPolicy` 等 UI 消费字段；实现时对照 `reportedServerInfo()` 读取字段）。
3. 客户端发 `initialized` 通知：`{"method":"initialized","params":{}}`。

## 客户端→pi-core 方法（renderer 经 `rpc` action 白名单透传）

M1 必需：

| 方法 | 说明 | 备注 |
| --- | --- | --- |
| `thread/start` | 新建会话，`params` 含 cwd/model/input 等；返回 `{thread, ...}`，并发 `thread/started` | |
| `thread/resume` | 恢复会话（可重放未决审批请求） | |
| `thread/read` | 读会话 | |
| `thread/list` | 会话列表 | |
| `thread/name/set` | 会话改名 | |
| `thread/archive` / `thread/unarchive` / `thread/delete` | 列表管理（delete 需 renderer 先确认） | |
| `turn/start` | 发起一轮：`params.input` 为条目数组（`{type:"text", text}` / `{type:"text", path}` 引文件 / 图片），可带 permission/outputSchema | 权限参数在 pi-core 落为审批策略 |
| `turn/steer` | 运行中插话（`expectedTurnId`） | |
| `turn/interrupt` | 中止当前轮 | |
| `thread/turns/list` / `thread/items/list` | 分页历史（打开旧会话时 hydrate） | |
| `model/list` | 可用模型 | 来自 Pi `getAvailableModels` |
| `account/read` | 账号/凭据状态快照 | pi-core 返回 provider 配置状态 |
| `account/rateLimits/read` / `account/usage/read` | 限额与用量 | Pi 无对应时返回空形状 |
| `configRequirements/read` | 审批能力说明（Bypass 校验用） | 返回空 requirements |

M2 及以后（M1 由 pi-core 返回显式 error）：

- `thread/queue/*`（排队发言）、`thread/shellCommand`（`!` 命令）、`thread/approveGuardianDeniedAction`
- `feedback/upload`、`account/workspaceMessages/read`、`account/rateLimitResetCredit/consume`、`account/sendAddCreditsNudgeEmail`
- `codeDesktop/*` 扩展族（DeepSeek/DSH 桥专属：workflow、sideQuestion、commands、settings、messageFeedback、references、mentions、permissions、threadTitle、history/import、coreSettings）→ **已删除，pi-core 永不声明这些能力，renderer 不会调用**。

## pi-core→客户端通知

| 方法 | params 形状（自 projection.js 抄录） |
| --- | --- |
| `thread/started` | `{thread}` |
| `thread/status/changed` | `{threadId, status}` |
| `turn/started` | `{threadId, turn}` |
| `item/started` | `{item, threadId, turnId, startedAtMs}` |
| `item/completed` | `{item, threadId, turnId, completedAtMs}` |
| `turn/completed` | `{threadId, turn: {...turn, status, error, completedAt, durationMs}}` |
| `thread/tokenUsage/updated` | `{threadId, turnId, tokenUsage}` |
| `thread/goal/updated` / `thread/goal/cleared` | M2 |
| `serverRequest/resolved` | 审批被其他路径解决时 |

item 类型（`type` 字段）：`agentMessage`（text）、`reasoning`（summary[]）、`commandExecution`（command/cwd/status/exitCode/output）、`fileChange`（changes[]: `{path, kind:{type:'add'|'update'|'delete', move_path}, diff}`）、`webSearch`、`mcpToolCall`、`dynamicToolCall`（tool/arguments/status）、`collabAgentToolCall`。Pi 工具调用映射到对应类型（Task 8 实现时按证据回填字段）。

## 服务端→客户端请求（审批）

- `item/commandExecution/requestApproval` — 命令执行前
- `item/fileChange/requestApproval` — 文件修改前（params 含 `changes`、`grantRoot`）
- `mcpServer/elicitation/request` — M2（MCP 未启用）
- 客户端响应：`{id, result: {decision}}`（decision 取值以 renderer `respondToApproval` 的实现为准：Task 8 实现前先读 `electron/respond-approval.cjs`）。
- 语义（approval-transport.cjs）：重放同 payload 不新建审批代；`turn/completed` 使该轮未决审批过期；ID 复用且 payload 不同 = 协议冲突，必须断连。
- 审批事件到 renderer 的形状：`{...message, kind:"request", bridgeApproval:{connectionId, instanceId}, approvalConnectionEpoch, approvalRevision, approvalSnapshot}`（由 host 的 ledger 生成——M1 在 host 侧实现等价 ledger）。

## 错误语义

- pi-core 对不支持的方法返回 `{"id","error":{"code":"NOT_IMPLEMENTED","message":"<method>"}}`，**不静默吞掉**。
- 审批策略失败时请求失败，不静默沿用更宽权限（沿用 OCD 沙箱纪律）。
