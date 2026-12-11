## Task 1 — Engineering visual comparison

**Consumes:** `docs/design/claude-desktop-reconstruction/visual-validation-spec.md`; current public `jimp` dependency resolved from CLI adapters `package.json`, not internal adapters code.

**Produces:** asynchronous `compareDesktopImages({referencePath,candidatePath,outputDirectory,threshold,maxDifferenceRatio,referenceMetadataPath,candidateMetadataPath,ignore})` and the specified CLI.

- [ ] Write `scripts/test/desktop-ui-visual-compare.test.mjs` first, constructing literal 2×2 PNGs with public Jimp. Test help, zero/one pixel, alpha visibility, masks, metadata mismatch, bad input/threshold, bounds and refusal to overwrite.
- [ ] Run `node --test scripts/test/desktop-ui-visual-compare.test.mjs`; record RED against missing implementation, not a malformed fixture.
- [ ] Implement the two scripts using async IO, deterministic outputs, HTML escaping and complete rollback/error reporting. Do not touch UI or unrelated package/lock files.
- [ ] Run the same tests GREEN. Independent reviewer refutes false-positive match/certification/overwrite/alpha claims.

