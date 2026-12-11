# Scoped Service Wiring Report

Status: implemented native service/facade/DI routing; runtime acceptance passes. Root-owned
architecture policy and full-root gates remain pending. Remote Renderer service merging
is included after a successful retry of transient low-disk write failures.

## Contracts And Ownership

- `IDshPluginService.dispatch(DshDispatch): Promise<DshResult>` and
  `onDynamicDshEvent(DshEventSubscription): Event<DshEvent>`, browser-safe descriptor from
  services/index, native implementation from services/node.
- CLI management process remains the only native controller/domain owner. The service
  owns no Session, queue, inventory or runtime.
- Each transport facade injects trusted mode, namespaces native attachment IDs and retains
  only its acquired leases. Attached commands reject wrong scope/token/revision/generation.
  Remote attachment admission also checks actual cwd and remoteSessionId.
- Existing trusted V4 Host relay carrier transports the downstream mode and is stripped
  before the strict native envelope. Raw Agent DSH methods use the same facade.
- `timeoutMs: null` explicitly disables only DSH business deadlines. Numeric/default
  protocol deadlines remain unchanged. Native cancel/connection cleanup remain owner work.
- Source identity mapping changes only `scope.workspaceIdentity`, overview domain scopes
  and replay/event scopes, never cwd, remoteSessionId or native JSON.
- ConfigEditor settings write-carrier adaptation was not implemented.

## Files

- `packages/services/src/dsh-plugins/{contract.ts,CONTRACT.md,contract.example.ts,module.ts,index.ts,service.ts}`.
- Services accessor/index/node composition and zcode-agent contract, forwarding,
  validated notification dispatch, protocol request deadline option.
- Existing Source workspace identity channel server.
- RemoteServiceAccess, Desktop local/remote/source-settings registration and per-attachment
  facade, mobile allowlist, Server WS/stdio facade, Web home unsupported fallback.
- `scripts/acceptance/dsh-service-routing.mjs`.

Desktop Renderer `remoteWorkspaceSessionServices.ts` now forwards the remote DSH proxy
instead of inheriting the local service. The first two apply_patch attempts failed
writing this file; the third succeeded after disk state changed.
Required remaining root integration: set architecture-policy dsh-plugin-service
requires to `[rpc, shared, services, dsh-compat-protocol]` to match filled module manifest.

## Executed Evidence

All commands used Node 24.14.0 from
`/Users/xiatian/.npm/_npx/3e062c1ecdbab29f/node_modules/node/bin/node`.

- Workspace freshness: exit 0, branch ahead 0 / behind 0 relative origin/main.
- Initial `pnpm architecture:check --changed`: exit 0, zero violations.
- `pnpm architecture:context dsh-plugin-service`: completed before behavior; filled its
  contract/example before implementation.
- RED: `TSX_DISABLE_CACHE=1 node --import tsx scripts/acceptance/dsh-service-routing.mjs`
  exit 1, assertion `DSH routing service must exist`, actual undefined.
- GREEN: same command, latest execution exit 0 after all routing assertions. Uses real
  @zcode/rpc MessagePortProtocol, ChannelServer/Client and ProxyChannel, real protocol client,
  and deterministic native protocol peer. Verifies native payload/result/clientGraph
  unchanged; distinct identities with same cwd; trusted mobile mode including two-hop
  Source relay and spoofed caller carrier; all foreign attached commands/events denied;
  event/replay/overview envelope-only mapping; cwd/remoteSessionId identity collision
  preservation; unmodified native detach result; own-lease and late-attach cleanup; explicit method-not-found; a native
  30ms wait exceeds ordinary 5ms deadline while default requests still time out.
- `tsc -p packages/services --noEmit --incremental false --composite false`: fresh exit 0.
- Same focused client/server commands: exit 2 because existing project-reference
  services/dist declarations do not yet expose new descriptor/implementation exports.
  Root `tsc -b` must refresh declarations; these noEmit runs cannot do that.
- Focused oxlint on touched files: fresh exit 0, 0 errors, 3 pre-existing unused-variable
  warnings in services/node (`commandsService`, `hooksService`, `memoryService`).
- `git diff --check` scoped to touched package areas: exit 0.
- Post `pnpm architecture:check --changed`: exit 1, exactly one new
  manifest-policy-mismatch for dsh-plugin-service requires pending root policy update.
- First scoped oxfmt completed exit 0. A two-file formatting retry exited 134:
  `Failed to write to ...scripts/acceptance/dsh-service-routing.mjs`. File integrity was
  checked with wc/tail and fresh runtime acceptance; no truncation occurred. Final
  scoped formatter retry after space state changed completed exit 0 on nine files.

## Limitations

Runtime routing evidence is not native plugin-equivalence proof. Controller/native tools
tests belong to root and domain work. No retired App business tests were added. Full
`pnpm typecheck` / `pnpm lint` are centralized by root; this subtask does not claim them
passing. Browser/Electron interaction and real remote device runs were not executed here.
