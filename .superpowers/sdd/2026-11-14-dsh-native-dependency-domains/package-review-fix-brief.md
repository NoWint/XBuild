# Package Review Fix Round 1

Read package-lifecycle-brief.md and package-lifecycle-report.md in this directory first. Existing implementation is present; do not recreate it.

Ownership: apps/zcode-cli/packages/adapters/src/dsh-plugins/**, its DSH tests, adapters/package.json ./dsh-plugins export. Root owns policy/shared/controller/lockfile. You are not alone; preserve unrelated local changes. No commits/worktrees. Node24.14.0 via /Users/xiatian/.npm/_npx/3e062c1ecdbab29f/node_modules/node/bin on PATH, pnpm10.33.2.

Fix all six confirmed review findings with failing regressions before changes:

1. catalog-store.ts pretty JSON can exceed files.ts 4MiB read bound after accepting 3.71MiB input; refresh then replaces a readable catalog with unreadable metadata. Validate final serialized bytes before atomic replacement or use consistent bounded storage/read limits. Preserve old catalog on rejected refresh.
2. store.ts publishes prepared metadata without schema validation. parseDshManifest allows multiline description while schemas.ts rejects it. Preserve legitimate freeform original metadata; validate complete revision/domain before publishing pointers.
3. materialize.ts flattens name/version globally for peer checks. Resolve peers from each installed package directory using actual Node resolution; explicit runtime fallback must represent a real available runtime dependency. Cover nested helper@2 vs root helper@1, missing peer falsely satisfied by an unrelated nested copy, and valid coexisting nested versions.
4. Local install ignores optionalDependencies while copy excludes node_modules. Preserve original optional declarations in the generated install input; pinned package manager retains normal optional/platform behavior.
5. schemas.ts spreads a huge JSON array before checking budget. Array(200000).fill(0) throws RangeError. Bound and enqueue iteratively so safeParse returns invalid and store reports DSH_INVALID_METADATA.
6. HTTPS public-source helper checks URL text only, allowing CGNAT/benchmark ranges and private DNS/rebinding. Reuse public @zcode/adapters/http createNodeHttpClientAdapter + egressPolicy:'public', redirect:'manual', timeout/maxResponseBytes. The previous worker found this real existing port; do not invent another text-only IP policy. Test real resolution boundary without actual private network requests.

Root will update cli-dsh-packages policy requirements when the public HTTP/contracts edge is introduced; send exact required modules/imports early. Do not edit policy yourself.

Append red/green commands/output and review fixes to package-lifecycle-report.md; refresh scoped review patch. Return concise status/tests/APIs/concerns. Do not rerun global root gates; root handles them after integration.
