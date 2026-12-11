# Package Lifecycle Continuation

Read docs/plugins/dsh-compatibility/integration-contract.md and docs/plugins/dsh-compatibility/spec.md first.

Ownership: apps/zcode-cli/packages/adapters/src/dsh-plugins/**, its dsh tests, and adapters/package.json public ./dsh-plugins export only. Root owns architecture/shared/controller/lockfile. You are not alone; preserve all other work. No commits/worktrees.

Use Node24.14.0 via env PATH=/Users/xiatian/.npm/_npx/3e062c1ecdbab29f/node_modules/node/bin:$PATH; pnpm10.33.2. Existing dependencies are installed, disk is under root audit.

Tests before code:
- Reject mutable/unlocked Git sources; require full commit or resolve to full commit before immutable prepare. HTTPS tarballs require verifiable integrity, preserve it in source/inventory. Retain npm exact identity and script-disabled install.
- Validate persisted domain/revision/grant metadata with runtime schemas, reject foreign workspaceIdentity/remoteSessionId, corrupt paths and digest. Do not cast arbitrary stored JSON into contracts.
- Add configure(domainId, patches, scope) to clone the selected existing revision without network, preserve original package files, append Host-owned Profile overlay; changed digest returns awaiting-trust. Preserve old active revision.
- Store prepare input/baseBundles/config provenance for update; update uses original declared source, rollback refers to stored revision (controller handles native stop/start).
- Add catalog store load/add/refresh/remove with asynchronous bounded HTTPS request port and atomically persisted original catalog/source metadata. Removing catalog preserves installed domains. Use current parser, not shell market install text.
- Provide package command adapter for a supplied explicitly pinned pnpm executable + prefix, argument-array execution, cancellation/bounded output, and sanitized environment; never rely on untrusted PATH or inherit credentials. Root chooses distribution runner.
- Extend grant with explicit executionMode ('trusted-process'|'sandboxed') and filesystem ('unrestricted'|'workspace'|'none'). Legacy grants missing mode cannot authorize unrestricted execution. Store validates intent; controller enforces/rejects absent confinement. NativeCode/nativeUi remain distinct. No installation scripts silently run.

Contracts must be named stable exports with examples and Chinese bug comments at non-obvious fixes. Keep each file under800lines. Add stable DSH package error codes instead of parsing text at callers.

Report package-lifecycle-report.md beside this brief with red/green outputs, changed files, APIs and concerns. Root will consume exact signatures, so send them early. Do not claim lifecycle running from enabled boolean.
