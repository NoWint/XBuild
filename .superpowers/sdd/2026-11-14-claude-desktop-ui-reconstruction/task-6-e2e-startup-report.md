# Task 6: E2E startup alignment report

日期：2026-11-15。范围仅为既有 E2E launcher、路径 helper、V4 启动准备和已准入工程回归。
规格依据：`docs/testing/conversation-session-e2e-development-workflow.md`
“当前隔离数据根与登录表面（2026-11-15）”；实现前该合同已存在。

## 已确认原因

- 原生 artifact
  `packages/desktop/.e2e-artifacts/desktop-e2e-20261114192647983-p43778-ba83db2bc88e34a6/cdr-startup-failure.json`
  显示 renderer entry 为 `loaded`、preload errors 为 `[]`。当前页面是可见
  `login-api-key-input` 与 `login-api-key-continue-button`，没有已移除的 chooser。
  该运行未执行 CDR 产品断言，不据此声明 CDR 通过。
- 当前 `packages/services/src/paths.ts` 的 `getZCodeDataRootDir()` 返回
  `<base>/.xbuild`；Main bootstrap 同样读 `.xbuild/v2/setting.json`。
  E2E resolver、WDIO 与 Desktop helper 原先各自使用 `.zcode`，使 provider、
  settings、credentials seeds 缺席于 Host 实际读取的配置目录。
- `ensureV4ShellReady` 原先先等待 onboarding/settings，失败后仅检测旧 chooser；
  `loginWithApiKey` 又无条件点击旧 chooser。直接表单既不能满足第一个等待，
  也不能走其错误恢复分支。
- 工程 RED 实际复现旧根与直接表单失败，没有修改 Runtime、认证服务或生产 paths。

## 修改

1. `packages/desktop/test/e2e/helpers/e2e-runtime-paths.ts`
   的既有 `resolveE2EStorageRoot(home)` 统一派生 `.xbuild`。
2. `packages/desktop/wdio.conf.ts` 与
   `packages/desktop/test/e2e/helpers/desktop-app.ts`
   复用现有 home/storage resolver，不复制第二份 seed。home 优先级保持
   `ZCODE_E2E_HOME_DIR > ZCODE_DATA_BASE_DIR > ZCODE_DESKTOP_HOME_DIR > .e2e-home`，
   相对路径按 launcher/worker cwd 正规化。
3. `packages/desktop/test/e2e/helpers/v4-conversation.ts`
   在首个 readiness 等待中识别可见 direct form、onboarding 或 settings。
   只有实际 direct form 才通过现有 input/Continue helper 登录；隐藏表单和已就绪
   seeded shell 不登录。删除强制 chooser 步骤，不保留无现实消费者的兼容分支。
4. 三个现行准入工程回归文件覆盖真实隔离配置文件位置、HOME 优先级、直接表单、
   ready/hidden-form/onboarding 表面、既有空草稿复用与 provider 顺序。
   `e2eStartupCredentials.test.ts` 精确加入 CDR pending 路径，仍断言匿名 `{}`，
   未修改任何默认 credentials 策略。

所有权与事件顺序：

```text
runner/child owned isolated base
  -> resolveE2EHomeDir
  -> resolveE2EStorageRoot (.xbuild)
  -> launcher seeds / Desktop helper diagnostics and cleanup
  -> existing Host/Main production paths read the same root

visible startup surface
  -> existing UI input/Continue only when direct form
  -> existing onboarding UI completion
  -> fixture project ready
  -> empty fixture draft reuse or existing project-level draft creation
  -> existing provider preparation
  -> existing model/thought selection
```

未改 child 生命周期、HOME 清理所有权、远端 identity、工作区 runtime fixture
`ZCodeProject/.zcode-e2e`、accepted queue、Desktop/mobile delivery 或任何生产状态所有者。
未修改 `occupation-onboarding.ts`，未扩大其现有“ready”含义。

## RED / GREEN

所有下列定向命令使用 Node 24.14.0 pinned bin：

```text
/Users/xiatian/Library/Caches/pnpm/dlx/977832edbd9a8914f7f21ebca269f54874e0d64a4b3a6089477f57b8e0f8c856/1a1da8902ce-c585/node_modules/node/bin
```

实际 RED / GREEN 命令相同：

```sh
PATH="/Users/xiatian/Library/Caches/pnpm/dlx/977832edbd9a8914f7f21ebca269f54874e0d64a4b3a6089477f57b8e0f8c856/1a1da8902ce-c585/node_modules/node/bin:$PATH" pnpm test:engineering packages/desktop/test/e2eRuntimePaths.test.ts packages/desktop/test/e2eConversationPreparation.test.ts packages/desktop/test/e2eStartupCredentials.test.ts
```

- RED：exit 1；`2 failed | 1 passed` files，`8 failed | 69 passed` tests。
  六项配置位置/suffix 失败收到 `.zcode` 而非 `.xbuild`，真实配置读取报
  `.xbuild/v2/setting.json` `ENOENT`；两项直接表单分别报
  `欢迎页没有出现 API Key 登录入口: missing` 和
  `API Key form does not expose onboarding or shell readiness`。
- 首次实现后：exit 1；`2 failed | 75 passed`。根已通过，真实 input helper 到达
  其既有 `browser.pause(50)` 时测试替身缺少 `pause`。仅补替身该接口，
  未修改产品或实际 helper 等待；报告不把该中间运行写成通过。
- GREEN：exit 0；`3 passed` files，`78 passed` tests。
- 格式整理后最终重新运行：exit 0；`3 passed` files，`78 passed` tests；
  Vitest Start `03:43:27`，Duration `1.34s`。

## 门禁

- `node scripts/check-workspace-freshness.mjs`：exit 0；
  branch 无 tracking 因此跳过 behind-remote，relative `origin/main` ahead 0 / behind 0。
  此起点命令使用当前 shell Node 26.7.0；工程回归和最终 scoped 门禁均显式使用 pinned Node。
- 实现前与实现后 `pnpm architecture:check --changed`：exit 0；
  `architecture: OK`，violations/baseline/new 均为 0。
- pinned `pnpm exec oxlint`，参数为本次七个代码文件：
  exit 0，0 errors、2 条既有 WDIO unused warnings
  (`seedDeleteAllArchivedTasksFixture`、`resolveActiveE2EProviderEnv(specs)`)。
  本次 root helper 移除造成的 unused `resolve` import 已清理。
- pinned `pnpm exec oxfmt --check`，参数为本次七个代码文件：
  最终 exit 0，`All matched files use the correct format`。
  初次报告两个格式文件后仅整理本次改动。
- `git diff --check --` 同七个文件：exit 0，无输出。

七个代码文件为：

```text
packages/desktop/wdio.conf.ts
packages/desktop/test/e2e/helpers/e2e-runtime-paths.ts
packages/desktop/test/e2e/helpers/desktop-app.ts
packages/desktop/test/e2e/helpers/v4-conversation.ts
packages/desktop/test/e2eRuntimePaths.test.ts
packages/desktop/test/e2eConversationPreparation.test.ts
packages/desktop/test/e2eStartupCredentials.test.ts
```

## 未完成证据与风险

- Root 独占完整 typecheck/lint、E2E typecheck、共享构建、原生 WDIO 和 packaging；
  本 worker 未运行或声明这些通过。必须以 Root 后续结果为准。
- 工程回归使用真实 DOM input/click helper 和 disposable `mkdtemp` 文件，
  项目/provider/onboarding 边界仍是测试替身；不替代真实 Host/UI 冷启动。
- 已通知 Root：`desktop-app.ts` 的既有 workspace readiness probe 另有
  `endsWith("/.zcode/workspace/default")` suffix-only fallback。
  当前 `activeWorkspacePath === expectedPath` owner 判断仍可覆盖新路径；
  为遵守“只修改路径派生”边界未扩大该 readiness 逻辑。
- WDIO 中不相关旧 `.zcode` 注释和 workspace-local fixture 名称未批量重写；
  对其他 E2E 用例的完整影响须由既有回放验证确认。
- 没有安装、提交、推送、reset、访问真实用户 profile 或修改其他 worker 文件。
