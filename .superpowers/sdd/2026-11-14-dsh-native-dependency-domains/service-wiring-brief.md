# Scoped Service Wiring

Read docs/plugins/dsh-compatibility/integration-contract.md first. Shared @zcode/shared/dsh-compat is now available (strict DshDispatch/DshResult/DshEvent/DshEventSubscription); ServiceChannels.DshPlugins exists. Root owns shared/schema, CLI controller/server/build assets and architecture policy.

Ownership: packages/services/src/dsh-plugins/**, services accessor/index/node and zcode-agent's two native forwarding methods; packages/client/src/remoteServiceAccess.ts; existing desktop remote/source service registration/facade wiring and server/web fallback as necessary. No UI components or unrelated edits. New source files only within managed dsh-plugin-service. You are not alone; preserve all others' work. No commits/worktrees, no broad reinstall or build cache.

Produce IDshPluginService with dispatch(params:DshDispatch):Promise<DshResult> and onDynamicDshEvent(params:DshEventSubscription):Event<DshEvent>. Bind descriptor to existing RPC DI. The service is a thin route to the existing per-Host plugin-management CLI; it owns no native Context, Session, queue, inventory or runtime. Existing ZCode plugin service unchanged. Agent raw methods dispatchDshPlugin/onDynamicDshPluginEvent subscribe strictly validated plugins/dsh/event; scoped payloads retain original data, identity and remoteSessionId. No fixed business timeout for SDK wait/streams; cancellation is the explicit cancel command.

Each trusted Host connection must have a facade: inject its trusted clientMode, track only attachments obtained by that facade, reject invoke/answer/cancel/events/detach for foreign tokens/generations, and detach exactly its own leases on connection close. Never trust requested UI clientMode or route by cwd alone. Existing remote attachment scopes continue to validate actual identity and remoteSessionId; phone reuses existing Host and domain, no additional Agent/Host.

SourceServerWorkspaceIdentityChannelServer must special-case DshPlugins: map envelope scope and overview/replay event scopes only; never recursively rewrite native request/result/payload strings or client graph. Document cause in Chinese. Remote proxy existence isn't backend availability: method-not-found must remain explicit unsupported, not empty overview success.

Keep all fallback accessors type-complete and fail closed. Expose implementation only from services/node, browser-safe descriptor/types from services/index. New service module requires rpc/shared/services/dsh-compat-protocol (root records architecture).

Regression: do not add retired App business unit tests. Before behavior edits, add an executable runtime acceptance under scripts/acceptance/dsh-service-routing.mjs: real @zcode/rpc MessagePort channel + service/facade + deterministic protocol peer, asserting roundtrip untouched native payload, trusted mode, foreign attachment denial, same-path different identities, cleanup and envelope-only identity mapping. It is runtime routing evidence, not native plugin-equivalence proof. Use existing actual RPC/transport APIs, not a hand-written RPC. Root CLI tests independently exercise real native domain/tools. If runtime setup cannot execute due ENOSPC, report exact limitation; don't mark passing.

Node24.14.0 / pnpm10.33.2 via cached Node path in sibling briefs. Full root typecheck/lint centrally by root after integration; run focused relevant typechecks only if space permits. ConfigEditor write-carrier approval is pending, do not implement native settings persistence or loosen trust in this task.

Report service-wiring-report.md beside brief with files, exact executed checks, red/green routing evidence and limitations. Return concise status plus path.
