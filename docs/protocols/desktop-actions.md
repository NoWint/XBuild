# Desktop Actions（renderer ↔ host）

传输：renderer 与 host 之间一条本地 WebSocket（`ws://127.0.0.1:<port>`，随机 token 握手），由 Tauri 壳在 host 就绪后通过 `host_info` 命令下发 `{port, token}`。

- 帧格式：**每帧一个 JSON 对象 + LF**。与 core 协议（docs/protocols/core-protocol.md）分帧规则一致。
- 请求帧：`{"id":1,"action":"<name>","params":{...}}` → `{"id":1,"ok":true,"result":...}` / `{"id":1,"ok":false,"error":{"code","message"}}`
- 事件帧：`{"event":{...}}`（host 主动推送）
- 终端帧：复用 action（`terminal:*`）与 `{"terminalEvent":{...}}`
- `id:0` 表示 fire-and-forget（无响应）
- 未知 action：`{"ok":false,"error":{"code":"NOT_IMPLEMENTED","message":"<action>"}}`，并在 host stderr 打 warn（Task 9 排查依据）

与 OCD `electron/preload.cjs` 的对应：`desktop.call(action, params)` → 请求帧；`desktop.onEvent` → 事件帧；`desktop.terminal.call/write/onEvent` → `terminal:*` / `terminalEvent`。三处已知差异（见 shim 注释）：`appearance` 无同步首帧（media-query 兜底）、`mediaUrl` 用 Tauri asset 协议、`pathForFile` 依赖 Rust 拖放接线。

## Action 分级（依据 electron/main.cjs 分发器，行号为该仓证据）

### M1 必需（对话闭环）

| action | main.cjs | 说明 |
| --- | --- | --- |
| `init` | L4220 | 启动快照：`{connected, core, host, account, config, approvalSnapshot, sessionOperations, auth, threadUsage, models, ...}`。host 返回同形状，模型列表来自 core `model/list`，config 来自 settings store |
| `reconnect` | L4261 | 重连 core（M1 单 core，无池化/切换） |
| `rpc` | L4465 → requestRpc L3370 | core 方法白名单透传（见 core-protocol.md）；host 侧保留白名单纪律 |
| `respond` | L4466 | 审批应答（respondToApproval） |
| `steer` | L4356 | 运行中插话 |
| `interrupt` | L4345 | 中止当前轮（turn/interrupt） |
| `settings` | L4508 | 应用设置读写 |
| `desktop-settings-read` | L4999 邻域 | 启动项等桌面设置 |
| `cores` | L5060 | core 信息（M1 固定返回 Pi core 单项） |
| `model-settings` | L5112 | provider/model 配置（op: connection-save/provider-save…）；M1 对接 settings store |
| `tools-list` | L5095 | 会话工具开关 |
| `resume-sessions` | L5260 | 会话列表（threads.json 语义：名称/归档/lastPromptAt，单条读改写） |
| `session-action` | L4398 | fork/compact 等会话操作（M1 至少 fork） |
| `session-rail-meta` | L4869 | 会话列表元数据 |
| `forget-sessions` / `resume-add` | — | 会话增删 |
| `thread-search` | — | 会话搜索（M1 可空实现） |
| `home-shape` / `sidebar-state` / `menu-state` / `navigation-state` / `window-layout` | L4650/L4598/… | 首帧 UI 状态 |
| `local-projects` / `detected-projects` / `folder` / `recent-folder-sessions` | L4444/… | 工作区/文件夹 |
| `codex-features` | L4415 | 功能开关（M1 返回 Pi 对应形状） |
| `codex-trust-project` | — | 项目信任 |
| `chat-tools`(read) / `context-usage` / `keep-awake-read` / `default-browser-name` | L4382/… | 小型读取（M1 返回默认值或空形状） |
| `file` / `file:edit-read` / `file:save` / `reveal-tool-file` | — | 会话内文件读写（工具行 diff/编辑） |
| `open-file-dialog` | — | 文件选择（shim 直连 Tauri dialog） |

### M2 恢复（不实现时显式 NOT_IMPLEMENTED）

files:search/content-search/watch、terminal 服务、preview-、popout、window-*、workspace-git-*、worktree*、branch-*、monitor/schedule、task-backlog/task-proposals、workflow*、saved-workflows、local-routines、local-artifacts、chat-artifacts、chat-feedback、chat-branches、btw-session、chat-export/import、convert-document、dictation、capture-screenshot、github-issues、extensions、custom-commands、customize、instructions、persona、codex-model-style、codex-subagents、stats、desktop-storage、desktop-free-disk-space、editor/installed-editors/open-in-editor/open-terminal、reveal-*、attachments、account-auth/login、remoteControl/*、computer-use:*、watch-record:*、chrome-bridge:*、mcp-app:*、plan-effort、slash-export/slash-rewind、cowork-*（M1 判断：cowork 未启用）

### 删除（不实现、不恢复）

- `harness-profile`（DSH/Cordis profile 栈）
- core 切换族：`cores` 的多核池化/切换语义（M1 语义收敛为「Pi core 状态」）、extensionPacks/extension cores
- `codex-import`（导入其他工具会话）、remoteControl/*（Pi 无此能力）、computer-use 全族（macOS 录屏控制，M1 不做）、watch-record 全族
- `~/.dsh` 相关读写全部

> 本文档是活文档：Task 9 真机排查时回填「实现状态」列与新增发现。
