# Task 5 Follow-up: explicit pane presentation acceptance

Read this first. Root has updated the reconstruction spec and
workspace-independent-panels spec to explicitly require a 4px Side Pane
separator and shared pane motion, while preserving old evidence as historical.

## Ownership

- `packages/desktop/test/e2e/ui-shell/manual-review/pending/claude-desktop-reconstruction.test.ts`,
  only the CDR-02/08 pane test and its needed imports.
- After Root provides actual RED evidence and authorizes product editing:
  `packages/ui/src/app-shell/AnimatedSidePanePanel.tsx` and
  `packages/ui/src/app-shell/AnimatedTerminalPanel.tsx`, presentation class
  strings only.
- Report:
  `.superpowers/sdd/2026-11-14-claude-desktop-ui-reconstruction/task-5-pane-report.md`.

You are not alone in the dirty codebase. Preserve all other edits, including
Root's startup diagnostics in the same pending E2E file. Do not edit hooks,
state owners, Runtime, CSS values, providers, protocol, policy or package files.

## Stage 1: maintain assertions only

Read the current spec, DESIGN, current E2E workflow and the affected test.
Strengthen the pending pane case before source changes:

- Open the actual Side Pane through its existing header toggle.
- Assert 4px gap and its actual resize handle.
- Under actual reduced-motion media emulation, assert the actual Side Pane
  wrapper has the shared role and no meaningful transition duration.
- Explicitly open the actual terminal and independently assert its wrapper
  has the same motion contract. `paneCount > 0` cannot establish both.
- Preserve current draft, full view, panel keep-mounted behavior, focus and
  cleanup. Close surfaces through their original controls in finally.
- Use actual current test IDs/data contracts and no fabricated UI rows.

Root is repairing a confirmed preload bundling error. You must not run full
WDIO/build/typecheck yourself. Notify Root when assertions are ready, then
wait for its actual native RED run. No product edits before that evidence.

## Stage 2: after Root's explicit RED signal

Make only these presentational changes:

- Both Side Pane opacity wrappers: replace hardcoded duration-200/ease-out
  with `xb-animated-pane`, retaining transition-opacity and all other classes.
- Terminal opacity wrapper: same change.
- Remove only the explicit 3px width override from the Side Pane resize
  handle, reusing shared w-1; retain after:left-px and mobile hiding.
- Add concise Chinese cause comments where helpful.

Do not alter RAF constraints, saved sizes, collapsible/disabled conditions,
content-width lock, screenshot opacity exception, terminal lazy mount,
transitionend completion or existing fallback timing.

Root owns final native GREEN, shared-output builds and root gates. You may
run scoped lint/format checks and read the provided RED/GREEN artifacts.
Use Node 24.14.0; no commits, pushes, installs or profile access.

Write test maintenance, root-provided RED/GREEN artifact references, exact
source changes and concerns to your report. Return concise stage/status and
changed files.
