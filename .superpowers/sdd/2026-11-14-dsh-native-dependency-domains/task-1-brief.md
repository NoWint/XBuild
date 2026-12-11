### Task 1: Native runtime domain

**Files:** `apps/zcode-cli/packages/dsh-runtime/{package.json,tsconfig.json,src/**,tests/**}`; architecture registration by the controller.

**Consumes:** an already prepared and approved DSH profile, installation anchor, workspace identity, per-domain home, explicit environment and runner.

**Produces:** `startDshDomain(options): Promise<DshDomain>`, `runDshDomainWorker(): Promise<void>`, the serializable contracts in `src/contract.ts` and errors with stable codes. `DshDomain` supports `request`, `subscribe` and idempotent `stop`; SDK requests and Connection fetch/streams preserve native envelopes.

- [ ] Write failing CLI tests for actual process activation, scoped identity, failed enabled plugin, original Hook/tool behavior, dispose and abrupt exit; show the failures before implementation.
- [ ] Embed pinned upstream boot and SDK server, not a handwritten service substitute. Public profile APIs resolve Bundle/Profile patches. Native client modules expose graph and assets without mounting a complete web page.
- [ ] Use IPC distinct from plugin stdout, runtime schema validation, generation-bound correlation and terminal cancellation. Clear inherited secrets; stop before replacement.
- [ ] Exercise a real native plugin and native SDK turn with deterministic local adapter; verify native return values and persistence instead of only parsing a manifest.
- [ ] Record exact tests and unresolved integration prerequisites in the task report.

