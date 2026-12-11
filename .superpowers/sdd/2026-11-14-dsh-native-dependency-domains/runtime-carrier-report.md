# Runtime Carrier Continuation Report

Status: carrier implementation verified; additional root-requested native Loader persistence regression confirmed and remains RED pending owner/trust design. No commits, worktrees, upstream edits, dependency reinstall, or unrelated restoration.

Final rerun note: current full suite has 35 tests; its last run returned 26 passed / 9 failed because disk filled mid-run. One failure is the known Loader persistence gap, eight are explicit ENOSPC fixture/startup failures. The earlier 34/34 carrier GREEN evidence below predates only the persistence characterization fixture/test; it is not represented as a fresh full-suite pass.

## Scope And Contract

- Owned `apps/zcode-cli/packages/dsh-runtime/**` and `scripts/test/cli-lint-admission.test.mjs`.
- Public `DshDomain.invoke(request, options?)` returns `{result: Promise<DshJson>, settled: Promise<void>, cancel(): void}`. Options contain optional signal and per-invocation `onHostRequest`; `request()` returns `result`.
- Supervisor retains one pending invocation through worker settlement, including after SDK/stream receipt. Host questions resolve through its exact requestId and answerer, not Session-name inference.
- Native command observers subscribe before original SDK execution; commandId-correlated `session.query.completed` precedes original `session/wait` over Agent and descendants. Cancellation awaits original native unwind. Ordinary prompts retain original wait.
- Peer operations use original Connection Peer registration/disposal. Fetch and real `TypertGateway.wireStream.open` share the selected Peer. Peer-local streamId correlation prevents cross-Peer collisions.
- Remote values, absent undefined items, failure code/message/details, uplink half-close, signal cancellation, and native iterator cleanup are preserved. Uplink is bounded to 262144 bytes and overflows with original `gateway/uplink-overflow`; outbound IPC sends are awaited.
- Host-owned `.xbuild-host-overlay.json` is asynchronously read, bounded/object-array validated before boot, and appended after Profile patches but before explicit SDK carrier mapping. Immutable source patches are never overwritten.
- Runtime index worker export is lazy; supervisor imports do not eagerly evaluate the native dependency graph. Existing `./worker` public export remains.
- Added exact `@deepseek-ai/dsh-api-gateway@0.2.2-rc.3` manifest dependency; root owns lockfile update. No upstream ABI version changed.
- Root explicitly requested `--config ../../../../.oxlintrc.json --no-ignore`: `--no-ignore` alone scans files but package-cwd oxlint has no root max-lines rule. No nested config or global ignore changes added.

```text
controller attachment -> internal peerId -> original Peer
                                   |-> same-Peer Fetch / real Gateway stream
                                   |-> peer-close -> abort -> iterator cleanup -> settlement

invocation owner -> original SDK -> receipt result
                -> correlated native command completion -> Agent/descendant wait -> settled
                -> exact invocation host answerer
```

## Environment And Baseline

Commands below used Node 24.14.0 through:

`env PATH=/Users/xiatian/.npm/_npx/3e062c1ecdbab29f/node_modules/node/bin:$PATH`

pnpm is the pinned 10.33.2. Initial `node scripts/check-workspace-freshness.mjs` exited 0: branch has no tracking branch, ahead 0 / behind 0 relative to origin/main. Root ran initial governance baseline. `pnpm architecture:context cli-dsh-runtime` succeeded; an earlier lookup of `dsh-runtime` failed because the managed id is `cli-dsh-runtime`.

## Red Evidence

1. `node --test scripts/test/cli-lint-admission.test.mjs`:
   - 2 passed / 1 failed.
   - Expected assertion: `runtime lint 必须扫描真实源码，不能被根 ignorePatterns 跳过`.
   - After only `--no-ignore`, real 801-line fixture still exited 0 (`undefined !== 1`); `oxlint --print-config` from package cwd confirmed max-lines absent. Root approved explicit root configuration.
2. `pnpm --filter @zcode/dsh-runtime test -- -t 'opens real Gateway|preserves original Remote|exposes separate prompt'`:
   - Because this forwards a separator, it ran all original tests: 3 failed / 23 passed.
   - First two failed with `DshDomainError: Invalid domain request` on `peer-open`.
   - Third failed with `TypeError: domain.invoke is not a function`.
3. `pnpm --filter @zcode/dsh-runtime exec vitest run tests/domain.test.ts -t 'keeps command receipts|Host-owned'`:
   - 5 failed / 23 skipped.
   - Command receipt: expected settlement `false`, received `true` while native model work was running.
   - Valid Host overlay: expected native-fixture disabled, received active.
   - Three malformed overlays (`{}`, `[null]`, non-JSON NaN value) incorrectly booted instead of rejecting before original plugin side effects.

## Green Evidence

- `pnpm --filter @zcode/dsh-runtime build`: exit 0 after native code changes.
- `pnpm --filter @zcode/dsh-runtime exec vitest run tests/domain.test.ts -t 'opens real Gateway|preserves original Remote|exposes separate prompt'`: 3 passed / 19 skipped, 3.08s.
- `pnpm --filter @zcode/dsh-runtime test`: 32 passed in 2 files, 17.92s.
- After adding command cancellation, concurrent shared streamId Peer isolation, and exact Remote IPC-envelope coverage:
  - `pnpm --filter @zcode/dsh-runtime test`: 34 passed in 2 files, 17.54s.
  - `pnpm --filter @zcode/dsh-runtime typecheck`: exit 0.
  - `pnpm --filter @zcode/dsh-runtime lint`: 0 warnings / 0 errors, scans 16 files, 94 rules.
  - `node --test scripts/test/cli-lint-admission.test.mjs`: 3 passed / 0 failed. Real manifest arguments, real root configuration, positive scanned file count, and 801-line error are exercised in a mirrored temporary directory.

Existing baseline cases remain included: async fiber disposal, cleanup rejection, forced timeout exit, remote workspace identity isolation, immutable Profile bytes, Profile-local package resolution, genuine SDK/Tool hooks/persistence, approval denial, independent Session cancellation, and byte-stream cancellation.

## Additional Persistence Investigation: Confirmed RED

Root subsequently requested a real native UI-style Loader config update/restart probe. Added test and fixtures, without an unsafe production workaround:

`pnpm --filter @zcode/dsh-runtime exec vitest run tests/domain.test.ts -t 'persists original UI-style'`

Output: 1 failed / 29 skipped, 3.93s. The test invokes original `ctx.loader.update('include:setting-fixture', {config:{value:'changed'}})`, awaits Loader settlement, verifies the running value is changed, stops the domain, verifies approved `cordis.patch.yml` is byte-immutable, then starts generation 8 with the same approved Profile/data. Restart returns `{value:'original'}` instead of `{value:'changed'}`.

Confirmed source evidence:

- Original app-boot `mountRootInclude` creates the bootstrap Include in the in-memory root Loader and carries original Profile inserts in `Include.config.patches`.
- Original Include `_write` routes a patch-owned setting mutation back into its parent Include config using `fiber.update`.
- Original top-level `Loader.commit` explicitly does nothing because its root is in memory.
- Consequently the updated patches are not persisted; resetting `cordis.runtime.yml` is not the sole cause. Simply retaining that file does not fix this layout.

No fix was made: blindly persisting/importing mutable loader rows or expressions would bypass immutable revision/code/permission authorization. An owner-mediated raw patch capture and authorization/revision path, or an explicitly constrained original-settings persistence contract, must be designed by the management owner before implementation. The new regression remains failing so this gap is not represented as verified.

### Exact Native Settings Write Boundary

Additional investigation at root's request found:

- Original `loader/patch-context(entry: Entry, next: () => Awaitable<void>): Awaitable<void>` is an awaitable raw-entry lifecycle hook; public `Fiber.resolveConfig(config: unknown): unknown` preserves original validation.
- Original `internal/update(this: Fiber, resolvedConfig, next): Awaitable<void>` is awaitable, but `internal/commit(fiber, originalConfig): void` is not a persistence acknowledgment barrier.
- Actual `SettingsForms.update/replace/mutate` uses original `ConfigEditor.edit(entry, change)` rather than the generic Loader update alone. ConfigEditor validates and then directly writes `profileContext.patchPath` using original `writeFileAtomic`, before reconciliation reaches Loader hooks. Therefore an after-write Loader hook cannot protect immutable source or implement parent authorization.
- ConfigEditor has no public awaitable IO-authority callback. Root requested user approval for an explicit version-locked ConfigEditor write-carrier adapter, retaining original SettingsForms validation and ConfigEditor discovery while replacing only write authority with a parent-owned configuration port. That adaptation was NOT implemented before approval.
- Proposed narrow parent port is `onConfiguration(request: {baseRevision: string; patches: Array<{id: string; config: DshJson}>}, context: {signal: AbortSignal}): Promise<{revision: string}>`, with requestId/generation correlation, existing enabled ids/config-only validation, original Fiber validation, parent store authorization/persistence before native success, and controller restart only after invocation settlement. This is a proposed contract, not a shipped feature.

### Last Verification Attempt

- `pnpm --filter @zcode/dsh-runtime test`: exit 1, 26 passed / 9 failed of 35, 16.46s. One known original/changed-value mismatch; one native startup `.credentials.yaml.lock` ENOSPC, followed by seven `mkdtemp` ENOSPC failures.
- `pnpm --filter @zcode/dsh-runtime typecheck`: exit 0.
- `pnpm --filter @zcode/dsh-runtime lint`: 0 warnings / 0 errors, scans 17 files, 94 rules.
- No covering exec sessions remain running.

## Governance And Limits

`pnpm architecture:check --changed` exited 1 with two non-carrier violations at the time of the run:

- `apps/zcode-cli/packages/adapters/src/dsh-plugins/contract.ts`: max-public-methods (12).
- `packages/ui/src/v4/ConversationUserInputBubble.tsx`: unmanaged-new-file (pre-existing unrelated UI change).

Root owns centralized required `pnpm typecheck` / `pnpm lint` runs; do not infer their result from the local commands above. Root also owns packaging/deployment and shared-schema/controller integration. Native UI/browser/E2E and installed external runtime staging were not exercised here.

Disk pressure caused one failed new-file write. Root safely removed generated CLI Turbo cache; no carrier dependencies or user artifacts were deleted. A malformed-overlay failed assertion caused Vitest's deprecated ChildProcess `_channel` inspection warning in RED output; GREEN runs above were warning-free.

## Files And Self-Review

Changed runtime contract, supervisor, worker, native adapter, IPC schema, lazy index export, manifest, and module CONTRACT. Added bounded uplink implementation, real Remote and setting fixtures, carrier regressions, overlay validation regressions, and the genuine linter engineering regression. Existing fixture/approval tests were extended; actual unused callback parameter was removed.

Reviewed lifetime ownership, first-item ordering, original command completion correlation, JSON/undefined/error shapes, half-close/overflow behavior, same-streamId Peer isolation, cancellation after receipt, host-answerer ownership, process-exit cleanup, and immutable Profile writes. Carrier tests verified those paths. The newly confirmed Loader setting persistence gap is a real unresolved design issue, not a passing regression or a claim of full-project completion.

Review artifact: `.superpowers/sdd/2026-11-14-dsh-native-dependency-domains/runtime-carrier-review.patch`. It contains all 20 untracked runtime package files as branch-new additions plus the tracked engineering regression diff; the package was already untracked at dispatch, so this is a whole-package review snapshot rather than a tracked pre-dispatch delta.

## Launcher Metadata Follow-Up

Added public `"./package.json": "./package.json"` export, keeping the existing lazy worker export unchanged. A focused actual Node package-resolution test uses `createRequire(manifest).resolve('@zcode/dsh-runtime/package.json')`, so it locates distribution metadata without importing the worker.

- RED: `pnpm --filter @zcode/dsh-runtime exec vitest run tests/package.test.ts` exited 1, one failure: package subpath `./package.json` is not defined by exports.
- GREEN: same command exited 0, one test passed, 220ms.
- `pnpm --filter @zcode/dsh-runtime lint`: 0 warnings / 0 errors, scans 18 files, 94 rules.
- No broad build, install, or deployment was run.

Worker-entry mechanics: current source entry awaits `runDshDomainWorker()` exactly once, exits 0 on success, writes a readable failure to stderr and exits 1 on rejection. It does not explicitly call `process.disconnect`. Worker stop first closes admission, aborts requests/host interactions, awaits startup/in-flight native tasks and `runtime.close`, then awaits the IPC `stopped` send callback before resolving lifetime. `runDshDomainWorker` finally unregisters process/fatal handlers; entry's process.exit closes the remaining IPC channel. Normal Node can run external `dist/worker-entry.js`; SEA hidden bootstrap can dynamically import the same external file once, after selecting the hidden worker branch and before ordinary application initialization. Both require the dedicated IPC fd (`process.send`/connected) established by parent spawn, explicit runner/argsPrefix, and parent confirmation of both native stopped and actual exit. Importing `./worker` alone runs no worker; its exported function must be invoked and the hidden bootstrap must own exit. Dynamic import of worker-entry instead uses the entry's existing exit owner.

## Runtime Review Fix Round 1: 2026-11-15

Status: both review findings addressed within the approved **observed-resource trusted-process boundary**, not arbitrary native containment. Final covering tests are GREEN. Final full native package remains RED only for the unapproved settings persistence adapter: 49 passed / 1 failed of 50. No ConfigEditor adaptation, new environment variable, upstream change, dependency change, commit, worktree, or root/CLI-wide gate was introduced.

### Confirmed Causes And Mechanisms

1. Worker PID-only termination and unconditional ownership release in `exit`/startup catch left real children alive. The initial real direct-child/grandchild fixture failed in all eight graceful/timeout/abrupt/startup-failure and detached/non-detached scenarios.
   - New asynchronous `ProcessLifetime` owns validated POSIX group/process observations. Worker starts in a dedicated group; snapshots are awaited at ready, before stop, at the stopped barrier, before forced termination, and during actual resource-release verification. Signals are followed by creation-identity/process-table confirmation, never treated as proof by themselves.
   - Verified owned group members permit a group signal, covering ordinary concurrent forks; individually observed detached descendants are also terminated. Unknown residual group identities, failed snapshots, or a resource-verification bound failure do not report release.
   - Worker `stopped` now holds the root until a generation-checked private `exit` frame follows the parent's resource snapshot. `failed` reports `cleanupComplete` and holds the root for the parent's observation/termination. A known held initialization failure may release only after successful original native disposal and verified observed cleanup; its original failure code remains.
   - Native shutdown budget ends at the exact native stopped acknowledgment. Held worker exit and actual resource verification have separate bounded failure paths; neither acknowledgment nor a timeout reports cleanup success. Existing 100 ms forced-cleanup regression budget was not increased.
   - Supervisor closes admission immediately when the root exits, before awaiting resource verification. Final stop/request settlement and reusable ownership follow verification.
   - `DataOwnership` combines domain/workspace identity ownership with canonical data-directory ownership. An asynchronously created `.xbuild-domain-owner.json` is retained for unknown abrupt/forced exits and any unproven release. An existing marker, even for a vanished supervisor, blocks data reuse without modifying original native data. Escaped descendants still alive after original cleanup require parent intervention and quarantine even after their observed termination. Detached children already reaped by the original cleanup do not cause false quarantine.
2. NativeRuntime correctly rejected same-Peer duplicate streamId, but worker's pre-admission catch published new success metadata and a terminal event addressed to the incumbent.
   - Pre-admission failure now goes to only the new request's error/settled frames. No metadata or stream terminal is published. The original stream continues receiving uplink, retains cancellation, and stays correlated. Different Peers can still use the same streamId.

Public runtime error additions: `DSH_DOMAIN_PLATFORM_UNSUPPORTED` and `DSH_DOMAIN_RESOURCE_QUARANTINED`. Existing known startup/shutdown/timeout errors remain the primary code; unproven release additionally carries `details.resourceRelease: 'quarantined'`. Private worker protocol adds exact `exit` and required failed-frame `cleanupComplete`; no shared/controller protocol is forked.

```text
root controller: revoke transport leases -> one native stop
supervisor:     close admission -> original native dispose -> stopped (root held)
               -> await platform snapshot -> worker exit
               -> owned group / observed tree cleanup -> verified release
                                                      -> persistent quarantine

known held startup failure -> original cleanupComplete -> observed cleanup verification
unknown abrupt exit        -> close admission -> observed cleanup -> quarantine
new duplicate stream       -> request error/settled; incumbent remains untouched
```

### Red And Final Verification

All commands used the pinned Node 24.14.0 PATH and pnpm 10.33.2 from the brief.

- Initial covering RED: `pnpm --filter @zcode/dsh-runtime exec vitest run tests/domain.test.ts -t 'awaits real descendant|rejects a duplicate'`: 9 failed / 30 skipped; eight live-descendant assertions and one successful duplicate receipt.
- Persisted abandoned-owner RED: focused test unexpectedly booted a real worker instead of rejecting; the Vitest failure printer emitted its deprecated `_channel` inspection warning. Final GREEN output is warning-free.
- Unsupported-platform RED: both win32/freebsd activation cases lacked the lifetime guard.
- Intermediate covering run exposed the shutdown timer incorrectly continuing through OS verification; corrected its event boundary without increasing native cleanup timeouts. Cooperative detached cleanup fixture was then completed with true child/grandchild reaping and native effect settlement.
- Final `pnpm --filter @zcode/dsh-runtime build`: exit 0.
- Final `pnpm --filter @zcode/dsh-runtime typecheck`: exit 0.
- Final `pnpm --filter @zcode/dsh-runtime lint`: exit 0; **0 warnings / 0 errors**, **22 files / 94 rules**.
- Final `pnpm --filter @zcode/dsh-runtime exec vitest run tests/domain.test.ts tests/process-lifetime.test.ts -t 'cleans observed|fails closed on persisted|rejects a duplicate|rejects unsupported|does not coalesce'`: exit 0; **15 passed / 29 skipped**, 15.58 s.
- Final `pnpm --filter @zcode/dsh-runtime test`: exit 1; **49 passed / 1 failed of 50**, 31.26 s. Sole failure: original UI-style Loader restart returns `{value:'original'}` instead of `{value:'changed'}`. No ENOSPC or other native test failure in this final run.
- Final `node --test scripts/test/cli-lint-admission.test.mjs`: exit 0; **3 passed / 0 failed**, including actual manifest args, positive file scan, and the real 801-line diagnostic.
- Freshness baseline: exit 0, ahead 0 / behind 0 relative to origin/main; no tracking branch. Read-only architecture baseline/context: **0 violations**, `cli-dsh-runtime` context resolved. Root owns final centralized architecture/typecheck/lint gates; no result is inferred for them.

### Scope, Self-Review And Limits

Owned additions: `src/process-lifetime.ts`, `src/ownership.ts`, `tests/process-lifetime.test.ts`. Changed runtime supervisor, worker/private IPC, public error contract/module CONTRACT, real descendant fixture and native domain regressions. Preserved other agents' controller/shared/package-store/UI work and the existing engineering lint regression.

Reviewed group identity reuse, observed child/grandchild cleanup, detached children reaped by native cleanup, escaped parent-intervention quarantine, safe held candidate failure, unknown abrupt/forced failure, abandoned marker reuse, same-domainId/different workspace identities, stop acknowledgment versus process verification, immediate admission closure, and duplicate-stream incumbent continuation/cancellation.

**Platform limits:** Linux/macOS support only the explicitly documented observed-resource trusted-process level. POSIX process groups do not contain arbitrary detached/native double-forks; lifecycle snapshots cannot identify every escaped process. macOS `lstart` has second-level precision and is not an unforgeable PID handle. Ownership metadata is reuse protection, not a security credential or sandbox. Unsupported platforms, including Windows without this package's implemented Job Object ownership mechanism, reject activation before spawn. Windows/Linux actual native-process behavior and native UI/browser/E2E were not executed on this macOS host.

**Settings gap remains explicit:** ConfigEditor write authority adapter is still unapproved and unimplemented. No immutable Profile write interception or permission relaxation was slipped into this fix. The one failing acceptance remains present and reported.

Review artifact refreshed at the existing `runtime-carrier-review.patch`: 25 runtime package files plus the already tracked engineering lint-case diff, 150183 bytes. It is the complete untracked package snapshot, not a tracked pre-dispatch delta. `git apply --reverse --check` returned exit 0. No exec session remains running after verification.
