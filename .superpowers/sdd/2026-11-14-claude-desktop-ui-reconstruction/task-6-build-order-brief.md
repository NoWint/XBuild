# Task 6 Subtask: clean Agent build order

Read this first. These are the bounded requirements for this subtask.

## Objective

Make `scripts/build-desktop-agent-cli.mjs` self-sufficient for its current
workspace dependency graph. Bootstrap now publicly depends on
`@zcode/dsh-runtime`, but the explicit `cliWorkspaceBuilds` list omits it.
Prior successful validation needed a separately executed DSH prebuild.

## Ownership

- `scripts/build-desktop-agent-cli.mjs`.
- Its existing engineering regression file, or one narrowly scoped new file
  under `scripts/test/` if needed.
- The clean-build-order section of
  `docs/design/claude-desktop-reconstruction/build-validation.md`.
- Your report:
  `.superpowers/sdd/2026-11-14-claude-desktop-ui-reconstruction/task-6-build-order-report.md`.

You are not alone in the codebase. Preserve all unrelated DSH/source/package
and lockfile edits. Do not edit UI, Runtime, protocol, package manifests,
lockfile, or the root progress ledger.

## Workflow

1. Inspect actual package manifests and current engineering tests.
2. Update the build validation spec before changing behavior.
3. Add a behavioral engineering regression exercising the actual build
   script in a controlled workspace/process harness. It must catch
   bootstrap reaching an unavailable DSH type/runtime entry, rather than
   merely searching the source text for a package name.
4. Run the new regression RED and record the exact expected failure.
5. Add the dependency to the existing single ordered workspace list before
   its consumers. Preserve normal, bare-tsc bootstrap-with-remote, and turbo
   branch semantics, staging, Zod guard, and plugin runtime verification.
6. Run covering engineering tests GREEN and check the scoped diff.

Root owns root typecheck/lint, Desktop builds, Agent builds, WDIO, and
packaging. Do not execute any of those shared-output operations yourself.
Use Node 24.14.0 from:
`/Users/xiatian/Library/Caches/pnpm/dlx/977832edbd9a8914f7f21ebca269f54874e0d64a4b3a6089477f57b8e0f8c856/1a1da8902ce-c585/node_modules/node/bin`.

No commits, pushes, resets, profile/credential access, or dependency
installation. Use `apply_patch` for manual edits. Bugfix comments must explain
the cause and repair basis in Chinese.

## Report Contract

Write the complete cause, spec/test/code files, RED/GREEN commands and exit
codes, and any residual risks to your assigned report. Return only status,
one-line test summary, changed files, and concerns. Do not claim a clean
actual Agent build from a harness-only result.
