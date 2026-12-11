# Task 4 Sidebar / Account / Search Report

状态：DONE_WITH_CONCERNS。实现与本子任务浏览器验证完成；完整 Electron / production 验证由 Root 串行执行。

## 范围与所有者

- 要求先读 `.superpowers/sdd/2026-11-14-claude-desktop-ui-reconstruction/task-4-brief.md`。
- 已完整读取 reconstruction spec（含 2026-11-15 续作）、`DESIGN.md`、architecture-governance、session-management、React best practices 与 `project-sidebar/CONTRACT.md`。
- 本次消费已维护的续作 spec，不新增产品状态、接口、索引或依赖。
- 保持 Host/index 为项目与行集合的唯一事实所有者；任务身份仍使用既有 workspace key 与 task ID。
- 搜索继续由原 `rawQuery`、cmdk、`useGlobalTaskList`、原文件读取和 search history 驱动；没有改变查询、选择、历史写入或关闭的状态逻辑。
- 仅编辑分配的 8 个已有文件及本报告；没有修改 shared CSS、Root-owned E2E、Settings、Runtime/Host/store、DSH、architecture-policy，也没有提交或推送。

## 改动文件

1. `packages/ui/src/TaskListItem.tsx`
   - 普通任务行消费 `xb-sidebar-row` 与已有 desktop row token，移除旧 `py-1 + h-6` 对 32px 的强制。
   - 标题直接使用 caption，而非依赖父节点字号；窄屏采用既有 base role 与至少 44px 行目标。
   - 时间线与工作流仍允许内容撑高，保留状态槽、时间/目录、运行行、选中、拖拽、归档、置顶、文件入口和所有原回调。
   - 实时 attention badge 改用与 pending interaction 相同的既有 confirmation 语义，不借用 success。
   - 行尾文件/归档图标为 16px；置顶按钮恢复至少 20px 控件目标。
2. `packages/ui/src/project-sidebar/ProjectNodeContent.tsx`
   - 真实项目行与折叠触发器消费 compact role，不再固定 `h-8`。
   - 项目主要标题直接用 caption，图标为 16px；保留远程状态、长名称截断、更多/文件/新建操作、Radix 菜单与折叠 owner。
3. `packages/ui/src/WorkspaceSidebarFooter.tsx`
   - 真实用户名称保留原有 shrink/truncate，只调整 caption/medium 呈现。
   - 消费 `xb-profile-trigger`；移除 `border-0`，让 Root-owned 1px focus border 真实绘制。
   - 原账号、用量、订阅、奖励、主题、语言、缩放、登录/退出、设置、远控和 ID 复制错误路径均保留。
4. `packages/ui/src/quickpick/quickPickStyles.ts`
   - 真实命令结果使用 compact/caption、较小 metadata 与 shortcut roles。
   - 仅在 quick pick 范围覆盖 `CommandGroup` 显式 base 标题为 sm，避免父角色被子字号抵消。
5. `packages/ui/src/command-center/CommandCenterDialog.tsx`
   - 保留原所有数据与操作路径，仅调整 scope/result/input geometry、图标和 typography。
   - scope tabs 使用紧凑矩形、16px 图标；窄屏主要 scope/input 44px，editable input 使用 mobile-safe 16px role。
   - 原普通按钮的 `data-slot="button"` 复用共享 focus 呈现；不增加全局 outline。
6. `packages/desktop/test/e2e/ui-shell/command-center-focus.test.ts`
   - 先把 sidebar 标题/section font assertion 更新到 sm（默认 12px）的续作合同。
   - 原独立入口、24px search/filter、divider/color、pointer resize、Tooltip、input focus、窄弹层、项目名称、Tab 和 forced-colors assertions 均保留。
   - 本子任务未执行 WDIO，交由 Root。
7. `packages/ui/test/browser/manual-review/pending/sidebar-user-id.fixture.tsx`
   - 继续渲染真实 Footer，增加真实 `MemoTaskItem`、`ProjectNodeContent`、`CommandCenterDialog` 隔离验收。
   - 所有用户/任务/项目输入均为合成数据；只在测试中装配，未接入产品数据来源。
8. `packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs`
   - 保留原 9 个 ID 展示、复制、无 ID、clipboard 拒绝/缺席与双主题断言。
   - 新增 10 个长名称、menu/focus、真实项目/任务行、触控、动作、搜索/禁用/history 与未发送草稿保留场景。
   - 沿仓库现有约定支持可选 `CHROME_EXECUTABLE_PATH`；未更改用户工具链。

## 环境

所有 Node/pnpm 命令使用 Node 24.14.0 所在目录：

```text
/Users/xiatian/Library/Caches/pnpm/dlx/977832edbd9a8914f7f21ebca269f54874e0d64a4b3a6089477f57b8e0f8c856/1a1da8902ce-c585/node_modules/node/bin
```

最终浏览器执行设置：

```text
CHROME_EXECUTABLE_PATH=/Users/xiatian/.agent-browser/browsers/chrome-154.0.8037.92/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing
```

下列命令均实际以 `env PATH=<上述 Node 目录>:$PATH` 前缀执行。浏览器命令同时使用上述 `CHROME_EXECUTABLE_PATH`。

## Freshness 与架构

开工运行：

```text
node scripts/check-workspace-freshness.mjs
[freshness] feat/dsh-domain-compatibility 没有远端跟踪分支，跳过 behind-remote 检查
[freshness] 基线新鲜：feat/dsh-domain-compatibility，相对 origin/main：ahead 0 / behind 0（阈值 50）
exit 0
```

开工前 `pnpm architecture:check --changed`：

```text
architecture: FAILED
base: merge-base origin/main
violations: 1
baseline: 0
new: 1
- unmanaged-new-file packages/ui/src/v4/ConversationUserInputBubble.tsx
exit 1
```

中途架构复检仅报告任务外并发 DSH 改动：

```text
architecture: FAILED
violations: 1
- cycle apps/zcode-cli/packages/adapters/src/dsh-plugins/catalog-contract.ts:
  catalog-contract.ts -> contract.ts -> catalog-contract.ts
exit 1
```

没有修改这些文件或扩大策略。最终代码完成后再次执行 `pnpm architecture:check --changed`：

```text
architecture: OK
base: merge-base origin/main
violations: 0
baseline: 0
new: 0
exit 0
```

## 有效 RED

生产实现前执行：

```text
node --test --test-name-pattern='light width=960|草稿 width=960' packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs
tests 3 / pass 0 / fail 3 / duration_ms 11288.0925
账户 focus：'0px' !== '1px'
项目 compact：32 !== 26
搜索结果字号：14 !== 13
exit 1
```

新增图标断言后、图标实现前执行：

```text
node --test --test-name-pattern='真实项目.*light width=960' packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs
tests 1 / pass 0 / fail 1 / duration_ms 5728.672209
项目行操作图标：14 !== 16
exit 1
```

截图检查后新增真实搜索分区字号断言，覆盖机制修正前执行：

```text
node --test --test-name-pattern='草稿 width=960' packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs
tests 1 / pass 0 / fail 1 / duration_ms 4271.28125
CommandGroup 显式标题抵消父级 role：14 !== 12
exit 1
```

测试装配与诊断过程：

- 最早运行遇到原 footer double 缺少 `useOptionalPlatform` / `useZCodeStoreWithDefault` exports；这是测试装配错误，不计入有效 RED。补齐依赖边界后才开始上述有效 RED。
- 一次新增用例误放进 `open()` helper，过滤执行产生注册/清理挂起；已修正为顶层用例。早期“Chrome 启动挂住”只是假设，最终证据支持测试注册位置问题，不归因于 Chrome。
- 输入框打开动画产生 `25.61767578125` 等几何中间帧；改为在真实 dialog 截图中禁用有限 presentation animation，再保留 26px 精确断言。没有放宽行高 assertion。
- Task 操作测试先显式 hover 真实行后再点击原 action，验证实际鼠标入口；不用 forced click 或删动作断言掩盖问题。

## 最终 GREEN

全部修改与最后一次格式化之后实际执行：

```text
node --test packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs
PASS 长名称不撑宽、账户焦点和动作保留 light width=960
PASS 长名称不撑宽、账户焦点和动作保留 light width=390
PASS 长名称不撑宽、账户焦点和动作保留 dark width=960
PASS 长名称不撑宽、账户焦点和动作保留 dark width=390
PASS 真实项目任务行 compact 与触控、长标题和原动作 light width=960
PASS 真实项目任务行 compact 与触控、长标题和原动作 light width=390
PASS 真实项目任务行 compact 与触控、长标题和原动作 dark width=960
PASS 真实项目任务行 compact 与触控、长标题和原动作 dark width=390
PASS 原搜索 cmdk 查询、禁用和菜单返回不改草稿 width=960
PASS 原搜索 cmdk 查询、禁用和菜单返回不改草稿 width=390
PASS 展示、复制与主题 light mobile=0
PASS 展示、复制与主题 light mobile=1
PASS 展示、复制与主题 dark mobile=0
PASS 展示、复制与主题 dark mobile=1
PASS 长 ID 截断、英文和键盘复制
PASS 无 ID 隐藏 {"guest":"1"}
PASS 无 ID 隐藏 {"id":""}
PASS 复制失败 reject
PASS 复制失败 missing
tests 19 / suites 0 / pass 19 / fail 0 / cancelled 0 / skipped 0 / todo 0
duration_ms 36761.683916
exit 0
```

该命令实际断言：

- Desktop 项目与普通 task 行为 26px，title caption 13px；timeline/workflow 高于单行，不剪裁内容。
- 390px 项目/触发器/task/result 主要行至少 44px，不横向撑宽；主要图标为 16px。
- 长用户名与 ID 截断、menu 屏幕边缘约束、Esc 后真实焦点返回、1px 可绘制 focus border、logout/settings 原回调。
- 真实任务 Enter 选择、文件、pin、archive，以及项目折叠、新建、文件、编辑菜单原动作。
- waiting attention 的背景/前景等于既有 confirmation tokens。
- 原 cmdk `>preferences` 查询与 Enter 命令、history 保存、disabled 命令不执行、Esc 关闭；整个流程保留未发送草稿。
- 原 clipboard 成功、拒绝、缺失，不错误宣称复制成功。

最终对 8 个文件执行：

```text
pnpm exec oxfmt --check <本报告列出的 8 个源码/验收文件>
All matched files use the correct format.
Finished in 116ms on 8 files using 10 threads.
exit 0

pnpm exec oxlint <同 8 个文件>
Found 0 warnings and 0 errors.
Finished in 85ms on 8 files with 94 rules using 10 threads.
exit 0

git diff --check -- <同 8 个文件>
无输出
exit 0
```

第一次格式检查发现 3 个测试文件格式问题，已使用仓库 `oxfmt` 定向格式化，最终如上通过。没有格式化任务外文件。

## 视觉证据

已用 Playwright 生成并人工查看以下当前源码截图：

- `/tmp/zcode-sidebar-user-id/rows-light-960.png`
- `/tmp/zcode-sidebar-user-id/rows-dark-390.png`
- `/tmp/zcode-sidebar-user-id/search-open-390.png`
- `/tmp/zcode-sidebar-user-id/account-long-light-390.png`

其它双主题/宽度/ID 菜单截图同在 `/tmp/zcode-sidebar-user-id/`。最终行截图等待原菜单真正关闭；可见的 Tooltip 是原 focus 提示，不是新的菜单替代物。检查到行/标题/状态层次与搜索 scope/results 均可见，没有横向溢出。合成 fixture 的留白、记录 output 和时间戳不代表完整产品 shell。

## 未执行与风险

- 未执行 Root `pnpm typecheck`、Root `pnpm lint`、build、WDIO/Electron `command-center-focus`，遵守 Root 对共享 out 和编译的串行分工。scoped oxlint 通过不冒充 Root lint/typecheck 通过。
- `command-center-focus` 新 sm 合同依赖 Root-owned sidebar section/header 改动；已通过消息明确告知 Root 子 span/button 原显式 base 需要一并覆盖。保留原 resize/focus/forced-colors assertions，未因新视觉合同削弱它们。
- 浏览器 fixture 保留真实 UI 组件，但将 Host task 查询投影为空、platform/store/usage 边界隔离；因此本报告不宣称实际 Host 搜索、账号服务、订阅请求、remote owner/lease、Desktop continuous、手机 replayable、Thinking/tool/permission/runtime 等已通过集成验收。
- 在 390px Chrome 中验证不等于 iOS Safari、Windows 或 Linux 实机验证。
- 仍缺合法同状态官方 Claude 截图；没有像素一致率、Overlay/Difference 或 1:1 宣称。
- 过程中磁盘一度仅约 232Mi 可用，出现一次 transient `apply_patch` 写入失败；重试成功，无文件回退或任务外产物删除。最终 scoped 验证与浏览器正常完成。
