# Shared Presentation Review Repair

Date: 2026-11-15, Asia/Shanghai. Worker: `shared_review_repair`.

## Status

The three confirmed navigation defects and the narrower, empirically confirmed
menu shadow-token defect are repaired. Final real-component browser suites pass:
shared design system **23/23**, sidebar **31/31**. This is not native/runtime
acceptance or official Claude pixel parity.

The original review's normal-mode overlay disappearance diagnosis is qualified
by the real browser evidence below. It was not silently treated as confirmed.
Root explicitly authorized repairing the actual normal-mode menu token mismatch.

## Ownership And Spec

Read the assignment brief, the independent whole-UI report, the current
reconstruction spec, DESIGN, actual component sources and browser fixtures before
source edits. The existing spec already described the four intended boundaries.
Root corrected its inaccurate split/menu wording to the current single-action
New Task group before implementation. No duplicate spec or new product feature
was introduced.

Read architecture-governance, systematic-debugging, test-driven-development and
its good-tests reference, receiving-code-review, React best practices,
agent-browser and verification-before-completion instructions.

Only these files were edited by this worker:

- `/Users/xiatian/Desktop/projects/Xbuild/packages/ui/src/desktop-design-system.css`
- `/Users/xiatian/Desktop/projects/Xbuild/packages/ui/src/project-sidebar/ProjectSidebarNavigation.tsx`
- `/Users/xiatian/Desktop/projects/Xbuild/packages/ui/test/browser/manual-review/pending/claude-desktop-design-system.fixture.tsx`
- `/Users/xiatian/Desktop/projects/Xbuild/packages/ui/test/browser/manual-review/pending/claude-desktop-design-system.test.mjs`
- `/Users/xiatian/Desktop/projects/Xbuild/packages/ui/test/browser/manual-review/pending/sidebar-user-id.fixture.tsx`
- `/Users/xiatian/Desktop/projects/Xbuild/packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs`
- This report.

`NewTaskButtonGroup.tsx` was not changed. Existing unrelated dirty-worktree
changes, including global focus resets, pane work, preload/build work, DSH,
protocol, policy, package and lockfile changes, were preserved.

## Repairs And Evidence

### 1. Overlay Shadow: Qualified Diagnosis, Confirmed Token Mismatch

The new acceptance mounts actual DropdownMenu, Popover and Dialog components.
It opens through their real triggers, settles root animations and explicitly
records actual content-root keyboard focus, computed shadow, independently
resolved `--desktop-shadow-popover`, outline and Esc focus return.

The disabled-only real menu naturally retains root focus. An enabled menu's
normal focus handler immediately roves into an enabled item, so the original
enabled-menu test remains a separate regression; it is not falsely presented
as content-root focus evidence.

Before source changes:

- Normal Popover and Dialog root focus already matched the shared shadow token
  in both themes. The review's claim that their normal shadow disappears was
  **not reproduced**.
- The disabled-only menu had `focused: true`, `focusVisible: true`, but used the
  legacy Tailwind `!shadow-md` rather than the shared overlay token in both
  themes. The normal-mode token assertions failed twice for that real mismatch.
- Important declarations reverse cascade-layer precedence. The existing
  layered menu utility outranked the unlayered shared important shadow, so
  increasing unlayered specificity would not address this observed defect.

Only the shared overlay shadow declaration moved to `@layer base`. Important
base-role shadow now outranks the legacy important utilities and the unlayered
reset. Radius and motion declarations remain unlayered. No focus/reset selector,
outline, focus handler, stacking, timing owner or component was changed.

Forced-colors browser tests keep the native UA behavior. They assert real root
focus and Esc return and record shadow; they do not require a painted shadow.
Final dialog dark/forced-colors evidence is naturally:

```json
{"focused":true,"focusVisible":true,"shadow":"none","expectedShadow":"none","outline":"none"}
```

An early diagnostic temporarily isolated forced-color-adjust to investigate
author precedence. Root rejected using that isolation as acceptance evidence.
It was removed before the final RED/GREEN cycle and never added to production.
Those diagnostic failures are not the justification for the repair.

Final normal light disabled-menu and Popover evidence matches:

```text
focused=true; focusVisible=true; outline=none
actualShadow=expectedShadow=
rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px,
rgba(0, 0, 0, 0.12) 0px 8px 24px 0px,
rgba(0, 0, 0, 0.08) 0px 2px 6px 0px
```

### 2. New Task Navigation Geometry

RED on the actual navigation group:

```json
{"groupHeight":32,"actionHeight":21,"labelSize":14,"iconSize":16,"fits":true}
```

Desktop expected 26px group/action and 13px caption; narrow expected 44px
group/action and 14px text. Four new desktop/narrow/theme assertions failed.

The existing direct-child `role="group"` now consumes the same navigation role
as Button descendants. Its actual child action fills the row and inherits the
role's font size. No API extension, synthetic menu, new control, state owner or
callback was added.

The four GREEN cases verify actual label-click creation occurs once, disabled
NewTask rejects creation, icon remains 16px, and real Automations and Plugin
Marketplace navigation actions retain geometry and callbacks.

The current NewTask group remains its pre-existing non-keyboard-operable div
structure. That residual accessibility issue was outside this authorized
presentation repair and was not hidden behind a fabricated keyboard test.

### 3. Remote No-Device Mobile Inset

The actual remote/no-device navigation computed top padding was 12px rather
than its required 44px. The unlayered generic padding had superseded the layered
`max-md:pt-11`.

The same existing remote/no-device condition now attaches the local
`xb-sidebar-mobile-controls-inset` role. Its narrow media rule preserves the
original spacing-based inset. Normal desktop/device navigation retains generic
padding; no remote attachment or navigation owner changed.

Four GREEN cases mount the real ProjectSidebarNavigation, DeviceHeader and
DesktopTopOverlay. No-device top padding is 44px, top New Task is above the
sidebar group and both real click callbacks work; device top padding remains
12px and its 44px switch-device command works. Remote brand/plugin entries
remain omitted as before.

### 4. Wordmark Text Tracking

All four actual child-span assertions initially read `-0.45px`. The explicit
`tracking-tight` child declaration was removed so the existing zero-tracking
wordmark role applies. Four theme/viewport assertions now read zero.

### Acceptance Infrastructure

Fixtures use real product components and retain pre-existing isolated IO/store/
shortcut boundaries. Their local callback results prove presentation callback
wiring, not native task creation, Host admission, accepted configuration or
remote runtime behavior.

Sidebar Vite now uses its own `/tmp/zcode-sidebar-user-id/vite-cache`, disables
HMR for deterministic acceptance and emits a standards-mode doctype. The shared
fixture retains its existing dedicated artifact/cache directory. No shared
desktop output or production profile was touched.

## Commands And Results

All commands ran from `/Users/xiatian/Desktop/projects/Xbuild`. The execution
prefix below is the actual fixed Node environment used for pnpm/browser gates;
it selects Node 24.14.0 without changing repository tools or installing anything.

```bash
env PATH=/Users/xiatian/Library/Caches/pnpm/dlx/977832edbd9a8914f7f21ebca269f54874e0d64a4b3a6089477f57b8e0f8c856/1a1da8902ce-c585/node_modules/node/bin:$PATH COMMAND
```

Baseline:

```bash
node scripts/check-workspace-freshness.mjs
pnpm architecture:check --changed
```

Freshness exit 0: ahead 0 / behind 0 origin/main; no tracking branch, upstream
check skipped. Initial fixed-Node architecture exit 0: violations 0, baseline 0,
new 0.

### Definitive RED

Commands below used the fixed-Node prefix above:

```bash
node --test --test-name-pattern='真实 New Task|真实字标|真实手机远控' packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs
node --test --test-name-pattern='CDR-DS-05' packages/ui/test/browser/manual-review/pending/claude-desktop-design-system.test.mjs
```

Sidebar RED exit **1**: tests 12, pass 0, fail 12; exact observed failures were
32 vs 26/44 group height, -0.45 vs 0 text tracking and 12 vs 44 no-device inset.
Device-branch assertions also caught the unfixed NewTask 32 vs 44 geometry.
These were browser assertion failures, not server/bootstrap failures.

Final overlay RED after removing forced-color overrides and after settling
animations: exit **1**, tests 12, pass 10, fail 2; only normal light/dark
disabled-menu shared-token mismatches failed. Normal Popover/Dialog root-focus
and native forced-color focus/return checks passed. Duration 11353.693542ms.

Earlier overlay diagnostic runs were superseded: the first run incorrectly tried
to keep an enabled menu's root focused; the second included forced-color-adjust
isolation. Neither is presented as definitive regression evidence.

### Individual GREEN

Each source repair was applied separately and its covering test rerun:

```bash
node --test --test-name-pattern='真实字标' packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs
node --test --test-name-pattern='真实 New Task' packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs
node --test --test-name-pattern='真实手机远控' packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs
node --test --test-name-pattern='CDR-DS-05|CDR-DS-02' packages/ui/test/browser/manual-review/pending/claude-desktop-design-system.test.mjs
```

All exit **0**. Counts respectively **4/4**, **4/4**, **4/4**, **14/14**.
Durations respectively 4433.9735ms, 5195.349542ms, 4847.0125ms, 13941.873833ms.

### Final Full Browser GREEN

After scoped formatting:

```bash
node --test packages/ui/test/browser/manual-review/pending/claude-desktop-design-system.test.mjs
node --test packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs
```

Shared: exit **0**, tests 23, pass 23, fail 0, cancelled/skipped/todo 0,
duration 30586.193041ms.

Sidebar: exit **0**, tests 31, pass 31, fail 0, cancelled/skipped/todo 0,
duration 49566.407833ms.

Shared tests print Motion's expected reduced-motion warning. The early sidebar
run printed KaTeX's pre-existing quirks-mode warning; adding its doctype removed
that warning in final runs. Vite chose another free port when parallel fixture
servers initially wanted the same default port. All browser/server sessions
closed through their test teardown; no startup error was accepted as RED.

### Final Gates

```bash
pnpm lint packages/ui/src/project-sidebar/ProjectSidebarNavigation.tsx packages/ui/test/browser/manual-review/pending/claude-desktop-design-system.fixture.tsx packages/ui/test/browser/manual-review/pending/claude-desktop-design-system.test.mjs packages/ui/test/browser/manual-review/pending/sidebar-user-id.fixture.tsx packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs
pnpm fmt:check packages/ui/src/desktop-design-system.css packages/ui/src/project-sidebar/ProjectSidebarNavigation.tsx packages/ui/test/browser/manual-review/pending/claude-desktop-design-system.fixture.tsx packages/ui/test/browser/manual-review/pending/claude-desktop-design-system.test.mjs packages/ui/test/browser/manual-review/pending/sidebar-user-id.fixture.tsx packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs
pnpm architecture:check --changed
git diff --check -- packages/ui/src/desktop-design-system.css packages/ui/src/project-sidebar/ProjectSidebarNavigation.tsx packages/ui/test/browser/manual-review/pending/claude-desktop-design-system.fixture.tsx packages/ui/test/browser/manual-review/pending/claude-desktop-design-system.test.mjs packages/ui/test/browser/manual-review/pending/sidebar-user-id.fixture.tsx packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs
```

Final scoped lint exit **0**: 0 warnings, 0 errors, 5 files, 94 rules.
Final format exit **0**: all 6 matched files correctly formatted.
Final architecture exit **0**: violations 0, baseline 0, new 0.
Owned tracked diff-check exit **0**.

Initial format check exited 1 on three modified files. This was repaired using:

```bash
pnpm fmt packages/ui/src/project-sidebar/ProjectSidebarNavigation.tsx packages/ui/test/browser/manual-review/pending/claude-desktop-design-system.test.mjs packages/ui/test/browser/manual-review/pending/sidebar-user-id.test.mjs
```

Unscoped `git diff --check` exited **2** on existing, outside-owned
`packages/ui/src/styles.css:2561: new blank line at EOF`; preserved and reported,
not misrepresented as a whole-worktree pass.

Root owns and will execute current-source full `pnpm typecheck`, full lint,
builds, staged native WDIO/packaging and production validation. This worker did
not run them, overwrite desktop out, install dependencies, commit, push, reset
or access a real/private profile.

## Artifacts And Limits

Shared screenshots and exact root-focus JSON:
`/Users/xiatian/Desktop/projects/Xbuild/packages/desktop/.e2e-artifacts/claude-desktop-design-system/`.
Examples include `root-focus-disabled-only menu-light-none.json`,
`root-focus-popover-light-none.json`, `root-focus-dialog-dark-active.json`.

Navigation/account/task/search screenshots:
`/tmp/zcode-sidebar-user-id/`.
Examples include `navigation-light-390.png`, `remote-navigation-dark-0.png`,
`remote-navigation-light-1.png`.

Visually inspected the narrow actual navigation screenshot, dark no-device
remote screenshot and focused disabled-menu image. Top controls and navigation
do not overlap in that isolated fixture. Content-root screenshots crop to the
component bounds, so computed shadow JSON, not that cropped image alone,
establishes the shadow token.

No native runtime/provider/file/remote replay state or official comparison was
executed by this worker. No Windows/Linux/iOS device verification or pixel
parity claim is made. Independent re-review remains required.
