### Task 3: Shared protocol and services

**Files:** `packages/shared/src/dsh-compat/`, `packages/shared/src/zcode-protocol/index.ts`, bootstrap plugin protocol dispatcher, service contracts and thin plugin management implementation.

**Consumes:** lifecycle and domain records from Tasks 1–2.

**Produces:** schema-validated `plugins/dsh/*` management and domain attachment routes, notifications with original payload and generation, bounded stream/asset transfer, existing service DI.

- [ ] CLI protocol tests reject stale generation, foreign workspace identity, malformed payload and unauthorized lifecycle writes.
- [ ] Route only through the existing Host and Agent process; no new mobile Host. Establish attachment before streaming and preserve cancellation.
- [ ] Keep native Session log as owner; recovery requests native baseline/cursors, not guessed text reconstruction.

