# CLI DSH protocol wiring checkpoint

2026-11-15. Bounded protocol wiring implementation and regressions are ready for
root review. This checkpoint is not a Desktop/SEA delivery or persistent-data
maintenance compatibility claim. No commits, branches, worktrees or unrelated
source changes were made.

## Implemented

- `ZCodeProtocolAgentServer.handleMessage` now routes strict shared DSH dispatch,
  validates generic and overview/attach/replay result shapes, and subscribes once
  to validated `plugins/dsh/event` envelopes. Original successful native JSON,
  binary response data and event payloads are preserved.
- Ordinary ZCode and malformed DSH traffic leave the controller lazy. Concurrent
  first requests share one factory result. Disconnect/shutdown close admission
  synchronously; late factories are drained and shut down without subscribing or
  becoming callable. Late requests receive stable closed diagnostics.
- The production entrypoint injects the factory using the already resolved
  `protocolCliStorageRoot`. The controller owns every dispatch operation,
  including prepare before a domainId exists, catalogs and update. Owner and
  caller cancellation are combined. Shutdown aborts admission and cancellable IO,
  drains already-admitted filesystem IO and mutations, then awaits native stop.
- Package staging checks cancellation after final digest IO and before revision
  metadata and domain-pointer admission. Atomic writes already admitted before
  close are drained; no timeout was added to disguise synchronization.
- Default assembly verifies actual pinned DSH/Cordis metadata and the declared
  native dependency closure within explicit trusted locations. Only dependencies
  resolvable from the installation anchor are advertised for peer fallback.
  `installationAnchor` and `runtimeDependencyRoot` share a directory. Public HTTPS
  and controlled pnpm adapters are used; no user PATH/global DSH lookup is allowed.
- Native UI path authorization uses the worker's standard URL pathname semantics,
  retaining the original request. Raw upstream diagnostic messages are replaced
  with stable code-indexed reasons; successful SDK/tool payloads are unchanged.
- Failed native cleanup remains visible and blocks unsafe lifecycle retries in
  the current controller. This volatile diagnostic is NOT deletion authority.
  All current no-port `uninstall(deleteData: true)` requests fail closed with
  `DSH_NATIVE_DATA_MAINTENANCE_UNAVAILABLE` before lease revocation or persistence.
- The already approved server max-lines warning now matches CLI-relative cwd
  paths. The regression verifies other files and non-line errors still block.

```text
stdio request -> strict schema -> lazy controller -> verified package/native
close         -> stop admission -> owner abort -> drain operations -> native stop
late factory  -----------------------------------> shutdown, never subscribe
data deletion -> native maintenance owner required -> unavailable => no effects
```

## RED Evidence

All RED failures were assertions on expected missing behavior, not import errors.

1. Actual server returned `-32601 Method not found: plugins/dsh/dispatch`; real
   prepare subprocess survived awaited controller shutdown; default factory was
   absent. Initial protocol file: 3 expected failures, exit 1.
2. Expanded real-native suite found two late requests throwing the generic
   `assertServing` error outside error conversion. Fixed with stable DSH refusal.
3. Real package digest IO followed by owner abort still published prepare/update
   records: 2 expected adapter failures, exit 1. Existing revision retention is
   now asserted for the update case.
4. A real default launcher plugin peering on `dsh-tools` and
   `dsh-session-persistence-jsonl` failed install with the direct-dependency-only
   inventory. Declared, version-verified native closure traversal fixed it.
5. Three URL-normalized untrusted UI paths reached the real native fetch route
   and returned native 404 receipts instead of `DSH_UI_NOT_AUTHORIZED`.
6. The real `DshDomainError` projection leaked fictional Bearer/custom credential
   tails despite regex redaction. Code-indexed diagnostics fixed that boundary.
7. Real native cleanup failure created a durable quarantined owner marker, then
   retry `uninstall(deleteData: true)` returned `{ removed: true }`. Current
   no-maintenance-port dispatch now refuses deletion before side effects.
8. Real cwd-aware engineering lint fixture failed because server max-lines was an
   error instead of the approved warning. Exact relative-path counterpart fixed
   it without disabling other files or non-line diagnostics.

## Fresh Verification

All commands used Node 24.14.0 via:
`env PATH="/Users/xiatian/.npm/_npx/3e062c1ecdbab29f/node_modules/node/bin:$PATH"`.

- Workspace freshness: exit 0, baseline fresh; no remote tracking branch notice.
- Architecture baseline and final `pnpm architecture:check --changed`: exit 0,
  zero violations, zero baseline/new violations.
- `pnpm --filter @zcode/bootstrap exec vitest run tests/dsh-protocol-wiring.test.ts tests/dsh-controller.test.ts tests/dsh-carrier-schema.test.ts`:
  **27/27 passed**, 3 files, exit 0, 13.00 seconds.
- One earlier combined run was **25 passed / 1 timeout** in the existing retained
  revision rollback test at its unchanged 30-second deadline. A focused rerun
  passed in 1.09 seconds; the final unchanged combined command passed all 27.
  No timeout or retry workaround was introduced. Cause of the one transient
  timeout is unconfirmed; retain it as a reproducibility risk.
- `pnpm --filter @zcode/adapters exec vitest run tests/dsh-lifecycle-ports.test.ts tests/dsh-packages.test.ts tests/dsh-review-regressions.test.ts tests/dsh-store.test.ts`:
  **47/47 passed**, 4 files, exit 0. Focused guard suite also passed 20/20.
- `node --test scripts/test/cli-lint-admission.test.mjs`: **4/4 passed**, exit 0.
- Bootstrap scoped typecheck and build: exit 0. Adapters build: exit 0.
- Bootstrap scoped oxlint from bootstrap cwd with the root config and
  `--no-ignore`: exit 0, **0 errors / 2 warnings**: existing unused
  `ZCodeSessionMode` import and approved server max-lines warning.
- Adapter owned-source/regression scoped oxlint: exit 0, no diagnostics.
- Initial root-cwd scoped lint attempt scanned zero files due the repository's
  CLI ignore patterns and exited 1. It was not counted as lint success; verified
  package-cwd commands were used afterward.
- SQLite experimental warnings were emitted by CLI test imports. Full root
  typecheck/lint gates and Desktop packaging were not run by this agent; root
  owns those checks.
- Whole-worktree `git diff --check` exited 2 for an unrelated existing blank line
  at EOF in `packages/ui/src/styles.css`; it was preserved. Review-patch parsing
  via `git apply --numstat` succeeded and contains only the 15 owned paths.

## Delivery And Owner Port Requirements

Development Node assembly is exercised with real pinned pnpm installing an
offline local dependency, transitive native peers and real native activation.
Root added bootstrap's direct `pnpm: "10.33.2"` dependency. Its public package
export is `require.resolve("pnpm")`, not `pnpm/package.json` or its bin subpath.

The staged companion root must deliver `@zcode/dsh-runtime/package.json`,
`dist/index.js`, `dist/worker.js`, `dist/worker-entry.js`, its complete native
`node_modules` closure and `node_modules/pnpm/{package.json,bin/pnpm.cjs}`.
Runtime ESM must remain external to the CLI CJS bundle. Current Desktop staging
does not provide this companion closure; missing assets return
`DSH_DISTRIBUTION_UNAVAILABLE`.

Electron worker mode explicitly sets `ELECTRON_RUN_AS_NODE=1`. The current
controlled package command excludes that environment key, so this launcher
requires an explicitly staged standalone Node executable at `bin/node`
(`bin/node.exe` on Windows) for package operations. Current Desktop only carries
Electron and does not deliver that executable. This is an undelivered controlled
launcher mode, NOT an ambient user Node dependency. SEA is explicitly rejected;
no SEA worker/bootstrap assets were staged or exercised. Windows/Linux/native
Desktop packaging compatibility is not claimed.

Pending runtime owner port expectation:

```ts
withDshDataMaintenance(
  { domainId, workspace, dataDirectory },
  async () => packages.uninstall(domainId, scope, { deleteData: true }),
);
```

The actual public type/name remains root-owned. This must use the SAME persistent
native DataOwnership truth and canonical scope/path binding as native startup,
reject active/quarantined/unknown ownership, hold exclusive admission across the
entire deletion, release on callback failure/success, and serialize against
concurrent native start/restart. A controller-local boolean cannot grant it.
Before the no-port guard, source inspection showed a fresh controller would not
inherit the failed-cleanup map and package uninstall ignores native markers.
Fresh-controller destructive maintenance/race acceptance remains for the next
sequential native-owner task and subsequent wiring resume.

## Remote Scope Evidence

The real server/native attachment regression rejects a foreign
`workspaceIdentity`, changed `remoteSessionId` and forged token without changing
the original attachment or bytes. Durable remoteSessionId scoping and trust
defaults were preserved. Actual transport re-pair/reconnect persistence migration
was not executed; no reconnect compatibility success is claimed.

## Review Boundary

`protocol-wiring-baseline/` captured all pre-existing controller files, server,
server-types and entrypoint at dispatch, including the untracked controller.
Extended store/regression and lint config/engineering baselines were captured
before those owned edits. `protocol-wiring-review.patch` is generated relative
to these snapshots plus owned new files, not a whole-worktree diff. It excludes
root-owned manifests/lockfile/policy, all runtime changes and unrelated UI work.

Ready for root review and idle handoff. Resume after the public runtime
maintenance lease exists to bind default assembly and add fresh-controller,
conditional deletion and concurrent-start acceptance.
