# SDD ledger - plan: docs/superpowers/plans/2026-11-14-claude-desktop-ui-reconstruction.md

## Continuation 2026-11-15

Work in the existing user-authorized checkout on feat/dsh-domain-compatibility.
Do not commit, push, create a PR, copy Claude assets, or revert unrelated DSH changes.
No prior ledger or task-review evidence was present at continuation.

- Baseline freshness: passed, ahead 0 / behind 0 relative to origin/main.
- Baseline architecture: failed, one unmanaged-new-file violation for the existing edited packages/ui/src/v4/ConversationUserInputBubble.tsx.
- Default Node: 26.7.0. Pinned Node 24.14.0 resolved from the existing pnpm dlx cache; all final checks must use its bin directory in PATH.
- Claude installed version rechecked: 5.11492.5. No private profile or existing chat data accessed.
- Initial fresh comparator run under default Node: 100 passed, 0 failed. Pinned Node 24.14.0 rerun: 100 passed, no warnings.
- Initial fresh shared-component browser run under default Node: 9 passed, 0 failed, one Node DEP0205 warning. Pinned Node rerun: 9 passed, no warnings.
- Pinned Node baseline root typecheck: passed, exit 0.
- Shared typography RED: 9 tests, 3 passed / 6 failed only on expected greeting letter spacing (-0.55px / -0.8px versus 0px). Exit 1; no runtime failure claimed.
- Root fixed greeting/wordmark tracking and direct sidebar auxiliary-title roles after acceptance maintenance; composer drag overlay shares its shell radius.
- Existing legacy user-message presentation path admitted narrowly in architecture policy; DSH policy edits preserved.
- Source audit: there is no conversation wide/full setting. Corrected spec/plan to preserve actual full-pane/split/resize owners and retain the intended 768px reading rail.

## Continued Evidence

- Task1 alpha-overlay fix: core 100/100 and actual Chromium 1/1 passed; separate browser regression preserves the 800-line source gate. Independent re-review approved the scoped implementation and marked the original P2 addressed.
- Task4 actual sidebar/account/search components: 19/19 browser cases passed. Independent review approved spec compliance and quality; native account/search and Settings evidence remains pending.
- Task5 recovered six source edits and pre-implementation artifact/context browser RED (12px/40px versus 8px/36px, missing focus/touch discovery). Root supplied the shared artifact/open/preview/composer roles.
- Actual Markdown RED: two theme cases failed only on real paragraph 14px versus the specified 15px. Root changed MessageResponse's own default to text-ui-prose without changing parser/citation/code settings.
- Desktop missing direct Zod dependency repaired; fixed-Node full typecheck and architecture passed. Root lint passed with 99 existing warnings and no errors.
- First current-source WDIO build produced Main/Host/Renderer but stopped before app assertions on a DSH controller type import. Concurrent source owner subsequently aligned it to DshInvocation; Root did not restore any removed alias.
- Fresh full Agent build then passed bootstrap and required plugin runtimes but rejected Core's undeclared Zod 4.6.6 import. Root declared its already-used Zod 4.6.5; install and rebuild in progress. Old October CLI/staged bundles are not current evidence.
- Standard cache pruning and command-line host-only frozen install recovered disk without deleting profiles, old builds or repository platform configuration. At latest continuation roughly 10Gi was available.

## Plan Status

- Task 1: complete for engineering tooling (core/browser passing, scoped independent review approved). Original pre-continuation RED unavailable; alpha-fix RED is recorded.
- Task 2: accepted case catalog and pending test recovered; missing account/model/attachment/Side Pane assertions must be maintained before product edits.
- Task 3: partial implementation recovered; shared CSS/primitives browser evidence only, not whole-app coverage.
- Task 4: source and scoped browser implementation reviewed; complete native shell/sidebar/account/search acceptance still pending.
- Task 5: shared file roles and actual Markdown integration in progress; browser/native regression and runtime-state acceptance remain.
- Task 6: pending; final fixed-Node checks, isolated current-source E2E, production build, independent review, delivery reports.

## Ownership

- Root: specifications, shared CSS, acceptance maintenance, public research, integration, final validation and build.
- remaining_ui_audit: read-only UI/data-owner inventory.
- native_validation_entrypoints: read-only E2E/build entrypoint and isolation inventory.
- sidebar_account_search: Task4 remaining sidebar/account/search source and its scoped browser/command-center acceptance.

## Evidence Boundaries

Same-state legal Claude captures are unavailable in the recovered evidence.
Static measurements do not prove active runtime branches.
Shared-component fixtures do not prove actual app, Agent, Thinking/tool/file or remote behavior.
Keep CDR-09 uncertified until an actual matching reference/candidate comparison exists.

## Continuation: native startup diagnostics

- Freshness passed again; pinned-Node architecture baseline passed with zero violations.
- Existing current-source E2E output was reused only before any new root typecheck or renderer build.
- Diagnostic run `desktop-e2e-20261114190936355-p31815-1f36614bfbc6db9d` reproduced the before-all timeout. Screenshot is blank; DOM has readyState complete, empty root/body, no test IDs, and no renderer bridge. No CDR assertions executed.
- Entry-module diagnostic run `desktop-e2e-20261114191302460-p34145-ac2ddabf8afb4b5b` reproduced it and captured a cached module rejection: `Cannot read properties of undefined (reading 'printPageToPdf')`. This points at a missing preload bridge, not onboarding latency.
- Current preload output contains external `require("zod")`. The sandbox preload error is being captured before treating that bundling hypothesis as confirmed.
- Side Pane audit identified three missing motion-role wrappers (two Side Pane, one terminal) and an explicit 3px override of the shared 4px resize handle. Spec now explicitly supersedes the historical 3px rule. Product edits remain pending an executable RED assertion.
- Build-order subtask added a behavioral temporary-workspace regression; source worker reports RED on missing DSH entry and GREEN after adding it to the existing ordered list. Independent review and actual full rebuild remain pending.

- Native run `desktop-e2e-20261114192647983-p43778-ba83db2bc88e34a6` rebuilt Desktop after preload repair. The renderer entry now loads and preload-errors is empty; the screenshot is the real direct API-key form, not a blank renderer. No CDR assertions yet: test setup still assumes the removed API-key chooser.
- Current-source audit also found the launcher/helpers seed `.zcode/v2` while current production data-root fallback is `.xbuild/v2`. Central test-isolation alignment is under investigation; no production path, authentication or Runtime change is authorized to mask it.
- Build-order independent review approved spec and quality, with no findings. Full actual rebuild remains separate.
- Preload regression reports development/production RED on missing Zod and GREEN 20/20; E2E typecheck passed after removing a nonpublic diagnostic-only Electron preferences read.
- Available-model independent whole-UI review completed and found four P2 issues: focused overlay-root shadow cascade, New Task group geometry, mobile remote top inset, and child wordmark tracking. Source-based repair is underway with new browser RED/GREEN; the quota-failed high-model review is not counted.
