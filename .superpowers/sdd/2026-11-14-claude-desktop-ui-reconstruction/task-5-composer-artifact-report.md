# Task 5 Composer / Artifact Report

Status: IN_PROGRESS. Scope: existing composer/model/attachment/file presentation only.

## Baseline

- Working tree HEAD: `32b12fb237bdf28b6411b53f9347ab1388dd4110`; branch `feat/dsh-domain-compatibility`.
- `node scripts/check-workspace-freshness.mjs`: exit 0; baseline fresh, ahead 0 / behind 0 of origin/main; no tracking branch warning.
- `pnpm architecture:check --changed`: exit 0; architecture OK, violations/baseline/new all 0. Existing local changes, including DSH, retained.
- Read task-5 brief, 11/15 specification, DESIGN.md, architecture-governance, React best practices, TDD and verification skills, and existing composer-toolbar-layout contract.
- No state owner, contract, dependency, platform or runtime change. Spec already authorizes the relevant presentation behavior before the new acceptance assertions.

## Evidence

Exact RED command:

```sh
env PATH="/Users/xiatian/Library/Caches/pnpm/dlx/977832edbd9a8914f7f21ebca269f54874e0d64a4b3a6089477f57b8e0f8c856/1a1da8902ce-c585/node_modules/node/bin:$PATH" CHROME_EXECUTABLE_PATH="/Users/xiatian/.agent-browser/browsers/chrome-154.0.8037.92/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing" node --test --test-name-pattern='PCA07|PCA08|PCA09' packages/ui/test/browser/manual-review/pending/preview-card-actions.test.mjs
```

Exit 1; 0 passed / 6 failed / 0 cancelled. All four width/theme frame cases measured radius 12, headerHeight 40, splitHeight 28, chevronSize 14, with no overflow. They failed expected radius 8. Keyboard and touch removal cases observed opacity 0 rather than 1. These are product presentation failures, not fixture initialization errors.

The first combined-model attempt exposed a fixture omission (`Tooltip must be used within TooltipProvider`), was terminated explicitly, and does not count as RED evidence. The fixture now includes the existing TooltipProvider, and its HTML uses doctype.

Scoped lint before implementation:

```sh
env PATH="/Users/xiatian/Library/Caches/pnpm/dlx/977832edbd9a8914f7f21ebca269f54874e0d64a4b3a6089477f57b8e0f8c856/1a1da8902ce-c585/node_modules/node/bin:$PATH" pnpm exec oxlint packages/ui/test/browser/manual-review/pending/preview-card-actions.fixture.tsx packages/ui/test/browser/manual-review/pending/preview-card-actions.test.mjs packages/ui/test/browser/manual-review/pending/model-submenu-width.fixture.tsx packages/ui/test/browser/manual-review/pending/model-submenu-width.test.mjs packages/desktop/test/e2e/conversation-session/conversation-session-v4-attachment-layout.test.ts packages/desktop/test/e2e/conversation-session/conversation-session-attachment-upload-progress-gating.test.ts
```

Exit 0; 0 warnings / 0 errors on 6 files.

## Acceptance Boundaries

The browser tests render real AssistantPreviewCards, OpenSplitButton, ContextAttachmentPill, ModelConfigSelect/ComposerModelMenu and PreviewPane header. They isolate platform IO via the existing fixture providers; fixture values never become production data. PreviewPane uses its actual existing deferred-content mode solely to isolate header geometry. This does not verify file readers, Office/PDF rendering, remote routes or Runtime.

Desktop AP02 now asserts declared text-ui-xs computed typography and the 48px attachment while retaining real eager-upload/send gate observations. AL01 now covers context focus-within and hover:none discovery before sending, retaining all existing send/edit/context/serialization assertions.

## Retained Owners

```text
local editor/draft + attachments owner -> existing selection/upload callbacks
  -> existing ready gate + prepare/adopt transaction -> Host owner/lease -> CommandInbox
Runtime -> desktop-continuous / web-remote-replayable -> existing V4 projection -> presentation
file target -> existing stat/reader/platform hook -> native or remote route -> same preview/menu
```

No second queue/model owner or file-writing path; no changes to IME/Lexical, registry/capabilities, config picker mutual exclusion, disabled/focus logic, upload transaction, identity, stat validation, reader, native/remote dispatch, guest lifecycle or actual commands.

## Pending

Production files are frozen at the parent agent's request until the initial E2E build is staged. Source implementation, GREEN evidence, fresh scoped lint/format/architecture and screenshot review will be appended after thaw.

Root typecheck/lint/build/WDIO are serialized by the parent, not executed by this worker. AP02/AL01 execution is likewise pending parent-owned WDIO; browser passes must not be reported as runtime validation. No commit or push.
