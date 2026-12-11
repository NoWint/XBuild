# Task 1 Recovered Implementation Verification

2026-11-15 continuation. Implementation was already present as untracked files.
No commits created; no implementation or test provenance was invented.

## Scope

- scripts/desktop-ui-visual-compare.mjs: asynchronous local PNG comparison and transactional publication.
- scripts/compare-desktop-ui.mjs: structured CLI argument parsing and distinct match/difference/error exit codes.
- scripts/test/desktop-ui-visual-compare.test.mjs: literal PNG fixtures, alpha visibility, explicit masks, metadata, overwrite/rollback, escaping, JSDOM overlay slider DOM checks and CLI boundaries. The recovered 100-test run did not render in an actual browser.

## Fresh Tests

With Node 24.14.0 first in PATH:

`node --test scripts/test/desktop-ui-visual-compare.test.mjs`

Result: 100 tests, 100 passed, 0 failed, 0 cancelled, 0 skipped, 0 todo.
Duration: 2915.62925 ms. No warnings in this fixed-Node run.

The earlier default Node 26.7.0 run also passed 100/100.

## TDD Evidence Boundary

The implementation existed at continuation. Its historical RED run is unavailable.
This report records a fresh GREEN run only, not a claimed test-first origin.

## Independent Review

Read task-1-review.diff for the complete recovered new-file diff.
Judge mathematical and filesystem behavior, metadata truthfulness, CLI boundaries and test strength against the visual-validation specification.
Passing arithmetic fixtures are not a Claude-versus-XBuild comparison.

## Round 1 Fix: Premultiplied Interactive Overlay

2026-11-15. Independent P2 finding confirmed with a real Chromium screenshot before implementation.
This restores the specified 50/50 overlay semantics; no product/UI behavior or comparison thresholds were changed.

### Confirmed Cause And Mechanism

The original HTML placed the candidate over a full-opacity reference and changed only candidate opacity.
For reference `[0,0,0,255]` and candidate `[255,255,255,128]`, the existing generated PNG was correctly
`[85,85,85,192]`, but the original HTML rendered `[64,64,64,255]` at 50%.
At 100%, transparent candidate pixels could still reveal the reference.

The report script now owns one candidate weight `w` and writes complementary image weights `1-w` / `w`.
The two images compose with `plus-lighter` inside an isolated transparent group.
The checkerboard is outside that group, so it is not part of the weighted source sum.
Both default styles are 50%, and the existing hashed inline-script CSP is recomputed from the changed script.
CSS blending naturally applies the latest slider weights when local PNGs finish loading; no timer or canvas mock is used.

```text
slider input -> report script (single weight owner) -> reference 1-w / candidate w
             -> isolated premultiplied sum -> checkerboard display
```

### Scope And Evidence Files

- `scripts/desktop-ui-visual-compare.mjs`: complementary weights, isolated additive blending, and Chinese root-cause comment.
- `scripts/test/desktop-ui-visual-compare.test.mjs`: still 100 core tests; JSDOM test accurately named DOM-only, with reference weight and output-label checks.
- `scripts/test/desktop-ui-visual-compare.browser.test.mjs`: new Root-approved standalone real-browser regression with its own literal 2x2 PNG fixtures, not an import of core test registration.
- `scripts/compare-desktop-ui.mjs`: unchanged in this fix.

No CSS/UI/E2E/runtime/DSH/architecture/package/lock implementation edits, commits, pushes, or new dependencies.
Jimp and Playwright are resolved through existing package manifests' public npm dependencies.

The browser test waits for all local image decodes, renders the report using the actual hashed script,
and captures native-size screenshot pixels. It checks literal RGBA at 0/50/100, including fully transparent
candidate pixels, and compares the default 50% report display with the decoded overlay PNG over the report's
unchanged checkerboard. It also checks the CSP, absence of page errors, and absence of non-file requests.
Screenshots are decoded in memory; fixture directories and the isolated test browser are closed by awaited hooks.
No authenticated or private browser profile is used.

### Fixed Node Environment

All RED/GREEN commands in this section ran with:

```text
env PATH=/Users/xiatian/Library/Caches/pnpm/dlx/977832edbd9a8914f7f21ebca269f54874e0d64a4b3a6089477f57b8e0f8c856/1a1da8902ce-c585/node_modules/node/bin:/opt/homebrew/bin:/usr/bin:/bin
```

Fresh `node --version` output: `v24.14.0`.
The command lines below show their remaining arguments after that environment prefix.

### Actual RED

The new regression initially lived in the core file; it was subsequently moved only because the
repository's 800-effective-line lint gate required a separate engineering browser test.
This is the actual pre-fix command, not a claimed RED for the recovered implementation:

```text
DESKTOP_UI_VISUAL_BROWSER_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' node --test --test-name-pattern='real Chromium renders' scripts/test/desktop-ui-visual-compare.test.mjs
```

Exit 1. Actual assertion and summary:

```text
AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal
actual:   [64, 64, 64, 255]
expected: [85, 85, 85, 192]
tests 1
pass 0
fail 1
cancelled 0
skipped 0
todo 0
duration_ms 12875.039916
```

The system Chrome RED run closed cleanly. Initial post-fix cached-browser run also closed cleanly:
1 test, 1 pass, 0 fail, 0 skipped, duration 5406.281541 ms (session 71314).
The expanded checkerboard regression passed all 101 tests before the file split
(duration 5466.298084 ms), then again after formatting (7119.387333 ms).

### Final GREEN After Split

```text
node --test scripts/test/desktop-ui-visual-compare.test.mjs
```

Exit 0. Actual summary:

```text
tests 100
pass 100
fail 0
cancelled 0
skipped 0
todo 0
duration_ms 3785.422167
```

```text
DESKTOP_UI_VISUAL_BROWSER_PATH='/Users/xiatian/.agent-browser/browsers/chrome-154.0.8037.92/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing' node --test scripts/test/desktop-ui-visual-compare.browser.test.mjs
```

Exit 0. Actual summary:

```text
real Chromium renders premultiplied overlay alpha at 0/50/100 without leaking the reference
tests 1
pass 1
fail 0
cancelled 0
skipped 0
todo 0
duration_ms 2555.209625
```

The standalone browser command requires an explicit `DESKTOP_UI_VISUAL_BROWSER_PATH`.
Without it the browser case is reported skipped, not passed; the core 100 tests remain independently runnable.

### Gates And Remaining Boundaries

After the split, scoped commands covered all four script files:

```text
pnpm exec oxlint scripts/desktop-ui-visual-compare.mjs scripts/compare-desktop-ui.mjs scripts/test/desktop-ui-visual-compare.test.mjs scripts/test/desktop-ui-visual-compare.browser.test.mjs
Found 0 warnings and 0 errors.
Finished in 61ms on 4 files with 94 rules using 10 threads.

pnpm exec oxfmt --check scripts/desktop-ui-visual-compare.mjs scripts/compare-desktop-ui.mjs scripts/test/desktop-ui-visual-compare.test.mjs scripts/test/desktop-ui-visual-compare.browser.test.mjs
All matched files use the correct format.
Finished in 84ms on 4 files using 10 threads.
```

Both exit 0. The earlier combined test file's max-lines error was corrected by splitting, not disabled.
Freshness initially failed fetching `.git/FETCH_HEAD` with `No space left on device`; Root later reclaimed cache space.
The baseline architecture check had two unrelated violations; the later check had one unrelated
`dsh-plugins/catalog-contract.ts -> contract.ts -> catalog-contract.ts` cycle. Neither is attributed to this fix.
Root-wide `pnpm typecheck` and `pnpm lint` remain the parent task's verification responsibility per assigned scope.
No required execution session from this fix remains running.

These engineering fixtures do not certify Claude-versus-XBuild visual equivalence or real product captures.
