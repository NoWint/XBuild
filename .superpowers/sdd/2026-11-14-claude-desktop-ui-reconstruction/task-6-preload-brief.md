# Task 6 Subtask: sandboxed preload dependency closure

Read this first. These are your bounded requirements.

## Confirmed Evidence

Actual isolated Electron run:
`packages/desktop/.e2e-artifacts/desktop-e2e-20261114191645708-p35359-6f2e4c3586b043bf/cdr-startup-failure.json`.

Electron emitted `preload-error` with `module not found: zod` at the generated
`preload/index.cjs`. The window uses sandbox=true, nodeIntegration=false,
contextIsolation=true. React has an empty root and the entry module rejects
when `desktopBrowserPlatformBridge` reads the missing `window.zcode`.

Root declared Desktop's already-used exact Zod dependency to repair exported
schema declaration identity. `tsup` now externalizes that dependency; the
sandboxed CJS preload contains external `require("zod")`, which is unsupported
by Electron's preloadRequire. Do not "repair" the renderer with optional
window.zcode accesses or disable the sandbox.

## Ownership

- `packages/desktop/tsup.config.ts`, preload bundle configuration only.
- A focused engineering regression in the existing appropriate engineering
  test directory, following actual current entrypoints.
- The sandbox preload closure section of
  `docs/design/claude-desktop-reconstruction/build-validation.md`.
- Report:
  `.superpowers/sdd/2026-11-14-claude-desktop-ui-reconstruction/task-6-preload-report.md`.

You are not alone in the dirty codebase. Do not revert unrelated DSH work,
package or lockfile changes. Do not edit renderer/platform APIs, Runtime,
Host logic, protocol, UI, E2E helpers or pending CDR case. Root owns those.

## Requirements

1. Read current build configuration and engineering tests. Update the spec
   before changing the preload configuration.
2. Add and run a behavioral engineering regression RED: exercise the actual
   configured preload bundler against its real imported validation schema
   dependency, and prove it is usable within the existing Electron sandbox
   require boundary. Avoid source-text substring tests or a test that merely
   asserts a new constant.
3. Make the minimal preload-only dependency bundling correction using the
   existing config. Keep shared/desktop Zod 4.6.5 identity and all runtime
   schemas intact. Other entrypoints retain their current externalization.
4. Preserve sandbox, context isolation, nodeIntegration=false, production
   minification, no source maps, build ordering, and security options.
5. Run the regression GREEN and scoped checks. Chinese bugfix comment should
   explain externalized Zod versus sandbox preloadRequire.

Root owns real full Desktop/Agent builds, root typecheck/lint, WDIO and
packaging. Do not run or overwrite those shared outputs yourself; engineering
test bundles must go to disposable directories. Do not install dependencies.
Use Node 24.14.0 in:
`/Users/xiatian/Library/Caches/pnpm/dlx/977832edbd9a8914f7f21ebca269f54874e0d64a4b3a6089477f57b8e0f8c856/1a1da8902ce-c585/node_modules/node/bin`.

No commits, pushes, resets, profile access or credential access. Manual edits
use apply_patch. Read applicable architecture-governance, debugging and TDD
skills yourself. Root's current architecture baseline is zero violations.

Write full cause, RED/GREEN commands/results, scoped changes and risks to
your report; return concise status/test summary/changed files/concerns. Do not
claim actual native UI startup from a bundler harness alone.
