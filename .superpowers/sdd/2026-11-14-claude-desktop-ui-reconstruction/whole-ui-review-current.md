# Independent Whole UI Review

Review time: 2026-11-15 03:27 CST.
Reviewer: available fallback reviewer; the requested higher-model initialization failed with external402 before a review was performed. This is a new independent review, not a continuation of a completed high-model review.
Scope: the presentation reconstruction represented by `whole-ui-review.diff` and `whole-ui-new-css.diff`, with focused current-source call-site inspection. No commit, source/index/HEAD modification, build, typecheck, lint or WDIO execution was performed by this reviewer. Only this report was written.

## Verdict

**Quality verdict: With fixes; not ready for whole-application acceptance or delivery.**

The implementation is substantially presentation-only and preserves the existing configuration, file, draft, pane and projection owners in the reviewed changes. Four actionable P2 presentation/integration defects remain below. Whole-app startup, live runtime and final production validation are still separate required work; the passing fixtures do not establish them. This is not a pixel-parity certification.

## Findings

### P2: The overlay shadow protection still loses when the content root owns focus

References:

- `packages/ui/src/desktop-design-system.css:172` and `:180`.
- `packages/ui/src/styles.css:10`, `:129` and `:138`.
- `packages/ui/test/browser/manual-review/pending/claude-desktop-design-system.test.mjs:155`.

The new shadow rule has the selector `[data-slot="..."]`, specificity `(0,1,0)`, and `!important`. The stylesheet is imported before the later unlayered `*:focus` / `*:focus-visible` reset, which has the same specificity and also sets `box-shadow: none !important` (including the WebKit alias). Consequently the later reset still wins whenever the menu/dialog/popover content element itself owns focus. An open menu with no enabled focusable item is a concrete applicable state; focus is then retained by its content root rather than transferred to an enabled item. The same source-order conflict exists in forced-colors mode.

The passed fixture opens a menu that contains an enabled item and reads its shadow after keyboard opening. It does not assert `document.activeElement === menu`, nor explicitly focus the content root. Its success therefore does not resolve this named risk. This is a confirmed CSS cascade conflict, not a claim that a new native run failed.

Fix the narrow overlay exception at a specificity/layer/source position that actually beats the reset, without adding descendant outlines or a second composer focus ring. Add an actual content-root-focus assertion, including a disabled-only menu, and retain the existing shadow and focus-return assertions.

### P2: New Task is excluded from both compact navigation and the mobile touch floor

References:

- `packages/ui/src/desktop-design-system.css:35` and `:199`.
- `packages/ui/src/project-sidebar/ProjectSidebarNavigation.tsx:125`.
- `packages/ui/src/NewTaskButtonGroup.tsx:18`, `:33` and `:38`.

The navigation role styles only descendants with `data-slot="button"`. Its most important command, `NewTaskButtonGroup`, is instead a clickable `div role="group"` with `h-8`, no `data-slot`, and no `xb-sidebar-row`. Its child also explicitly uses `text-ui-base`. It therefore stays 32px/base rather than participating in the new 26px/caption desktop navigation and the minimum 44px mobile target. The mobile target defect is especially relevant because this component is also rendered in remote navigation.

The 19-case sidebar fixture mounts real project/task/footer/search components but does not mount this navigation component; the whole-app case only checks that navigation exists. Those assertions cannot establish this primary command's geometry. The existing non-keyboard-operable `div` structure predates the diff, so this review does not attribute that prior accessibility defect to the reconstruction, but the new role integration leaves it unaddressed.

Maintain an acceptance assertion for the actual New Task command, then make it consume the same compact/touch role as the other navigation commands. Reuse the shared Button if changing its semantics is authorized; keep its disabled guard, telemetry and existing single creation callback.

### P2: The shared navigation padding removes the remote mobile reserved inset

References:

- `packages/ui/src/desktop-design-system.css:29` and `:32`.
- `packages/ui/src/project-sidebar/ProjectSidebarNavigation.tsx:114`.
- `packages/ui/src/app-shell/WorkspaceShellLayout.tsx:2946`.

The new unlayered `.xb-sidebar-navigation` rule sets `padding-block` to 12px. The existing remote/no-device-navigation branch still applies `max-md:pt-11` to reserve 44px at the top. Tailwind utilities are layered, so the unlayered role wins over this utility; the intended top reservation is reduced to 12px. The shell still renders the absolute top overlay, and the source comment explicitly associates the reservation with the mobile top controls.

The loss of the reserved padding is confirmed from selector/layer ownership. An actual remote/no-device screenshot or click-overlap reproduction was not executed, so this report does not claim one. No current fixture asserts that branch's top reservation.

Place the generic role in a compatible cascade layer, or explicitly scope/override its block-start padding for the existing remote variant. Add a narrow remote/no-device-navigation acceptance assertion for the preserved inset and top-control hit areas; do not alter remote attachment, replay or navigation state ownership.

### P2: The wordmark still applies negative tracking on its actual text element

References:

- `packages/ui/src/project-sidebar/ProjectSidebarNavigation.tsx:122`.
- `packages/ui/src/desktop-design-system.css:42`.
- `docs/superpowers/specs/2026-11-14-claude-desktop-ui-reconstruction-design.md`, continuation zero-letter-spacing contract.

The current wordmark span still contains `tracking-tight`. The zero `letter-spacing` on its parent `.xb-sidebar-wordmark` is only an inherited value and cannot override an explicit child declaration. The actual XBuild text therefore retains negative tracking despite the continuation contract and ledger's statement that wordmark tracking was fixed.

Remove the tight tracking from the span or apply the zero role to the actual text element. Add a computed-style assertion on that span, not just the parent or greeting. Other unchanged `tracking-wide` uses in subagent/tool metadata were noticed, but are not expanded into additional findings without an explicitly authorized broader typography migration.

## Strengths

- No new Agent, Runtime, Host, command queue, theme store, model registry, search index or file service was introduced in the UI review diff. The largest behavior removal is the greeting's redundant size-measurement state, matching the explicit fixed-role/natural-wrap requirement.
- The new roles centralize reading width, header geometry, composer surfaces and motion durations; ordinary panels now have defined semantic backgrounds rather than relying on window transparency.
- Model selection edits are confined to shrink constraints and icon sizing. Existing provider groups, locked/pending states, selection callbacks and combined effort controls remain present.
- Attachment edits preserve the existing removal callbacks, `prepareForSend`/adoption path and readiness gate. Percentage typography now uses a declared role; removal discovery adds keyboard focus and non-hover support.
- Preview cards retain their real targets and the separate body/segmented-open actions. The inspected file routing still passes `workspaceIdentity` and `workspaceRemoteSessionId`; the preview header still uses the existing reader/guest lifecycle and portal.
- Markdown uses the declared prose role without modifying Streamdown parsing, citations, streaming cache ownership or the independent code preference. The preserved font owner writes only `--ui-font-size`, not root font-size.
- `Shimmer` correctly addresses a JS animation owner: reduced motion renders a static element instead of assuming a CSS transition reset stops Motion's loop. No runtime phase or elapsed-time state was replaced.
- Sidebar project/task actions, compound identity, multi-line workflow/status layout, account actions and cmdk selection/history code were not removed or replaced with mock product data.

## Focused Ownership And Entry Audit

| Area | Source evidence in reviewed scope | Limit |
| --- | --- | --- |
| Model/provider/effort | Existing `ModelConfigSelect` groups, pending/locked state and callbacks retained | Fixture selection does not prove accepted runtime configuration or persistence |
| MCP/plugin/settings | `SettingsPage` content dispatch and settings intent registry unchanged; modelProvider, plugin, mcp, skill, permissions/customization, remote, browser/CUA and other currently registered sections retained | No exhaustive native section/action execution yet |
| DSH | No DSH registration, source settings service, protocol or runtime code is changed by this UI package | Unrelated concurrent DSH implementation is outside review; do not invent a DSH-only Settings tab when the current registry has none |
| Sidebar/account/search | Existing task/project callbacks, menu data, usage/login/logout/locale/theme/zoom/remote actions and cmdk sources retained | Actual primary navigation was not included in the 19-case fixture; findings above apply |
| Panes/terminal/files | Existing full-view, resize, saved width and content lifecycle owners retained | Motion wrapper and 3px-to-4px handle work is separately pending; native pane action assertions have not executed |
| Draft/upload | Existing renderer draft and attachment owners remain; no accepted-input queue introduced | Fixture textarea preservation is not the actual Lexical/Host integration |
| Workspace/remote identity | `workspaceIdentity?.trim() || workspacePath` remains at inspected composer call-sites; remote identifiers continue through preview/routing | No desktop-continuous or web-remote-replayable run was executed by this reviewer |
| Focus/disabled | Existing Radix handlers and disabled behavior retained; profile focus border now physically exists | Overlay root-focus shadow conflict remains; broad ring-only legacy controls were not claimed repaired |
| Font/mobile/motion | Declared UI/prose/welcome roles and isolated code preferences retained; command search includes mobile-safe input role | Zero tracking and primary navigation touch coverage incomplete; actual persisted preference/mobile remote validation pending |

The new CSS is unlayered and therefore intentionally stronger than normal Tailwind utilities. The remote padding finding demonstrates why this must be audited at state-specific call-sites rather than treating the entire stylesheet as a neutral token addition. No stateful React abstraction or new dependency was found in this UI diff.

## Evidence And Assumptions

- Reviewer executed `node scripts/check-workspace-freshness.mjs`: exit 0, ahead 0 / behind 0 of origin/main. The branch has no upstream, so its behind-upstream check was skipped. This is not a typecheck/build pass.
- Latest supplied scoped evidence is 11 shared/Markdown browser cases, 29 model+file browser cases and 19 sidebar/account/search browser cases. Existing reports were read; they were not rerun. The model report explicitly records the earlier 28/29 failure and later 29/29 success, along with uncontrolled/controlled Tooltip warnings.
- The 29-case model/file fixture deliberately uses synthetic callback owners, a textarea draft, isolated IO and an explicit narrow submenu width. It cannot prove production mobile submenu policy, provider acceptance, file reading or download.
- `progress.md` records fixed-Node typecheck and architecture passes and root lint with 99 warnings/no errors at an earlier checkpoint. These are historical parent-owned results, not fresh checks of changes still pending in this review.
- Actual isolated Electron startup is currently blocked before CDR assertions: `preload-error` reports `module not found: zod`, `window.zcode` is absent, renderer entry rejects reading `printPageToPdf`, and root is blank. `build-validation.md` records this confirmed bundle-closure cause and the sandbox-preserving repair in progress. The UI review does not relabel this as a rendering/typography bug.
- The new native CDR pane assertion is maintained, but source inspection still shows `aria-[orientation=vertical]:w-[3px]` and no `xb-animated-pane` wrappers at the named actual outer panels. This is known assigned work, not an additional unowned regression finding. Its GREEN/native evidence remains pending.
- The reviewed native CDR case currently covers real menus, navigation counts, section reachability, draft retention, narrow-window geometry and named pane motion. It does not itself assert every provider/MCP/DSH action, live Thinking/tool/permission/error/background state, file content/download or replay recovery. Those must retain and execute their dedicated existing cases.
- Same-state lawful official Claude captures are still unavailable. No overlay/difference score, pixel consistency percentage, 1:1 claim, Windows/Linux device claim or iOS claim is justified.
- `coverage.md` is older than the ledger/reports: it still says pinned reruns are underway and baseline architecture failed. Refresh it with exact current artifacts after final validation; its current conservative wording is stale, not a false native pass.
- Concurrent work may change source after this timestamp. The four findings refer to the current text inspected at review time; use a scoped re-review after fixing them.

## Required Closeout

Resolve the four findings with focused acceptance maintenance and rerun their relevant browser assertions. Complete the separately assigned pane/preload work, then execute the current-source native cases, dedicated runtime/file/remote regressions, required root checks and no-bridge production build in the parent's serialized order. Update the coverage/build/ledger records with exact execution artifacts and remaining official-reference limits. Do not promote pending cases or claim full-app acceptance from fixture counts alone.
