# Task 6: align E2E startup with current product

Read this first. These are bounded requirements and ownership.

## Confirmed Cause

Preload has been repaired. Current native run
`packages/desktop/.e2e-artifacts/desktop-e2e-20261114192647983-p43778-ba83db2bc88e34a6/cdr-startup-failure.json`
shows loaded renderer entry, no preload errors, and the actual direct API-key
form. No CDR assertion executed.

Two current E2E mismatches:

- WDIO/desktop helpers seed `.zcode/v2`; current Host/Main services paths use
  `.xbuild/v2`. Existing `resolveE2EStorageRoot` must be the single E2E
  derivation owner, used by launcher and helpers. `ZCODE_DATA_BASE_DIR`
  overrides the base, not the suffix.
- Current WelcomeScreen directly selects API-key form and has removed the
  chooser. `ensureV4ShellReady` waits for onboarding/settings then detects only
  the removed chooser; `loginWithApiKey` unconditionally clicks that chooser.

Spec-first contract was added to
`docs/testing/conversation-session-e2e-development-workflow.md`,
section "当前隔离数据根与登录表面（2026-11-15）".

## Ownership

- `packages/desktop/wdio.conf.ts`, only E2E root derivation/import.
- `packages/desktop/test/e2e/helpers/e2e-runtime-paths.ts`.
- `packages/desktop/test/e2e/helpers/desktop-app.ts`, only path derivation.
- `packages/desktop/test/e2e/helpers/v4-conversation.ts`, startup/form detection
  and existing login UI helper only.
- `occupation-onboarding.ts` only if a shared existing readiness contract
  requires it; do not broaden unrelated callers' "ready" meaning.
- Current admitted engineering tests:
  `packages/desktop/test/e2eRuntimePaths.test.ts`,
  `e2eConversationPreparation.test.ts`, `e2eStartupCredentials.test.ts`.
- Report:
  `.superpowers/sdd/2026-11-14-claude-desktop-ui-reconstruction/task-6-e2e-startup-report.md`.

You are not alone in the codebase. Root owns the pending native CDR test and
all native/build operations; shared UI and pane owners work in other files.
Preserve all other source/package/lockfile edits.

## Workflow

1. Inspect actual current paths, startup helpers and admitted engineering
   regressions. No production code modifications.
2. Update regression expectations and add behavioral current-form/setup tests
   first. Run RED: current root mismatch and actual direct-form readiness,
   not an invalid fixture or missing import.
3. Align the existing E2E root resolver to current `.xbuild`; derive launcher
   and app helper roots from it. Preserve isolated-home precedence, cwd,
   child ownership, cleanup, workspace runtime fixture path `.zcode-e2e`,
   model/provider seed policy and remote identities.
4. Detect actual direct API-key form before onboarding/project readiness,
   operate current visible input/Continue when required. A ready seeded
   shell must not invoke login. No timeout-based routing, larger timeout,
   speculative retries, skipShellReady/skipProvider compensation, fake
   credentials policy or direct store mutation. Any legacy chooser handling
   must not be mandatory for current direct form and must have a concrete
   compatibility reason; do not restore a removed product UI.
5. Keep empty-draft/provider preparation ordering and reuse behavior intact.
   Add exact pending CDR spec to anonymous/unregistered startup-credentials
   regression; do not change default credentials policy.
6. Run covering engineering tests GREEN; scoped lint/format/architecture.

Root owns full typecheck/lint, builds, native WDIO and packaging. Do not run
these or overwrite shared out. Engineering tests must keep disposable data
isolated. No installs, commits, pushes, resets or profile access.

Pinned Node bin:
`/Users/xiatian/Library/Caches/pnpm/dlx/977832edbd9a8914f7f21ebca269f54874e0d64a4b3a6089477f57b8e0f8c856/1a1da8902ce-c585/node_modules/node/bin`.

Follow debugging/TDD/architecture/E2E skills. Manual apply_patch; succinct
Chinese comments explain causes and repair basis.

Write confirmed cause, exact changes, RED/GREEN commands/output/exit and
residual risks to your report. Return only concise status/tests/files/concerns.
Do not claim native CDR startup from engineering helper tests.
