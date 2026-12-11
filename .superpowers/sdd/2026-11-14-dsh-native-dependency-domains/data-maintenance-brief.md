# Native Data Maintenance Ownership

Read this first. This is a bounded follow-up to the native resource cleanup review, required by the newly reproduced controller retry/cross-controller deletion boundary.

## Ownership

Own only `apps/zcode-cli/packages/dsh-runtime/src/{ownership.ts,contract.ts,index.ts,supervisor.ts}`, the runtime module CONTRACT, and covering runtime CLI tests/fixtures. Do not modify bootstrap/controller, package store, shared/service/UI, root config, policy, lockfile or manifests. You are not alone; preserve all prior fixes and unrelated work. No commits/worktrees.

Read the native-domain CLI contract's maintenance rule and `docs/plugins/dsh-compatibility/integration-contract.md`. Keep the already approved observed-resource trusted-process boundary, not OS containment. No ConfigEditor, new environment variable, trust expansion, TTL reset or dead-PID recovery.

## Required Public Port

```ts
interface DshDataMaintenanceOptions {
  domainId: string;
  workspace: DshWorkspace;
  dataDirectory: string;
}
function withDshDataMaintenance<T>(
  options: DshDataMaintenanceOptions,
  action: () => Promise<T>,
): Promise<T>;
```

The controller derives input from its package-owner record and supplies only awaited filesystem deletion as the action. The runtime is the sole owner of resource release; no controller-local Boolean replaces its persistent state.

## Invariants

- Native start and data maintenance share an atomic persistent lifetime guard OUTSIDE the removable data directory, scoped to canonical data location and domain/workspace ownership. Hold it for the full native lifetime or full awaited maintenance action. It must block fresh controllers/processes, not just this module's in-memory maps.
- Acquire before any data-directory creation/deletion that could race another owner. No query-then-delete TOCTOU. Concurrent maintenance/native start cannot both enter; maintenance cannot erase the shared guard.
- Existing legacy directory-inside ownership markers still fail closed and remain byte-preserved. Running, quarantined, malformed, changed-token or vanished-supervisor records do not auto-release. Guard absence alone is not permission if a legacy marker exists.
- Read ownership metadata with bounded IO (at most 64 KiB per record), schema/identity/token validation, and generic stable errors; a plugin-written oversized/corrupt marker must not force the supervisor to allocate arbitrary file contents or expose credentials. Keep own serialized records inside that same bound.
- Normal native verified cleanup releases its markers/guard; unknown abrupt, forced or unverifiable cleanup retains persistent protection. Cooperatively reaped detached descendants and genuinely verified held startup failures retain existing approved release behavior.
- Maintenance never overrides or recovers native ownership. It releases only its own guard after awaited IO settles, including a failed action, with token validation. No plugin code is executed by this port.
- Root previously deferred minor diagnostic finding: `Supervisor.start` rethrows the early ready rejection rather than finalized `this.failure` after awaited exit; propagate the final quarantine diagnostic without changing primary startup/shutdown error codes.
- No UI/service import of runtime details. Export this port from the runtime public entrypoint, keep source/spec/CONTRACT consistent.

## TDD And Verification

First show failures for maintenance against a real quarantined native domain, a legacy abandoned marker, and cross-process start/maintenance collision. Include both successful deletion and failed filesystem action lease release; do not assert mock callback calls as the behavior. Use real temporary directories and actual native startup/cleanup, and a fresh Node process for persistent protection. Preserve all descendant, duplicate-stream and startup rollback coverage.

Use Node 24.14.0 PATH `/Users/xiatian/.npm/_npx/3e062c1ecdbab29f/node_modules/node/bin` and pnpm 10.33.2. No competing builds when dispatched. Run focused regression, runtime build/typecheck/lint, and report known settings RED separately. Do not run root gates or mutate user/release data.

Write evidence to `data-maintenance-report.md`, a scoped delta review artifact `data-maintenance-review.patch`, and return concise public API/test/status information. Root will review then resume the controller implementer to bind this port; do not implement that integration yourself.
