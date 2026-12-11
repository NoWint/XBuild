# CLI DSH Protocol Wiring

Read this first. This is the bounded next implementation task under Tasks 2–3 of the native dependency-domain plan.

## Ownership

Own `apps/zcode-cli/packages/bootstrap/src/dsh-controller/**`, the existing `src/zcode-protocol/{server.ts,server-types.ts}`, the existing `src/zcode-protocol-entrypoint.ts`, and new CLI tests in `packages/bootstrap/tests/`. You are not alone in the checkout. Preserve unrelated work, prior controller fixes, all runtime/package edits, and concurrent UI changes. Do not edit root policy, lockfile or package manifests; send required dependency/policy changes to root. No commits, worktree creation or branch changes.

Root clarification: additionally own only the final cancellation/publication guards in `apps/zcode-cli/packages/adapters/src/dsh-plugins/store.ts` and their focused existing adapter CLI tests. Preserve the six reviewed package fixes. No public API redesign or unrelated package changes.

Read `docs/plugins/dsh-compatibility/integration-contract.md`, particularly CLI protocol assembly/closure, plus the controller public contract. Runtime/package public contracts are the dependency surfaces. Native ConfigEditor adaptation and settings persistence are NOT approved in this task.

## Required Behavior

1. Wire `zcodeProtocolMethods.pluginsDshDispatch` through real `ZCodeProtocolAgentServer.handleMessage` using strict shared dispatch/result schemas. Map DSH failures to stable diagnostics without upstream stack/credential leakage. Subscribe once to controller notifications and emit the existing `plugins/dsh/event` notification with validated original envelopes.
2. Production `runZCodeProtocolAgent` supplies a lazy singleton controller factory, derived from its already resolved CLI storage root. Concurrent first requests share creation; ordinary ZCode traffic creates no DSH domains or sessions. Shutdown/disconnect closes admission synchronously; a late-created controller is shut down before its result can be used.
3. Implement actual default launcher assembly using real pinned runtime metadata, same-directory installationAnchor/runtimeDependencyRoot, `startDshDomain`, catalog store and controlled public HTTPS/package-manager adapters. Locate runtime and fixed pnpm from explicit trusted distribution locations. Do not use user PATH/global DSH or pretend distribution files exist. Missing assets return `DSH_DISTRIBUTION_UNAVAILABLE`. Root will add a direct pinned pnpm dependency if needed; report the exact requirement early. Node/Electron/SEA runners must be explicit; no accidental spawning of the full GUI. If packaging/SEA cannot be completed in this slice, reject that unavailable runner explicitly and report the next asset-staging interface, not a compatibility success.
4. Controller owns and aborts all in-flight management operations, including prepare before a domain id exists, catalog IO, and update. Combine owner abort with caller signal; await cleanup before shutdown resolves. Signal-less bounded filesystem IO is drained, not falsely described as physically cancelled. A metadata commit admitted before closure may finish and is drained; cancellation prevents new publication admission and native activation. Add final prepare cancellation checks before metadata/pointer publication. Keep mutation serialization, real native stop, retained revision rollback and attachment ownership intact.
5. TDD: first reproduce method-not-found through the actual server and the untracked prepare/shutdown race. Then add real-controller/native-child server regression with immutable local plugin, response bytes and notification shapes; invalid scope/token/params denial; no ZCode createZCodeApp calls; idempotent shutdown, startup/close race and late request refusal. Use a real controlled subprocess for prepare cancellation instead of asserting mocked dispatch calls.
6. Do not change durable remoteSessionId scoping or silently relax trust. Investigate and report reconnect evidence separately if it affects this path.
7. Preserve native UI asset authorization across URL normalization: controller raw-prefix classification currently differs from native Fetch's `new URL(...).pathname` classification. First reproduce denial failures for dot/encoded-dot paths through a real initialized controller/domain, then classify using identical standard URL semantics without changing original request bytes. This is part of existing lease capability validation, not delivery of UI mounting.

## Toolchain And Verification

Use `env PATH="/Users/xiatian/.npm/_npx/3e062c1ecdbab29f/node_modules/node/bin:$PATH"` (Node 24.14.0, pnpm 10.33.2). Root serializes output builds and global checks; coordinate before package builds to avoid concurrent dist conflicts.

Use manual `apply_patch` edits, async IO, public cross-package entrypoints and Chinese bug root-cause comments. No App unit tests. Show RED with expected failures, then covering GREEN CLI tests and bootstrap typecheck/scoped lint. Do not run the full root gates.

Write full evidence and concerns to `protocol-wiring-report.md` in this directory and a review patch containing only your owned changes relative to dispatch. Return a compact status, exact tests/output and unresolved distribution/platform requirements.
