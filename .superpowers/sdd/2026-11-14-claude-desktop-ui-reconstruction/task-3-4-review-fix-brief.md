# Shared presentation review fix

Read this first. These are your requirements and ownership.

## Reviewed Findings

Read the full independent report:
`.superpowers/sdd/2026-11-14-claude-desktop-ui-reconstruction/whole-ui-review-current.md`.

Four current-source P2 findings have been verified by Root:

1. Overlay role shadow (unlayered, specificity 0,1,0, important) loses to the
   later equal-specificity global `*:focus` / `*:focus-visible` shadow reset.
   Preserve shadow while the actual overlay content root owns focus.
2. New Task is a real group wrapper with h-8, not a shared Button or
   sidebar-row; it remains 32px rather than desktop 26px / narrow 44px.
   Align the actual group and child content, retaining its existing single
   create action, disabled guard and telemetry. It has no options menu;
   do not invent one.
3. Unlayered navigation padding-block overrides the existing
   `max-md:pt-11` condition for remote control without device navigation.
   Preserve its 44px top reservation.
4. Wordmark's child text span explicitly has tracking-tight; parent's zero
   tracking does not override it. Real text must have zero extra tracking.

The product specification now explicitly states these boundaries. This is a
repair within the existing design, not a new design direction.

## Ownership

- `packages/ui/src/desktop-design-system.css`.
- `packages/ui/src/project-sidebar/ProjectSidebarNavigation.tsx`.
- `packages/ui/src/NewTaskButtonGroup.tsx` only if the existing className
  surface cannot correctly express the scoped navigation geometry.
- Existing browser acceptance tests/fixtures:
  `packages/ui/test/browser/manual-review/pending/claude-desktop-design-system.{fixture.tsx,test.mjs}`
  and `sidebar-user-id.{fixture.tsx,test.mjs}` as needed.
- Report:
  `.superpowers/sdd/2026-11-14-claude-desktop-ui-reconstruction/task-3-4-review-fix-report.md`.

Do not edit global focus resets, hooks, runtime, model/source owners, pane
files, pending native CDR test, protocol, policy, package or lockfile.
You are not alone in the dirty codebase; preserve all other work.

## Workflow

1. Read spec, DESIGN, actual components and appropriate browser tests.
2. Maintain real-component regression assertions before source:
   actual focused menu/popover/dialog content root retains shadow; actual
   New Task group/children match desktop/narrow geometry and original
   action; remote no-device mobile inset; actual wordmark text zero tracking.
3. Run covering browser tests RED and verify expected style/geometry failures,
   not server startup errors. Fixtures use actual components; their local
   action handlers do not prove native app/runtime workflows.
4. Fix one finding at a time and rerun covering assertions. Prefer existing
   className/semantic-role surfaces. Do not widen global focus selectors,
   add state owners, style by test IDs, or introduce unnecessary new tokens.
5. Final covering browser tests GREEN; scoped lint/format/diff and architecture.

CSS numeric values remain owned by styles.css/existing shared tokens. No
viewport-based font sizing; no negative tracking; no global outline
important; preserve original overlay focus/escape/stacking, device navigation,
New Task existing create action/disabled guard, theme IDs, and font preference.

Root currently runs native diagnostics in an immutable staged build and owns
all root typecheck/build/WDIO/packaging. Your browser Vite cache must use the
existing fixture-specific isolated cache patterns. Do not overwrite Desktop
out or run shared full builds yourself.

Pinned Node bin:
`/Users/xiatian/Library/Caches/pnpm/dlx/977832edbd9a8914f7f21ebca269f54874e0d64a4b3a6089477f57b8e0f8c856/1a1da8902ce-c585/node_modules/node/bin`.

No installs, commits, pushes, resets or profile access. Manual apply_patch
only; Chinese bugfix comments where they explain the repaired cause.
Read applicable architecture/debugging/TDD/React skills yourself.

Write full RED/GREEN commands, output/exit evidence, changes and concerns to
your report. Return concise status/test summary/files/concerns. Independent
re-review follows.
