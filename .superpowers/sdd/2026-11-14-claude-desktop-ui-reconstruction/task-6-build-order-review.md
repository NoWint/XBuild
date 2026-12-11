# Task 6: Clean Agent Build Order Review

## Spec Compliance

- Spec compliant for this bounded repair. The sole production change adds `@zcode/dsh-runtime` immediately before Bootstrap in the existing ordered list, with a Chinese cause comment: `scripts/build-desktop-agent-cli.mjs:52`.
- Both explicit branches still derive their order from that list; the bare-tsc prepare step remains intact: `scripts/build-desktop-agent-cli.mjs:91`, `scripts/build-desktop-agent-cli.mjs:130`, `scripts/build-desktop-agent-cli.mjs:136`, `scripts/build-desktop-agent-cli.mjs:169`.
- The clean-build spec states ownership, shared order, preservation requirements, an event-order diagram, and behavioral engineering acceptance: `docs/design/claude-desktop-reconstruction/build-validation.md:52`.
- The added regression is an engineering subprocess harness, not an App business unit test or product implementation mock. It copies the real build entry/staging helpers and uses actual public package manifests plus real TypeScript compilation: `scripts/test/build-desktop-agent-cli.test.mjs:77`, `scripts/test/build-desktop-agent-cli.test.mjs:109`, `scripts/test/build-desktop-agent-cli.test.mjs:129`.
- Cannot verify from these diffs: chronological spec-before-code / RED-before-code ordering, actual clean Agent/Desktop builds, full root typecheck/lint, WDIO, real Turbo dependency traversal, production CLI Zod enforcement, and full Sharp/CUA runtime staging. The implementation report distinguishes harness evidence from those root-owned validations: `task-6-build-order-report.md`, sections `Commands And Results` and `Residual Risks And Ownership`.

## Strengths

- Minimal production repair preserves the single order owner and does not introduce a second dependency list or alternate product build path: `scripts/build-desktop-agent-cli.mjs:35`, `scripts/build-desktop-agent-cli.mjs:53`.
- Bootstrap consumes DSH through its public package export with no prebuilt DSH output; compiler errors therefore expose the original missing prerequisite rather than a source-string assertion: `scripts/test/build-desktop-agent-cli.test.mjs:152`, `scripts/test/build-desktop-agent-cli.test.mjs:157`, `scripts/test/build-desktop-agent-cli.test.mjs:162`.
- CLI fixture imports the generated DSH runtime, requires newly emitted Bootstrap declarations, and replaces a deliberately stale bundle. Each branch asserts fresh staged bytes and the retained declaration import: `scripts/test/build-desktop-agent-cli.test.mjs:189`, `scripts/test/build-desktop-agent-cli.test.mjs:194`, `scripts/test/build-desktop-agent-cli.test.mjs:199`, `scripts/test/build-desktop-agent-cli.test.mjs:247`, `scripts/test/build-desktop-agent-cli.test.mjs:255`.
- Turbo command shape is checked explicitly; a missing MCP artifact must reject the build without staging an Agent bundle: `scripts/test/build-desktop-agent-cli.test.mjs:85`, `scripts/test/build-desktop-agent-cli.test.mjs:259`.
- Disposable workspaces are removed through asynchronous test cleanup, and subprocess failures surface captured stdout/stderr: `scripts/test/build-desktop-agent-cli.test.mjs:103`, `scripts/test/build-desktop-agent-cli.test.mjs:245`.

## Issues

- Critical: none.
- Important: none.
- Minor: none.

## Focused Checks

- Risk: DSH might need additional local workspace prerequisites, or expose source rather than generated entries. Checked the actual DSH and Bootstrap manifests. DSH exports `dist/index.d.ts` / `dist/index.js`, has `build: tsc`, and no `workspace:*` dependencies; Bootstrap publicly declares DSH: `apps/zcode-cli/packages/dsh-runtime/package.json:6`, `apps/zcode-cli/packages/dsh-runtime/package.json:15`, `apps/zcode-cli/packages/dsh-runtime/package.json:21`, `apps/zcode-cli/packages/bootstrap/package.json:32`.
- Risk: the tiny diff alone does not show whether both build branches actually consume the shared list or preserve staging/guards. Checked only the named branch/list/guard call sites. Shared list consumption, plugin verification, Turbo delegation, and Agent/CUA staging are unchanged: `scripts/build-desktop-agent-cli.mjs:91`, `scripts/build-desktop-agent-cli.mjs:130`, `scripts/build-desktop-agent-cli.mjs:176`, `scripts/build-desktop-agent-cli.mjs:186`, `scripts/build-desktop-agent-cli.mjs:203`.
- Risk: the supplied source/new-test diffs omit the specification artifact. Checked the assigned build-validation document's clean-order section; it records the bounded behavior and exact direct engineering regression command: `docs/design/claude-desktop-reconstruction/build-validation.md:52`, `docs/design/claude-desktop-reconstruction/build-validation.md:83`.
- Baseline check: `node scripts/check-workspace-freshness.mjs` exited `0`, ahead `0` / behind `0` against `origin/main`; the no-upstream check was explicitly skipped. `mise.toml:2` pins Node `24.14.0`.
- Tests: no regression rerun. The report records intended TS2307 RED failures for both explicit paths and final GREEN `4/4`; the reviewed assertions raise no specific doubt requiring another focused run.
- Reviewed each supplied diff once. No Git state mutation, shared build operation, dependency installation, or source/test/spec modification was performed; only this assigned report was added.

## Assessment

**Task quality:** Approved.

**Reasoning:** The repair corrects the missing generated DSH prerequisite without changing build ownership or branch semantics. The behavioral harness is appropriately scoped and guards fresh output plus a real artifact failure; final release/runtime confidence remains with the controller's actual build and acceptance evidence.
