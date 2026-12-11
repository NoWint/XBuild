# Runtime Review Fix Round 1

Read runtime-carrier-brief.md, runtime-carrier-report.md and docs/plugins/dsh-compatibility/integration-contract.md first. Prior worker was interrupted before implementing review fixes. Do not recreate the carrier.

Ownership: apps/zcode-cli/packages/dsh-runtime/** and existing runtime engineering lint case only. Root owns controller/server/shared/policy/lockfile. You are not alone; preserve all others' work. No commits/worktrees. Node24.14.0 and pnpm10.33.2; free space now adequate.

Two required fixes:

1. P1: worker-only SIGKILL and releasing domain/home ownership on exit can leave a real descendant alive. Cover actual child processes, normal stop, startup failure, forced timeout and abrupt exit. Use a platform-owned async process lifetime adapter and await verified owned process/group/tree cleanup before permitting data reuse. Never treat PID exit, taskkill invocation or arbitrary catch as proof. POSIX process groups do not contain detached/native escape: if a requested platform or an unclean exit cannot prove resource release, retain/quarantine its data ownership and fail closed with explicit diagnostics. Do not silently broaden to "cooperative descendants only" and claim full isolation. Windows requires a real supported ownership mechanism or explicit unsupported activation; do not pretend taskkill after a vanished root covers all descendants. No new environment variable without root's prior spec definition. A metadata lease is not a security credential or OS sandbox.
2. P2: duplicate same-Peer streamId is correctly rejected by NativeRuntime but worker emits a successful receipt then an error addressed to the incumbent. Reject only the new request before publishing metadata/stream terminal; existing stream remains correlated and continues. Test actual duplicate admission, incumbent continuation, cancellation and same id across different Peers.

Keep ConfigEditor adaptation unimplemented pending explicit approval; preserve the known settings-loss failing acceptance evidence honestly. The root controller's domain shutdown now revokes transport leases then calls one native stop; standalone detach still uses peer-close.

Test first. Run package build/typecheck/lint and focused covering native tests; report broader tests and explicit environment limits separately, never claim all native/UI tests green while the known settings regression remains red. Append fixes/output to runtime-carrier-report.md and refresh scoped review patch. Send public contract changes early. Do not run root/CLI-wide gates.
