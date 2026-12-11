## Task 6 — Verification, review and build

- [ ] Run locked-Node `pnpm typecheck`, `pnpm lint`, `pnpm architecture:check --changed`, changed-file formatting and visual engineering tests. Record real warning/error counts; no baseline masking.
- [ ] After typecheck is finished, build actual desktop and Web. Use isolated HOME/data and existing production runtime-asset flow; do not test against personal profile.
- [ ] Execute pending CDR acceptance and targeted existing sidebar/project/composer/Thinking/tool/search/pane tests through verified package entry points. Use replay fixtures only for test upstream; production data providers remain native.
- [ ] Inspect real screenshots and computed styles in light/dark and 390/768/1200/1440 widths; fix clipping/misalignment and re-run affected assertions.
- [ ] Independently review UI feature preservation, identity/ownership, accessibility, reduced-motion, shared token layering and test truthfulness; verify findings and fix confirmed issues only.
- [ ] Produce coverage/visual report with actual artifact paths. If legal same-state Claude screenshots remain unavailable, deliver comparator and XBuild evidence but keep reference-capture and 1:1 certification explicitly blocked.
- [ ] Produce a local runnable XBuild build and run/open its real window. Deliver complete documentation and build artifact, with no unauthorized commit, push, PR or distribution.

## Self-review

All five user phases map to the tasks above: research evidence → shared design → real full UI → native mapping → acceptance/diff/build. The only externally blocked evidence is authenticated/screen-capture reference observation; it is not replaced by a mock or an OSS claim. Parallel workers touch disjoint presentation/tooling files and no runtime/provider/DSH files; final typecheck/build/E2E run serially where outputs share directories.
