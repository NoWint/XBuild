# Task 5 Model Fixture Validation

Status: DONE_WITH_CONCERNS

Scope: browser fixture validation only. No production source, dependency, spec,
gate, Runtime, DSH, Markdown renderer or CDR files changed by this subtask. The existing
`model-submenu-width.fixture.tsx` contents were retained. The root explicitly
authorized only Vite cache/watch configuration changes in
`preview-card-actions.test.mjs`.

## Environment

- Workspace: `/Users/xiatian/Desktop/projects/Xbuild`
- Node: `v24.14.0`
- Node bin: `/Users/xiatian/Library/Caches/pnpm/dlx/977832edbd9a8914f7f21ebca269f54874e0d64a4b3a6089477f57b8e0f8c856/1a1da8902ce-c585/node_modules/node/bin`
- Chrome: `/Users/xiatian/.agent-browser/browsers/chrome-154.0.8037.92/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`
- Commands below ran with that Node bin prepended to `PATH` and Chrome path
  supplied as `CHROME_EXECUTABLE_PATH`.
- Freshness: branch `feat/dsh-domain-compatibility`, ahead 0 / behind 0 of
  `origin/main`; no upstream configured, so behind-upstream check skipped.

## Confirmed Findings

The reported missing model trigger was reproduced only when both browser
fixtures ran concurrently with the original default Vite cache. The actual
model page at failure had no rendered component tree:

```json
{
  "url": "http://127.0.0.1:5173/fixture?theme=light&name=short",
  "pageErrors": [],
  "body": "",
  "root": ""
}
```

This is not evidence of a missing React provider or a `ModelConfigSelect`
exception. No `pageerror` was captured. Both the standalone submenu and combined
model case passed in isolation before any fixture-context changes.

Current public props and dependencies were inspected:

- `showProviderLevel` defaults through `shouldShowModelProviderLevel`, which
  returns true when `modelGroups` is nonempty. The fixture does not need an
  additional `showProviderLevel` override.
- The fixture already mounts real `ZCodeIntlProvider` and `TooltipProvider`.
  `ModelConfigSelect`, its toolbar label, thought controls and vision badge did
  not demonstrate a missing service/platform/store host.
- The fixture continues to use real `ModelConfigSelect` and its menu components,
  with local `selected`/`effort` state owning synthetic browser inputs. It does
  not fake the model UI, accepted runtime configuration, or command admission.

The cache contention mechanism is supported by current installed Vite source,
`node_modules/vite/dist/node/chunks/node.js`:

- Line 34254 resolves both same-root fixtures' default cache to
  `node_modules/.vite`.
- Line 31644 resolves the optimizer output to the shared `cacheDir/deps`.
- Line 31332 re-optimizes when the stored `configHash` differs.
- Lines 31414-31429 rename/replace that common output directory on commit.

The two fixtures use different entries/plugin configuration while writing to
that common directory. This is an unsafe shared optimizer output owner.
Independent caches remove that shared write path. The earlier root run also
observed generated CLI/plugin HTML reloads; that prior run did not save page
diagnostics. This report does not invent an HTTP failure, rejected request,
optimizer exception or React stack trace that was not captured.

## Ownership And Event Order

```text
Before:
model Vite optimizer   -- different configHash --+
                                                +--> shared .vite/deps replacement
preview Vite optimizer -- different configHash --+--> model page remains unmounted
                                                     (observed empty DOM)

After:
model Vite optimizer   --> model fixture's private vite-cache/deps --> real model UI
preview Vite optimizer --> preview fixture's private vite-cache/deps --> real preview UI
generated out/dist     --> ignored by fixture watchers; HMR disabled

UI fixture:
keyboard/click --> real ModelConfigSelect --> existing onValueChange callback
                                         --> fixture-owned selected/effort outputs
```

## Changes

- `model-submenu-width.test.mjs`: private cache under the model screenshot
  artifacts directory; `hmr: false`; ignore generated `out`, `dist` and
  `.e2e-artifacts`.
- `preview-card-actions.test.mjs`: private cache under its existing artifacts
  directory; extend ignores to generated `out` and `dist`. Its existing
  `hmr: false` and behavior assertions were retained.
- All model failure paths now emit URL, page errors, body, root DOM and active
  element diagnostics.
- All 12 submenu variants retain existing geometry and selection assertions and
  now also validate ArrowDown focus, ArrowLeft return to provider without changing
  selection, and ArrowRight reopening before the original selection click.
- Radix roving-focus schedules focus transfer in its next task
  (`node_modules/@radix-ui/react-roving-focus/dist/index.mjs:180`). The new
  keyboard check therefore waits for the actual target focus before retaining
  the strict focus assertion. No timeout increase, fixed sleep, retried click or
  retried failed key operation was added.
- Disabled combined control now also asserts that no page errors occurred.
- No existing behavior assertion was removed or relaxed.

## RED Evidence

Isolated commands before cache isolation:

```sh
node --test --test-name-pattern='^model submenu 390/light/short$' packages/ui/test/browser/manual-review/pending/model-submenu-width.test.mjs
node --test --test-name-pattern='^combined model control 390/light' packages/ui/test/browser/manual-review/pending/model-submenu-width.test.mjs
```

Results: submenu 1/1 pass, 12216.802542 ms total; combined 1/1 pass,
7243.720125 ms total.

Concurrent reproduction with original shared cache:

```sh
node --test --test-name-pattern='^model submenu 390/light/short$|^PCA01' packages/ui/test/browser/manual-review/pending/model-submenu-width.test.mjs packages/ui/test/browser/manual-review/pending/preview-card-actions.test.mjs
```

Exact summary:

```text
model submenu 390/light/short: FAIL (33651.351458 ms)
locator.click: Timeout 30000ms exceeded.
waiting for getByRole('button', { name: 'Models', exact: true })
pageErrors: [], body: "", root: ""
PCA01 file card body click previews exactly once: PASS (12064.249666 ms)
Vite: Re-optimizing dependencies because vite config has changed
Vite: [optimizer] bundling dependencies...
tests 2, pass 1, fail 1, cancelled 0
duration_ms 34820.232125
exit 1
```

The first full isolated-cache run was 28/29, not reported as passing. Its only
failure was the newly added immediate ArrowDown focus check in
`1200/dark/long`, `false !== true` at test line 136. All original missing-trigger,
geometry, combined, disabled and preview cases completed. Source evidence above
identified the new check's incorrect synchronous focus assumption. The
condition-based focus wait fixed the test's ordering, not the component.

## GREEN Evidence

Final command:

```sh
node --test packages/ui/test/browser/manual-review/pending/model-submenu-width.test.mjs packages/ui/test/browser/manual-review/pending/preview-card-actions.test.mjs
```

Exact final summary:

```text
tests 29
suites 0
pass 29
fail 0
cancelled 0
skipped 0
todo 0
duration_ms 84297.575458
exit 0
```

Model coverage is all original 17 cases:

- 12 submenu cases: 390/1200 widths x light/dark themes x short/long/extreme names.
- 4 combined cases: model selection remains open, effort changes to high with
  ArrowRight, slider keeps focus, Escape closes, unsent draft stays intact,
  desktop draft focus returns, icons remain 16px and trigger stays contained.
- 1 disabled combined case: disabled, no menu, unchanged model/effort/draft,
  no page errors.

All 12 existing preview-card cases also passed in the same concurrent run.

## Menu Geometry

Final metrics are identical across light/dark themes:

| Viewport | Name    | Menu Width | Left |  Right | Label Clipped | Menu Overflow |
| -------- | ------- | ---------: | ---: | -----: | ------------- | ------------- |
| 390      | short   |        160 |  219 |    379 | false         | false         |
| 390      | long    |        160 |  219 |    379 | true          | false         |
| 390      | extreme |        160 |  219 |    379 | true          | false         |
| 1200     | short   |        192 |  219 |    411 | false         | false         |
| 1200     | long    |     229.25 |  219 | 448.25 | false         | false         |
| 1200     | extreme |        981 |  219 |   1200 | true          | false         |

Long desktop labels expand beyond 192px without clipping. Extreme names are
clipped only within the available width. All menu edges stay inside the
viewport. Narrow menus use the fixture's existing explicit 160px submenu
override. They do not establish the production shell's mobile width policy.

Screenshots:
`/var/folders/x7/ng4t7k3931nc7sqx2jy1j7l80000gn/T/zcode-model-submenu-width/`
(12 screenshots, width-theme-name filenames). Visual inspection of
`1200-light-long.png` and `390-dark-extreme.png` confirmed nonblank real menus,
visible vision badges and expected contained long-label rendering.
The fixture body is not a full themed application shell.

## Other Verification

- Scoped `pnpm exec oxlint` on model test, model fixture and preview test:
  0 warnings, 0 errors; 3 files; exit 0.
- Scoped `pnpm exec oxfmt --check` on those same 3 files:
  all matched files use the correct format; exit 0.
- `pnpm architecture:check --changed`, before and after edits:
  OK; violations 0, baseline 0, new 0; exit 0.
- Root typecheck/lint, CLI builds, WDIO, Runtime and E2E were not run by this
  subtask, as instructed. The root owns those validations.
- All browser/server/test sessions required by this subtask completed and
  fixture `after` hooks closed browser and Vite.

## Remaining Concerns

The real combined `ControlHintTooltip` still emits warnings about switching
from uncontrolled to controlled and back when the menu opens/closes. Each of
the 4 combined cases produced this warning pair. It was not hidden, turned into
a passing page-error assertion, or bypassed by changing production source.
The warnings did not stop the executed model/effort/Escape interactions and
were not present as `pageerror` events.

This report establishes browser fixture behavior and removes the demonstrated
cross-fixture optimizer collision. It is not runtime configuration persistence,
live Agent/provider behavior, desktop/mobile remote replay, full-shell focus,
Windows/Linux coverage, official visual parity or CDR completion evidence.
