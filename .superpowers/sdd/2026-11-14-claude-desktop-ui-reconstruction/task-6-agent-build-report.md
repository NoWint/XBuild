# Task 6 - Native Agent Build Validation

Date: 2026-11-15 (Asia/Shanghai).
Final status: **DONE_WITH_CONCERNS**. The repaired current-source Agent chain
and staging completed with exit 0; clean-build DSH ordering and native CUA
availability remain explicitly bounded concerns.

## Successful Rebuild After Root-Owned Repair

Root updated the build spec, declared Core's existing direct Zod 4.6.5 use,
and completed dependency assembly. This worker did not edit that repair.
Before rebuilding, an assertion-based package-scoped resolver check exited 0:
Core and shared both declare and actually resolve their local Zod 4.6.5.
Evidence: `.e2e-artifacts/claude-reconstruction-agent-build/zod-resolution-evidence-repaired.jsonl`.

Using the exact environment prefix documented below:

| Command / check | Exit | Evidence |
| --- | --- | --- |
| `node scripts/check-workspace-freshness.mjs` | 0 | Fresh baseline, ahead 0 / behind 0; no upstream tracking branch. |
| Package-scoped `createRequire` assertions for Core/shared Zod | 0 | Both exact `4.6.5`; strict CLI dedupe guard unchanged. |
| `node scripts/build-desktop-agent-cli.mjs > .e2e-artifacts/claude-reconstruction-agent-build/desktop-agent-build-repaired.log 2>&1` | 0 | All dependencies, nine required runtimes, CLI esbuild, and dev staging completed. |
| `node --check apps/zcode-cli/packages/cli/dist/zcode.cjs > .e2e-artifacts/claude-reconstruction-agent-build/cli-syntax-check.log 2>&1` | 0 | Actual new CLI parses. This is not a session/runtime test. |
| Artifact/meta/hash assertions | 0 | Nineteen nonempty asset files; nine required runtime entries; source/staged CLI and node_repl hashes agree; valid platform/runtime metadata; executable CLI; no desktop sourcemap. |
| Current CUA producer inspection | 0 | Installed `@zcode/zcode-cua` 0.6.5, `placeholder: true`, no Sharp dependency. |

No new Zod guard errors were emitted. Esbuild printed its normal 14.7 MB
bundle-size marker; there were no compiler/plugin warning diagnostics.
The current DSH runtime compiled entry (`18:14:26Z`) is newer than all current
runtime source files (latest `16:43:15Z`), so the separately executed DSH
prebuild remains current after the Core-only dependency repair.

New CLI and staged Agent:

| Asset | Bytes | UTC mtime | SHA-256 |
| --- | --- | --- | --- |
| `apps/zcode-cli/packages/cli/dist/zcode.cjs` | 15385787 | `2026-11-14T18:33:48.364Z` | `9a68bb11d6793f568772eb3045c75e990503d0d14f53b46a21fe52ec1c333f47` |
| `packages/desktop/bundled-agents/darwin-arm64/glm/zcode.cjs` | 15385787 | `2026-11-14T18:33:48.578Z` | `9a68bb11d6793f568772eb3045c75e990503d0d14f53b46a21fe52ec1c333f47` |
| Source `node-repl-host/dist/mcp/server.js` | 3210999 | `2026-11-14T18:33:37.541Z` | `78ca1da38c2fac7243f4c42522daa96f205211e012e8ea3b856906bc590c43a3` |
| Staged `glm/packages/node-repl-host/dist/mcp/server.js` | 3210999 | `2026-11-14T18:33:48.608Z` | `78ca1da38c2fac7243f4c42522daa96f205211e012e8ea3b856906bc590c43a3` |

All nine required runtime build/file contracts were re-executed and checked:

| Package directory under `apps/zcode-cli/packages` | Required file | UTC mtime |
| --- | --- | --- |
| `android-emulator-plugin` | `dist/mcp/server.js` | `2026-11-14T18:33:29.735Z` |
| `ios-simulator-plugin` | `dist/mcp/server.js` | `2026-11-14T18:33:32.079Z` |
| `node-repl-host` | `dist/mcp/server.js` | `2026-11-14T18:33:37.541Z` |
| `browser-use-plugin` | `scripts/browser-client.mjs` | `2026-11-14T18:33:38.758Z` |
| `documents-plugin` | `dist/server.mjs` | `2026-11-14T18:33:39.693Z` |
| `pdf-plugin` | `dist/server.mjs` | `2026-11-14T18:33:41.394Z` |
| `presentations-plugin` | `dist/server.mjs` | `2026-11-14T18:33:42.715Z` |
| `spreadsheets-plugin` | `dist/server.mjs` | `2026-11-14T18:33:44.441Z` |
| `zcode-site-plugin` | `dist/server.mjs` | `2026-11-14T18:33:45.575Z` |

Absolute paths, sizes, mtimes, complete SHA-256 values, DSH worker/worker-entry
files, Core/bootstrap compiled entries, and final assertion results are in:

`/Users/xiatian/Desktop/projects/Xbuild/.e2e-artifacts/claude-reconstruction-agent-build/asset-manifest-repaired.jsonl`

The CUA producer is an open-source placeholder and declares no Sharp.
The existing staging contract therefore does not require Sharp/libvips here;
the absence of native Computer Use is not treated as a verified native
capability. `cua-producer-evidence.json` records the actual producer flags.
This is required build/file closure evidence, not execution of every MCP
server, native CUA interaction, package signing, or standalone packaged closure.

Root reported the existing CLI build engineering regression as 12/12 passed;
this worker did not rerun or independently claim that test result. All of this
worker's necessary execution sessions ended before the final report update.

The original failed attempt and its diagnostic evidence follow for provenance.

## Scope and Environment

- Repository: `/Users/xiatian/Desktop/projects/Xbuild`.
- Built only Agent workspace dependencies, required plugin runtimes, and the desktop-facing CLI entry. No Desktop Main/Host/Renderer build, root typecheck/lint, WDIO, or desktop packaging was run by this worker.
- Read the current reconstruction design spec and `docs/design/claude-desktop-reconstruction/build-validation.md` before building.
- Node: `v24.14.0`; pnpm: `10.33.2`, matching `mise.toml`.
- No install, dependency pruning, browser download, credential/profile access, commit, or push.
- No source, package manifest, lockfile, or build-script edits by this worker. Logs use a local `.gitignore` containing `*` inside the assigned artifact directory; no repository-wide ignore policy changed.

Exact environment prefix used for build commands:

```sh
env PATH=/Users/xiatian/Library/Caches/pnpm/dlx/977832edbd9a8914f7f21ebca269f54874e0d64a4b3a6089477f57b8e0f8c856/1a1da8902ce-c585/node_modules/node/bin:$PATH PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
```

All commands ran from the repository root.

## Initial Attempt Commands

| Command, after the environment prefix above | Exit | Evidence |
| --- | --- | --- |
| `node scripts/check-workspace-freshness.mjs` | 0 | Baseline fresh against `origin/main`: ahead 0 / behind 0; current branch has no tracking branch. |
| `node --version` | 0 | `v24.14.0` |
| `pnpm --version` | 0 | `10.33.2` |
| `pnpm --filter @zcode/dsh-runtime build > .e2e-artifacts/claude-reconstruction-agent-build/dsh-runtime-build.log 2>&1` | 0 | Current `build` entry is `tsc`. |
| `node scripts/build-desktop-agent-cli.mjs > .e2e-artifacts/claude-reconstruction-agent-build/desktop-agent-build.log 2>&1` | 1 | All ordered dependency/plugin builds completed, then `@zcode/cli build:desktop-agent` failed. |

Every build session exited before this report was written.

## Confirmed Progress

Current `bootstrap/src/dsh-controller/attachments.ts` imports the existing public `DshInvocation`; `dsh-runtime/src/contract.ts` exports it. No `DshDomainInvocation` reference remains in the inspected current bootstrap/runtime/contracts sources. This round's bootstrap `tsc` succeeded, so the previous missing-type failure did not recur.

The existing desktop Agent script does not include `@zcode/dsh-runtime` in `cliWorkspaceBuilds`, although bootstrap declares it as a dependency. The explicitly requested prebuild supplied its current `dist` without changing the script. This is a reproducibility concern for a clean build, not a claim that the script alone works.

The script completed `shared-types`, `contracts`, `dynamic-workflow`, `dynamic-workflow-runtime`, `core`, `adapters`, `i18n`, `telemetry`, and `bootstrap`, then all nine required plugin/runtime builds:

- Android emulator and iOS simulator MCP servers.
- node_repl host and Browser Use browser client.
- Documents, PDF, Presentations, Spreadsheets, and Sites servers.

Their actual required files exist and were captured with absolute path, size, UTC mtime, and SHA-256 in:

`/Users/xiatian/Desktop/projects/Xbuild/.e2e-artifacts/claude-reconstruction-agent-build/asset-manifest-failed-attempt.jsonl`

Representative fresh assets:

| Asset | UTC mtime | SHA-256 |
| --- | --- | --- |
| `apps/zcode-cli/packages/dsh-runtime/dist/index.js` | `2026-11-14T18:14:26.396Z` | `accf77338ddeb2f1a449dc1d111c034dbd15e38c49626ccad7fcd8b22b77b7e3` |
| `apps/zcode-cli/packages/bootstrap/dist/index.js` | `2026-11-14T18:15:26.359Z` | `2d64163e3e1ad9b47abba23cc5071cc399a6fdb820ede0497ef31b50ffec7970` |
| `apps/zcode-cli/packages/node-repl-host/dist/mcp/server.js` | `2026-11-14T18:15:38.013Z` | `78ca1da38c2fac7243f4c42522daa96f205211e012e8ea3b856906bc590c43a3` |

## Initial Blocker (Resolved By The Rebuild Above)

The final `pnpm --filter @zcode/cli build:desktop-agent` invokes the current `node scripts/build.mjs --desktop-agent`. Its `zcode-zod-dedupe` plugin refuses three imports:

```text
Expected Zod v4 4.6.5, found 4.6.6:
/Users/xiatian/Desktop/projects/Xbuild/node_modules/zod
```

The importers are `core/dist/tool/handlers/deferred-tool-call.js`, `core/dist/session-context/topic-resource.js`, and `core/dist/session-context/topic-archive.js`. All three corresponding current source files import `{ z } from "zod"` on line 1, while the current `core/package.json` has no direct `zod` dependency.

Package-scoped `createRequire` resolution confirms:

| Package | Declared Zod | Resolved Zod |
| --- | --- | --- |
| `@zcode/core` | none | Root installation, `4.6.6` |
| `@zcode/bootstrap` | `4.6.5` | Package-local installation, `4.6.5` |
| `@zcode/dsh-runtime` | `4.6.5` | Package-local installation, `4.6.5` |
| `@zcode/shared` | `4.6.5` | Package-local installation, `4.6.5` |
| `@zcode/desktop` | `4.6.5` | Package-local installation, `4.6.5` |

Exact resolver records: `/Users/xiatian/Desktop/projects/Xbuild/.e2e-artifacts/claude-reconstruction-agent-build/zod-resolution-evidence.jsonl`.

The existing `cli/tests/build.test.mjs` covers rejecting unexpected Zod v4 versions, equal-version deduplication, major/subpath/export-condition preservation, and duplicate physical-package rejection. Suggested root-owned repair/regression: update the build spec, declare core's already-used exact Zod dependency and reconcile its importer, verify its package-scoped resolution, retain the strict dedupe guard, then rerun the current CLI entry and full Agent chain. The clean-build DSH ordering omission also needs root-owned spec/regression consideration. No such repair was made by this worker.

## Initial Stale Assets and Remaining Unverified Work

The initial CLI failure occurred before `stageDevAgentBundle()`. At that time
the following files were **old**, not current-source build evidence. The
successful rebuild above has now replaced these files:

- `apps/zcode-cli/packages/cli/dist/zcode.cjs`: mtime `2026-10-31T14:24:34.130Z`.
- `packages/desktop/bundled-agents/darwin-arm64/glm/zcode.cjs`: mtime `2026-10-31T14:24:34.231Z`.
- Both have SHA-256 `da90c61e766547e2b6a90516390d3bded3a8d977c8d360a61026e364062978d1`.
- Staged node_repl MCP server is also old: mtime `2026-10-31T14:24:34.235Z`, SHA-256 `d70902184435e1d5f4a4bb9d88c4916e840b12a881bbdb614afa161fef17f6b5`.

No initial stale asset was presented as a current build. Native Agent startup,
runtime/projection acceptance, package signing, production `.app`, remote
replay, Windows/Linux execution, root typecheck/lint, and WDIO remain
unverified by this worker. The initial final Zod mismatch was a blocking
error, not a warning; it did not recur in the completed rebuild.
