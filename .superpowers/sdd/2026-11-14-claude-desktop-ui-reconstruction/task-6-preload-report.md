# Task 6 Preload Closure Repair

Status: scoped repair and engineering verification complete. Actual native
Desktop startup, complete source builds, root typecheck/lint and packaging
remain with the Task 6 owner.

## Confirmed Cause

The supplied actual isolated Electron evidence is
`packages/desktop/.e2e-artifacts/desktop-e2e-20261114191645708-p35359-6f2e4c3586b043bf/cdr-startup-failure.json`.
It records `module not found: zod` from Electron's sandbox `preloadRequire` at
generated `preload/index.cjs`, with sandbox enabled, context isolation enabled
and node integration disabled. The preload aborts before exposing
`window.zcode`; renderer entry then rejects reading `printPageToPdf`, leaving
the React root blank. No timeout or onboarding hypothesis is needed.

Desktop now declares its already-used Zod 4.6.5 dependency to match shared's
schema declaration identity. tsup automatically externalizes declared package
dependencies, so the preload's inlined shared schemas retained an external
Zod require. Electron's sandbox preload boundary cannot resolve that package
from node_modules. The Desktop preload build configuration owns the closure.

```text
Desktop preload tsup config
  -> shared schemas + inlined Zod
  -> Electron sandbox require boundary
  -> contextBridge exposes window.zcode
  -> renderer module starts
```

## Scoped Change

- Updated the sandbox preload closure section of
  `docs/design/claude-desktop-reconstruction/build-validation.md` before the
  regression and implementation edits.
- Extended the existing explicitly registered engineering file
  `packages/desktop/test/tsupChunkIsolation.test.ts`; no App business test or
  new test-entry registration was introduced.
- Changed only preload `noExternal` in `packages/desktop/tsup.config.ts` from
  shared alone to shared plus Zod. The Chinese bugfix comment explains tsup's
  default externalization versus Electron sandbox preloadRequire.

The regression invokes real tsup with the real configured eight preload
entries and shared runtime schemas in both development and production modes.
Subprocess cwd remains Desktop, so package dependency externalization is
exercised. Outputs are disposable OS temporary directories removed in finally.
Only output location, watch/silent mode and the build-ready callback are
overridden; no shared out, ready marker, build metadata, Agent output or E2E
cache is written.

The real index CJS artifact executes in a VM with a sandbox-style require
allowlist for Electron and its allowed events/timers/url built-ins. Electron
bridge/IPC surfaces are controlled fixtures; schema implementation is real.
Assertions verify `printPageToPdf` bridge exposure, one valid original
MessagePort transfer, and closing ports for empty, numeric and unexpected-field
database startup payloads. Production artifacts must contain no sourcemap.
There are no source-text or new-constant assertions for this regression.

## RED / GREEN Evidence

All commands use fixed Node 24.14.0 by prepending
`/Users/xiatian/Library/Caches/pnpm/dlx/977832edbd9a8914f7f21ebca269f54874e0d64a4b3a6089477f57b8e0f8c856/1a1da8902ce-c585/node_modules/node/bin`
to PATH.

Command:
`pnpm test:engineering packages/desktop/test/tsupChunkIsolation.test.ts`.

- RED, before config edit: exit 1, 2 failed / 18 passed. Both development and
  production assertions received `Error: module not found: zod` instead of
  successful preload startup. This reproduces the confirmed sandbox failure
  through actual fresh bundler outputs.
- First post-fix run: the external Zod failure disappeared; the Node VM fixture
  lacked browser's standard URL global and reported:
  `ReferenceError: URL is not defined`. Added actual URL/URLSearchParams globals
  to the fixture only.
  Runtime code and require restrictions were not weakened.
- GREEN: exit 0, 20 passed / 0 failed in 6.04 seconds. Both actual fresh preload
  modes execute and satisfy bridge/validation expectations.

## Scoped Checks

- `node scripts/check-workspace-freshness.mjs`: passed; current branch has no
  tracking branch and is 0 behind origin/main.
- `pnpm architecture:check --changed`, before edits: passed, violations 0 /
  baseline 0 / new 0.
- `pnpm exec oxlint packages/desktop/tsup.config.ts packages/desktop/test/tsupChunkIsolation.test.ts`:
  passed, 0 warnings / 0 errors.
- Initial scoped oxfmt check found only new test formatting; ran the repository
  formatter solely on that owned test file.
- `pnpm architecture:check --changed`, after edits: passed, violations 0 /
  baseline 0 / new 0.
- Final formatted test rerun: passed, 20/20 tests in 7.06 seconds.
- Final scoped oxlint: passed, 0 warnings / 0 errors.
- Final code/spec format check: passed; report-only formatting was corrected
  with the repository formatter before its final scoped check.
- `git diff --check` for the owned code, regression and spec: passed.

## Preserved Boundaries And Risks

Zod manifests/lockfile and shared validation schemas are untouched. Main,
Host, scheduler and plugin IIFE externalization remain untouched. Sandbox,
context isolation, node integration, CJS targets, production minification,
source-map policy, ready-hook ordering, renderer/platform APIs, protocol,
Runtime and Host routing are unchanged.

This harness verifies bundle closure and actual schema behavior under the
restricted loader, not Electron contextBridge cloning, native UI startup,
visual fidelity, full packaging or mobile replay semantics. Root must generate
fresh full Desktop/Agent bundles and execute actual isolated Electron
acceptance. Full `pnpm typecheck` and `pnpm lint` are deliberately not run by
this worker because root owns shared checks and build outputs. No dependency
install, commit, push, reset, user profile or credential access was performed.
