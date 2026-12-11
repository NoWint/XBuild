# Task 6 Preload Closure Review

## Spec Compliance

- Spec compliant for the scoped preload closure correction and engineering regression.
- `packages/desktop/tsup.config.ts:313-316` explains the sandbox failure in Chinese and adds only `zod` to preload `noExternal`, alongside the existing shared package. No schemas, dependency versions, other entrypoints, window preferences, renderer fallbacks, ready hooks, minification or sourcemap settings are changed by the supplied diff.
- `packages/desktop/test/tsupChunkIsolation.test.ts:23-32` builds the actual configured preload in disposable output while suppressing the shared ready callback. `:144-175` exercises development and production, uses the Desktop cwd, checks bridge exposure and payload behavior, checks production sourcemap absence, and always removes temporary output.
- `docs/design/claude-desktop-reconstruction/build-validation.md:87-128` contains the requested cause, single owner, event sequence, preserved invariants and behavioral acceptance. This spec section was absent from the supplied review diff, so its current contents were checked separately.
- Cannot verify from the supplied diff: spec-before-implementation chronology and actual Electron window security preferences. The worker reports the former; the parent owns actual Electron evidence and full build validation. This review does not certify complete UI startup.

## Strengths

- `packages/desktop/test/tsupChunkIsolation.test.ts:55-60` rejects non-allowlisted dependencies during execution of the real generated index artifact, directly covering the externalized-Zod failure instead of asserting configuration text.
- `packages/desktop/test/tsupChunkIsolation.test.ts:84-93` uses real imported runtime validation to forward a valid original port and reject empty, numeric and unexpected-field payloads; `:160-171` verifies the observable outcomes.
- `packages/desktop/test/tsupChunkIsolation.test.ts:147-175` keeps bundler outputs isolated and cleans them up even when subprocess execution or assertions fail.
- `scripts/engineering-test-files.json:141` already registers this existing engineering test, and `package.json:80` provides the reported `test:engineering` entrypoint. No retired App business tests or new registration mechanism are introduced.

## Issues

- Critical: none.
- Important: none.
- Minor: none.

## Checks And Evidence

- Read the supplied task brief, implementer report and task diff; the diff was read once. No changed source file was separately read, and no source, index or HEAD edits were made.
- Focused outside-diff check, risk of missing behavior spec: inspected only the sandbox preload section of `docs/design/claude-desktop-reconstruction/build-validation.md:87-128`.
- Focused outside-diff check, risk of an unregistered regression: found the existing entry in `scripts/engineering-test-files.json:141` and the current script in `package.json:80`. The search also named a nonexistent `vitest.engineering.config.ts` and returned exit 2; the registry and script evidence were present, and no command was rerun.
- `node scripts/check-workspace-freshness.mjs`: passed; branch ahead 0 / behind 0 relative to origin/main, with no tracking branch.
- Worker-reported evidence in `task-6-preload-report.md`, RED / GREEN Evidence and Scoped Checks: both modes failed RED with `module not found: zod`; final GREEN passed 20/20; scoped lint had 0 warnings / 0 errors, formatting and architecture checks passed. These runs were not repeated.
- Parent-supplied fresh Electron evidence reports entry-module loading and no preload errors. It was not independently inspected in this review; pending initialization remains blocked by separate assumptions, so it is not full UI startup evidence.
- No tests, builds, root typecheck/lint or WDIO were run by this reviewer.

## Assessment

- Task quality: Approved.
- Reasoning: The production change is a minimal preload-only dependency-closure correction, and the behavioral regression exercises the real bundler, artifact and schemas under a restricted loader. No actionable defect was found within this task's scope; native initialization and visual acceptance remain separate gates.
