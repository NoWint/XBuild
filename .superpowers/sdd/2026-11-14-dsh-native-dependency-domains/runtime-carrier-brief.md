# Runtime Carrier Continuation

Read docs/plugins/dsh-compatibility/integration-contract.md and the CLI native-domain spec first. Those are the approved requirements.

Ownership: apps/zcode-cli/packages/dsh-runtime/** and scripts/test/cli-lint-admission.test.mjs only. Root owns architecture policy, shared DSH protocol and lockfile. Do not edit unrelated UI or root lint ignores. You are not alone; preserve others' work. No commits or worktrees.

Use Node 24.14.0 via env PATH=/Users/xiatian/.npm/_npx/3e062c1ecdbab29f/node_modules/node/bin:$PATH and pnpm 10.33.2.

1. Fix runtime package lint to `oxlint src tests --no-ignore`, remove the actual unused-parameter warning, and add a real root-linter engineering regression. It must prove positive file count and detection of an 801-line source error from the actual manifest args, not assert source text.
2. Add public `DshDomain.invoke(request, options)` with result, settled, cancel and per-invocation host answerer. Keep request as result wrapper. Do not release prompt/command cancellation or approval at receipt; command activity follows the original `session.query.completed` event and original Agent/descendant wait.
3. Add peer-open/peer-close, optional fetch peerId, remote-stream and stream-uplink exactly as the shared integration contract. Invoke original TypertGateway wireStream, preserve values/undefined, failures, uplink half-close, cancellation and bounded backpressure. Original Peer registration/disposal is the attachment boundary.
4. Tests first, with failing evidence. Real native fixture remote methods must prove unary/stream behavior, two Peer isolation, uplink/end/error/cancel, receipt approval lifetime and true native cleanup. Do not increase timeouts or modify upstream packages.

Root will publish @zcode/shared/dsh-compat shortly. Runtime may retain structurally matching local contract while root integrates it, or use its public schema once ready; coordinate exact signatures rather than fork behavior.

Native baseline has disk pressure (ENOSPC); root audits generated artifacts. Direct dist import succeeds. Avoid broad dependency installs; request root to update lockfile when adding exact upstream dependencies. Existing DSH ABI remains 0.2.2-rc.3 / Cordis4.1.0.

Report to runtime-carrier-report.md beside this brief: red/green commands/output, files, self-review, limits. Return concise status plus report path, never whole-project-complete.
