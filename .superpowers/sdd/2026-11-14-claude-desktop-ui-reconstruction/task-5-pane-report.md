# Task 5 Pane Follow-up

## Stage 1: Assertions Maintained

- Updated only the CDR-02/08 pane case and its terminal-toggle import in
  `packages/desktop/test/e2e/ui-shell/manual-review/pending/claude-desktop-reconstruction.test.ts`.
- Actual Side Pane opens through the header toggle. The case measures its frame
  gap and real resize handle, then emulates reduced motion and explicitly opens
  the actual xterm terminal through the original header control.
- Measures Side Pane and terminal panel wrappers independently: real IDs,
  dimensions, opacity, shared motion role and computed transition duration.
  The upper duration limit is 0.01ms, matching the shared reduced-motion rule.
- Writes `desktop-pane-motion-facts.json` before contract assertions so a native
  RED run can preserve all measured gaps instead of losing terminal evidence
  at the first geometry assertion.
- Cleanup resets media, closes terminal and Side Pane through original controls
  in nested finally blocks, and waits for actual close transitions to settle.
  The unsent draft is checked across opening and closing; no prompt is submitted.
- Existing Root startup-failure diagnostics remain intact. Formatting changes
  are mechanical and do not alter their behavior.

## Verification

- Pinned Node 24.14.0 architecture baseline: passed, zero violations.
- Pinned scoped `oxlint`: passed, zero warnings and errors.
- Format check initially flagged the shared pending test; repository formatter
  applied as a mechanical follow-up, final test/report format check passed.
- An initial ESLint invocation was inapplicable because this repository uses
  Oxlint and has no ESLint flat config; it exited before checking code.
- No WDIO, builds or typechecks run by this worker. Root owns native RED/GREEN
  and shared gates.

## Stage 2: Waiting For Native RED

No product source changes yet. Root must supply actual native RED artifacts and
explicitly authorize Stage 2 before the bounded class-string changes.

## Concerns

- Historical Side Pane coverage-matrix prose still calls the October 29 3px
  expectation current. Root was notified; it is outside this worker's ownership.
- Official screenshots and other desktop/mobile platforms are not covered by
  this pending isolated Electron case.
