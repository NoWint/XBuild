# Task 6: Clean Agent Build Order Report

## Status

Implemented the bounded build-order repair. The controlled engineering
regression passed all four cases; no actual Agent/Desktop build or Electron
acceptance was executed by this subtask.

## Confirmed Cause

- `apps/zcode-cli/packages/bootstrap/package.json` now publicly declares
  `@zcode/dsh-runtime: workspace:*`.
- Bootstrap's `src/dsh-controller/{controller,contract,attachments}.ts`
  import that package's exported types.
- `apps/zcode-cli/packages/dsh-runtime/package.json` exposes generated
  `dist/index.d.ts` and `dist/index.js` entries and builds them with `tsc`.
- The real `scripts/build-desktop-agent-cli.mjs` omitted DSH from
  `cliWorkspaceBuilds`. Both the normal pnpm path and bare-tsc
  bootstrap-with-remote path derive their commands from this list.
- A clean controlled workspace reproduced real Bootstrap compiler error
  `TS2307` in both explicit branches before the repair. Existing DSH `dist`
  or a separate DSH prebuild hid that missing build prerequisite.

No introduction commit is asserted; this evidence establishes the current
manifest/build-order mismatch, not when it first appeared.

## Files And Repair

- Spec:
  `docs/design/claude-desktop-reconstruction/build-validation.md`,
  section `Clean Agent Build Order`, written before implementation.
- Regression:
  `scripts/test/build-desktop-agent-cli.test.mjs`, a new narrow engineering
  subprocess test.
- Source:
  `scripts/build-desktop-agent-cli.mjs`.
- Report:
  `.superpowers/sdd/2026-11-14-claude-desktop-ui-reconstruction/task-6-build-order-report.md`.

The source repair adds `@zcode/dsh-runtime` / `dsh-runtime` immediately
before Bootstrap in the existing single ordered list. Its Chinese comment
states the missing generated entry and `TS2307` repair basis. No package,
lockfile, Runtime, protocol, UI, or progress-ledger edits were made.

The script's branch structure, dynamic-workflow generator, environment,
Turbo delegation, plugin runtime verification, Agent staging, and CUA
staging remain unchanged. The CLI Zod dedupe guard was not edited.

## Regression Method

The harness copies the real entry script, spawn helper, build-environment
resolver, and staging helpers into a disposable workspace. It retains the
actual DSH/Bootstrap package manifests, links the already-installed
TypeScript compiler, and starts with no DSH/Bootstrap `dist`.

The pnpm/native-plugin boundary uses controlled subprocess fixtures. Package
builds compile minimal TypeScript sources with the real compiler. Bootstrap
consumes the DSH public type export; the fixture CLI then imports DSH's
generated runtime entry, requires a newly emitted Bootstrap declaration,
and overwrites a deliberately stale CLI bundle. The real staging helper
must stage that fresh output.

Coverage:

1. Normal explicit build order reaches the available DSH public entry.
2. Bare-tsc bootstrap-with-remote does the same and runs the required
   dynamic-workflow generator.
3. Existing Turbo delegation leads to fresh staged output.
4. A controlled missing Android MCP artifact still blocks normal staging.

## Commands And Results

All Node commands used this fixed executable:

```text
/Users/xiatian/Library/Caches/pnpm/dlx/977832edbd9a8914f7f21ebca269f54874e0d64a4b3a6089477f57b8e0f8c856/1a1da8902ce-c585/node_modules/node/bin/node
```

Below, `$NODE` denotes that exact executable, not the shell's default Node.

### Baseline

```sh
$NODE scripts/check-workspace-freshness.mjs
```

Exit `0`: baseline fresh, ahead `0` / behind `0` relative to `origin/main`.
The branch has no upstream tracking branch, so the remote-tracking check
was explicitly skipped. Root reported a passing architecture baseline
before dispatch.

### RED

```sh
$NODE --test --test-name-pattern='^(normal|bare-tsc) clean workspace' scripts/test/build-desktop-agent-cli.test.mjs
```

Exit `1`: two tests, zero passed, two failed, duration `31141.894166ms`.
Both failures were the intended real compiler failure:

```text
src/index.ts(1,32): error TS2307: Cannot find module '@zcode/dsh-runtime' or its corresponding type declarations.
```

The normal path reported `pnpm --filter @zcode/bootstrap build failed with
code 1`. The bare-tsc path reported
`../../node_modules/typescript/bin/tsc failed with code 1`. These failures
preceded the production list edit.

### GREEN

```sh
$NODE --test scripts/test/build-desktop-agent-cli.test.mjs
```

Initial exit `0`: four tests passed, zero failed, duration `56389.3855ms`. This run
covered both explicit branches, Turbo staging, and the MCP artifact guard.
The final harness removes an empty-stderr assertion because the existing
Windows shell adapter may emit Node deprecation warnings; subprocess exit
success, actual compiled declarations, runtime import, and fresh staged
output remain the acceptance criteria.

The same complete command was rerun against the final harness: exit `0`,
four passed, zero failed, duration `48121.821208ms`.

### Scoped Gates

```sh
$NODE node_modules/oxlint/bin/oxlint scripts/build-desktop-agent-cli.mjs scripts/test/build-desktop-agent-cli.test.mjs --no-ignore
$NODE node_modules/oxfmt/bin/oxfmt --check scripts/build-desktop-agent-cli.mjs scripts/test/build-desktop-agent-cli.test.mjs docs/design/claude-desktop-reconstruction/build-validation.md
$NODE scripts/architecture/architecture-check.mjs check --changed
git diff --check -- scripts/build-desktop-agent-cli.mjs scripts/test/build-desktop-agent-cli.test.mjs docs/design/claude-desktop-reconstruction/build-validation.md
```

Each completed with exit `0`. Scoped lint: zero warnings/errors. Formatting:
all three files matched. Post-edit architecture: zero violations, zero
baseline violations, zero new violations. Tracked source diff: exactly one
ordered-list entry plus its cause comment; newly created spec/test/report
files were inspected directly because `git diff` omits untracked files.

## Residual Risks And Ownership

- This is a harness result, not proof of a clean actual Agent build.
  Full Agent/Desktop builds, root typecheck/lint, WDIO, and packaging remain
  root-owned and were deliberately not run here.
- Native/plugin build bodies, actual Turbo execution, production CLI
  esbuild, the Zod guard, and real Sharp/CUA staging are outside this
  controlled harness. Their entry-script call sites are unchanged.
- The regression ran on macOS arm64 with Node 24.14.0. Windows/Linux were
  not executed; the fixture supplies the existing platform-appropriate
  pnpm shim and symlink/junction conventions.
- The new file uses the established direct `node:test` engineering-script
  pattern and its explicit command is recorded in the spec. No unrelated
  Vitest admission manifest was edited.
- No commits, pushes, resets, dependency installation, or
  profile/credential access occurred.
