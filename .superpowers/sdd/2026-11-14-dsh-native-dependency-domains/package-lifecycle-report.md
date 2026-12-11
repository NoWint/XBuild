# Package Lifecycle Implementation Report

## Scope And Status

Implemented only `apps/zcode-cli/packages/adapters/src/dsh-plugins/**`, its DSH tests, and the `./dsh-plugins` public package export. No commits, worktrees, root architecture edits, shared/controller edits, lockfile edits, or package reinstalls.

Approved integration/spec documents were read before implementation. Freshness and architecture context were executed. Final package tests: **27/27 passed**. Adapter typecheck, scoped warning-free lint, scoped format check, and final architecture check passed. Required root typecheck and lint were executed and failed outside the owned code; exact evidence is below.

## Stable APIs

All exports remain available through `@zcode/adapters/dsh-plugins`.

```ts
createDshPackageStore(options: {
  root: string;
  runtimeVersions: Readonly<Record<string, string>>;
  packageCommand?: DshPackageCommand;
  httpsRequest?: DshHttpsRequest;
}): DshPackageStore;

store.prepare(input: {
  source: string | DshPackageSource;
  scope: DshWorkspaceScope;
  domainId?: string;
  baseBundles?: string[];
  configPatches?: DshData[];
  signal?: AbortSignal;
}): Promise<DshPreparedRevision>;

store.configure(domainId: string, patches: DshData[], scope: DshWorkspaceScope):
  Promise<DshPreparedRevision>;

store.update(domainId: string, scope: DshWorkspaceScope, options?: {
  signal?: AbortSignal;
}): Promise<DshPreparedRevision>;

createDshCatalogStore(options: {
  root: string;
  httpsRequest?: DshHttpsRequest;
}): DshCatalogStore;

catalogs.load(): Promise<DshCatalogRecord[]>;
catalogs.add(url: string, options?: { signal?: AbortSignal }): Promise<DshCatalogRecord>;
catalogs.refresh(catalogId: string, options?: { signal?: AbortSignal }): Promise<DshCatalogRecord>;
catalogs.remove(catalogId: string): Promise<void>;

createDshPackageCommand(options: {
  executable: string;
  prefixArgs: readonly string[];
  environment?: Readonly<Record<string, string>>;
  maxOutputBytes?: number;
  timeoutMs?: number;
}): DshPackageCommand;

createDshHttpsRequest(): DshHttpsRequest;

interface DshHttpsRequest {
  request(url: string, options: {
    signal?: AbortSignal;
    maxBytes: number;
    timeoutMs: number;
  }): Promise<{ bytes: Uint8Array }>;
}
```

`DshPreparedRevision.provenance` is required:

```ts
{
  source: DshPackageSource;
  baseBundles: string[];
  configPatches: DshData[];
  configuredFrom?: string;
}
```

`DshCatalogRecord` is `{ catalog: DshCatalog; original: DshData; updatedAt: string }`.

Grants require `executionMode: "trusted-process" | "sandboxed"` and `filesystem: "unrestricted" | "workspace" | "none"`. Legacy grants without execution mode cannot authorize execution. `nativeCode: true` and `nativeUi: boolean` are separate. Installation scripts remain disallowed; nonempty installationScripts is rejected. Store validates intent; controller must enforce or reject requested confinement.

Public runtime validators: `dshDataSchema`, `dshDomainGrantSchema`, `dshDomainRecordSchema`, `dshPreparedRevisionSchema`, `dshPackageSourceSchema`, `dshWorkspaceScopeSchema`.

`DSH_HOST_OVERLAY_FILENAME` is `.xbuild-host-overlay.json`. Runtime must read the validated array after original Bundle/Profile layers and original Profile patches. Configure never rewrites original YAML or package bytes. Configure copies the selected `preparedRevision ?? activeRevision`, appends the Host overlay, changes digest, and returns awaiting-trust without replacing activeRevision. Copy uses `COPYFILE_FICLONE` with ordinary-copy fallback, never mutable hard links. Old revisions survive writes to new copies.

Update uses stored original source and cumulative configuration, with a stale selected-revision admission guard. Rollback is deliberately not a downloader: controller uses stored `readRevision` / `verify` / `activate`, awaiting native stop/start itself. Enabled remains installation intent, not running state.

Catalog/HTTPS ports are in `catalog-contract.ts`; discovery JSON/source/catalog value contracts are dependency-free in `discovery-contract.ts`. Main contract reexports them without a type-only cycle or method-cap policy exception.

Stable failures use `DshPackageError.code`: `DSH_INVALID_SOURCE`, `DSH_MUTABLE_SOURCE`, `DSH_INTEGRITY_REQUIRED`, `DSH_INVALID_METADATA`, `DSH_SCOPE_MISMATCH`, `DSH_REVISION_UNKNOWN`, `DSH_AWAITING_TRUST`, `DSH_INTEGRITY_MISMATCH`, `DSH_LOCKED`, `DSH_INSTALL_FAILED`, `DSH_COMMAND_INVALID`, `DSH_COMMAND_CANCELLED`, `DSH_COMMAND_LIMIT`, `DSH_HTTP_FAILED`, `DSH_DOMAIN_ENABLED`.

## Ownership And Order

```text
controller scope root + serial native lifecycle admission
  -> package store validated domain path -> exclusive domain operation lock
  -> immutable candidate + original files + Host overlay
  -> digest + runtime-validated metadata
  -> atomic preparedRevision record

controller exact grant + successful native load
  -> activate stored revision

catalog owner isolated root
  -> bounded credential-free HTTPS request
  -> real catalog parser + retained original JSON/source
  -> atomic replacement
```

Domain/revision stored workspace identity and remoteSessionId must both agree with the requested scope. Same path is not an owner identity. Paths are derived from validated identifiers, stored data/profile paths are validated, and domain paths are checked before opening locks to reject symbolic-link redirection. Deep JSON configuration is iteratively bounded before persistence.

## Red Evidence

Node used throughout: `/Users/xiatian/.npm/_npx/3e062c1ecdbab29f/node_modules/node/bin` on PATH. Runner distribution choice remains the root controller's responsibility.

First RED command, cwd `apps/zcode-cli`, before implementation:

```text
pnpm exec vitest run packages/adapters/tests/dsh-store.test.ts packages/adapters/tests/dsh-lifecycle-ports.test.ts

RUN  v4.1.7 /Users/xiatian/Desktop/projects/Xbuild/apps/zcode-cli
packages/adapters/tests/dsh-lifecycle-ports.test.ts (4 tests | 4 failed)
packages/adapters/tests/dsh-store.test.ts (13 tests | 5 failed)

Test Files  2 failed (2)
Tests  9 failed | 8 passed (17)
Start at  00:18:08
Duration  478ms
exit 1
```

Actual missing-behavior failures included:

```text
expected undefined to be type of 'function'
TypeError: input.trim is not a function
expected Error: Package source requires the embedded package manager to match object { code: 'DSH_MUTABLE_SOURCE' }
AssertionError: promise resolved instead of rejecting
expected Error: Invalid domain capability grant to match object { code: 'DSH_INVALID_METADATA' }
TypeError: store.configure is not a function
```

Separate RED regression before the pre-lock path fix:

```text
pnpm exec vitest run packages/adapters/tests/dsh-store.test.ts -t 'rejects redirected domain'

Expected { "code": "DSH_INVALID_METADATA" }
Received DshPackageError { "code": "DSH_LOCKED" }
Test Files  1 failed (1)
Tests  1 failed | 13 skipped (14)
Start at  00:25:37
exit 1
```

Separate RED regression before bounded JSON validation:

```text
pnpm exec vitest run packages/adapters/tests/dsh-store.test.ts -t 'rejects deeply nested'

AssertionError: promise resolved instead of rejecting
Test Files  1 failed (1)
Tests  1 failed | 14 skipped (15)
Start at  00:27:19
exit 1
```

Two interim GREEN attempts failed at Vite startup with `ENOSPC` opening `.vite-temp/vitest.config.ts.timestamp-....mjs`, before any test ran. These are environment failures, not TDD RED evidence. No broad reinstall occurred; root removed a known rebuildable Turbo cache before successful retry.

## Final Green And Gates

Final test command, cwd `apps/zcode-cli`:

```text
pnpm exec vitest run packages/adapters/tests/dsh-store.test.ts packages/adapters/tests/dsh-packages.test.ts packages/adapters/tests/dsh-lifecycle-ports.test.ts

RUN  v4.1.7 /Users/xiatian/Desktop/projects/Xbuild/apps/zcode-cli
Test Files  3 passed (3)
Tests  27 passed (27)
Start at  00:36:49
Duration  1.54s (transform 797ms, setup 0ms, import 1.65s, tests 1.04s, environment 0ms)
exit 0
```

```text
pnpm --filter @zcode/adapters typecheck
> @zcode/adapters@0.1.0 typecheck
> tsc --noEmit
exit 0

pnpm exec oxlint --config ../../.oxlintrc.json --deny-warnings packages/adapters/src/dsh-plugins
no diagnostics
exit 0

pnpm exec oxfmt --check packages/adapters/src/dsh-plugins packages/adapters/tests/dsh-store.test.ts packages/adapters/tests/dsh-packages.test.ts packages/adapters/tests/dsh-lifecycle-ports.test.ts packages/adapters/package.json
Checking formatting...
All matched files use the correct format.
Finished in 321ms on 22 files using 10 threads.
exit 0

pnpm architecture:check --changed
architecture: OK
base: merge-base origin/main
violations: 0
baseline: 0
new: 0
exit 0
```

The earlier architecture baseline was blocked by unrelated unmanaged `packages/ui/src/v4/ConversationUserInputBubble.tsx`; the later final architecture check passed. This subtask does not attribute that UI violation's introduction or resolution to root work. During contract growth the method cap and then a type-only cycle were exposed and corrected by contract responsibility decomposition, not ignored.

Required root commands were actually executed:

```text
pnpm lint
eslint(max-lines): File has too many lines (848).
scripts/test/desktop-ui-visual-compare.test.mjs:901:2
Maximum allowed is 800.
Found 99 warnings and 1 error.
Finished in 1.3s on 5075 files using 10 threads.
exit 1

pnpm typecheck
packages/desktop/src/host/database-startup/contract.ts(9,14): error TS2883:
The inferred type of 'workerMessageSchema' cannot be named without a reference
to '$strict' from '@zcode/shared/node_modules/zod/v4/core'. This is likely not
portable. A type annotation is necessary.
```

The same TS2883 was emitted for `ZodEnum`, `ZodNullable`, `ZodNumber`, `ZodObject`, `ZodOptional`, and `ZodString`; root typecheck exited 2. This is outside owned code; this report does not assert a diagnosed introduction cause or a pre-task typecheck baseline.

Full adapter lint was also executed and failed on outside-scope existing `src/plugins/index.ts` max-lines 882 and `src/fs/index.ts` max-lines 1644. Scoped DSH lint above confirms no remaining DSH diagnostics.

## Changed Files

- Source admission, original catalog parsing, materialization, immutable files, store, manifest validation and public exports: `source.ts`, `catalog.ts`, `materialize.ts`, `files.ts`, `store.ts`, `manifest.ts`, `index.ts`.
- New focused adapters and schemas: `catalog-store.ts`, `https.ts`, `command.ts`, `schemas.ts`, `errors.ts`.
- Public contracts: `contract.ts`, `catalog-contract.ts`, `discovery-contract.ts`, `contract.example.ts`, `CONTRACT.md`.
- Existing `module.ts` retained; CLI formatter included the owned module files.
- `apps/zcode-cli/packages/adapters/package.json`: only new `./dsh-plugins` export.
- DSH tests: `dsh-store.test.ts`, `dsh-lifecycle-ports.test.ts`; existing `dsh-packages.test.ts` retained and formatted.

## Remaining Limits

- Tests exercised real file persistence and actual Node subprocesses on the current macOS host, with controlled HTTPS/package-manager ports. No bulk external package/network corpus run or real pinned pnpm distribution integration was performed by this subtask.
- Windows taskkill tree cancellation and Linux execution were not run. POSIX cancellation was run through real Node child processes.
- Native loading, permissions enforcement, running/stopped state, native UI, attachment ownership, and desktop/mobile delivery belong to controller/runtime integration, not the package enabled flag.
- Trusted-process is not OS confinement. Controller must reject sandboxed or narrower unsupported intent rather than launching unrestricted.
- Legacy stored records missing required provenance/mode are rejected; this change does not silently migrate them into trusted records.
- Exclusive operation locks fail closed on existing lock files. Crash-stale lock recovery and revision pruning are not introduced here.

## Review Patch And Public Build Follow-Up

Implementation remained frozen. A mechanical task-scoped patch was generated without staging or commits: `package-lifecycle-review.patch`, 122197 bytes, 22 files, 2922 insertions. It includes all 21 untracked DSH module/test files and only the `./dsh-plugins` export hunk in the tracked adapters package manifest. Reports, dist output, root/shared/controller files, and lockfiles are excluded.

```text
git apply --reverse --check package-lifecycle-review.patch
no diagnostics
exit 0

pnpm --filter @zcode/adapters build
> @zcode/adapters@0.1.0 build
> tsc
exit 0
```

The new public dist entry was verified with a real import from the `@zcode/cli` package context:

```text
pnpm --filter @zcode/cli exec node --input-type=module -e 'import {createDshPackageStore,createDshCatalogStore,createDshPackageCommand,DSH_HOST_OVERLAY_FILENAME} from "@zcode/adapters/dsh-plugins"; console.log(JSON.stringify({packageStore:typeof createDshPackageStore,catalogStore:typeof createDshCatalogStore,packageCommand:typeof createDshPackageCommand,overlay:DSH_HOST_OVERLAY_FILENAME}));'
{"packageStore":"function","catalogStore":"function","packageCommand":"function","overlay":".xbuild-host-overlay.json"}
exit 0
```

Before the adapter-only build, available disk space was 907MiB. No global gate or installation command was rerun for this follow-up. The prior UI architecture attribution was corrected to report only the later passing result; its introduction/resolution attribution is not confirmed.

## Review Fix Round 1

All six confirmed findings are fixed in the owned adapter module. Current focused package verification is **45/45 passed** across four CLI test files. Adapter typecheck/build, warning-free scoped lint, scoped format, supported CLI-loader import smoke, and refreshed patch reverse-check passed. No package installs, commits, worktrees, App business unit tests, shared/controller source changes, or global gate reruns were performed in this round. Root owns global gates, the policy update, and runtime/controller integration.

### Fix Mechanisms

1. `files.ts` checks final UTF-8 serialized JSON against the same 4MiB read bound before creating a replacement file. Oversized catalog refresh cannot replace readable old metadata. The regression retains the old file byte-for-byte and reloads the old catalog.
2. `store.ts` validates complete prepared/configured revision and domain candidates before publication. `schemas.ts` separates original freeform display text from single-line identity/path text, preserving original multiline description and author metadata. Prepare/configure reject a domain revision list exceeding the schema budget without changing the published pointer.
3. `materialize.ts` uses each actual package directory's Node `createRequire(...).resolve.paths()` search order, restricted to the canonical immutable Profile. Unrelated nested package copies cannot satisfy another package's peers. Local physical candidates win. Only explicitly declared runtime names can fall back to actual installed package resolution from `runtimeDependencyRoot`; missing or wrong-version fallback packages reject rather than treating a version map as availability.
4. Local install input preserves original `optionalDependencies`. The fixed package manager retains platform and optional-failure decisions; source package bytes remain unchanged. A regression exercises an optional-only local install and retains a platform-specific declaration without forcing its installation.
5. `dshDataSchema` checks remaining node budget before iteratively enqueuing array items. A 200000-element array returns invalid without throwing `RangeError`; configure reports `DSH_INVALID_METADATA` and retains its pointer.
6. `https.ts` delegates network IO to public `@zcode/adapters/http` `createNodeHttpClientAdapter` with `egressPolicy: "public"`, `redirect: "manual"`, caller timeout, byte bound, and cancellation. Non-2xx responses including redirects reject. Default `env: {}` does not inherit credentials or proxy configuration. CGNAT/benchmark literal addresses, private DNS, and connect-time DNS rebinding are rejected by the real shared egress boundary, not another text-only IP policy.

Chinese root-cause comments accompany the non-obvious fixes. All source and test files remain below 800 lines.

### Additive Public APIs

```ts
interface DshPackageStoreOptions {
  root: string;
  runtimeVersions: Readonly<Record<string, string>>;
  runtimeDependencyRoot?: string;
  packageCommand?: DshPackageCommand;
  httpsRequest?: DshHttpsRequest;
}

interface DshHttpsRequestOptions {
  httpClient?: HttpClientPort;
}

createDshHttpsRequest(options?: DshHttpsRequestOptions): DshHttpsRequest;
```

Both option interfaces are named exports from `@zcode/adapters/dsh-plugins`. `runtimeDependencyRoot` must be absolute and is the directory of the same pinned upstream `installationAnchor` used by the native worker. It is not an external symlink/copy into the immutable Profile and does not import the native object graph in the parent. Root confirmed the pinned upstream ESM/CJS RuntimeInterception uses this anchor for its real fallback. Existing store regressions now use the actual bundled `dsh-runtime` dependency directory instead of phantom version-only peers.

Public source imports for the HTTP edge are exactly `createNodeHttpClientAdapter` from `@zcode/adapters/http` and type-only `HttpClientPort` from `@zcode/contracts`. Root approved and updated the `cli-dsh-packages -> zcode-cli` requirement in policy/module metadata. `pnpm architecture:context cli-dsh-packages` was read before and after this dependency decision; the final package reports `requires: zcode-cli`.

### Red Evidence

Commands ran from `apps/zcode-cli` with the brief's Node24.14.0 PATH.

```text
pnpm exec vitest run packages/adapters/tests/dsh-review-regressions.test.ts
Test Files  1 failed (1)
Tests  15 failed (15)
Start at  02:16:30
exit 1
```

Fourteen failures directly reproduced the missing behaviors: unreadable multiline revision reconstruction; prepare/configure publishing over-budget domain records; `RangeError` from array spread; omitted optional installation; incorrect/missing/coexisting nested peer checks; phantom runtime version acceptance; and successful responses despite CGNAT/benchmark/private-DNS/rebinding inputs. The first catalog fixture initially missed the pretty-JSON boundary and failed its fixture-size assertion; this was corrected before production changes.

```text
pnpm exec vitest run packages/adapters/tests/dsh-review-regressions.test.ts -t 'oversized serialized catalog'
AssertionError: promise resolved instead of rejecting
Test Files  1 failed (1)
Tests  1 failed | 14 skipped (15)
Start at  02:16:50
exit 1

pnpm exec vitest run packages/adapters/tests/dsh-review-regressions.test.ts -t 'actual explicit runtime fallback'
Missing/wrong-version runtime anchors: promise resolved 'published' instead of rejecting
Test Files  1 failed (1)
Tests  2 failed | 1 passed | 15 skipped (18)
Start at  02:18:18
exit 1
```

An interim run exposed macOS `/var` versus `/private/var` aliases in canonical package paths; canonical Profile filtering fixed the actual resolution mismatch. Another interim run rejected the legacy tests' unavailable version-only Cordis peer, as intended by the new contract; those fixtures were updated to supply the real bundled runtime anchor. Neither interim failure was ignored.

### Final Green Evidence

```text
pnpm exec vitest run packages/adapters/tests/dsh-review-regressions.test.ts packages/adapters/tests/dsh-store.test.ts packages/adapters/tests/dsh-packages.test.ts packages/adapters/tests/dsh-lifecycle-ports.test.ts
Test Files  4 passed (4)
Tests  45 passed (45)
Start at  02:23:10
Duration  4.52s
exit 0

pnpm --filter @zcode/adapters typecheck
> tsc --noEmit
exit 0

pnpm --filter @zcode/adapters build
> tsc
exit 0

pnpm exec oxlint --config ../../.oxlintrc.json --deny-warnings packages/adapters/src/dsh-plugins packages/adapters/tests/dsh-store.test.ts packages/adapters/tests/dsh-review-regressions.test.ts
no diagnostics
exit 0

pnpm exec oxfmt --check packages/adapters/src/dsh-plugins packages/adapters/tests/dsh-store.test.ts packages/adapters/tests/dsh-review-regressions.test.ts
All matched files use the correct format.
20 files
exit 0
```

Actual public dist import from the `@zcode/cli` context used its existing supported `node --import tsx --input-type=module` loader. The smoke imported package/catalog/HTTPS factories and requested a CGNAT literal through the default adapter, which rejected before connection:

```json
{"packageStore":"function","catalogStore":"function","https":"function","code":"DSH_HTTP_FAILED","cause":"egress_blocked"}
```

The corresponding bare `node --input-type=module` import was also attempted and failed, exit 1: `ERR_MODULE_NOT_FOUND` for `packages/shared/src/zcode-protocol-v4/core.js` imported by `index.ts`. The HTTP/contracts edge transitively reaches shared TypeScript source exports with `.js` specifiers, which require the supported loader or production bundling. This round does not claim plain-Node import or production-bundle verification passed; root was notified.

Refreshed `package-lifecycle-review.patch`: **142336 bytes, 23 files, 3362 insertions**. It contains DSH source/test files and only the DSH public export hunk in adapters/package.json; it excludes reports, generated dist, policy, lockfiles, controller/shared source, and unrelated changes. Root's required module-metadata edge is retained in the owned module snapshot.

```text
git apply --reverse --check .superpowers/sdd/2026-11-14-dsh-native-dependency-domains/package-lifecycle-review.patch
no diagnostics
exit 0
```

No private network requests were made by the regressions: the old fetch path was controlled, while the fixed path used actual public-egress preflight/connect-time DNS validation with controlled DNS results. Full external corpus, real pnpm optional/platform installation, other OS execution, production-bundle assembly, and root global gates remain root/runtime integration evidence, not claimed here. Disk audit at final verification showed 9.3GiB available.
