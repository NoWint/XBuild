# cli-dsh-controller

CLI-owned DSH management, native lifecycle and attachment admission. Packages own immutable revisions and trust; the native worker owns Cordis, Agent, Session, inbox and persistence.

- Downloaded, trusted, enabled and running are distinct states. Only a completed native start can publish running.
- Mutations serialize per domain; replacement waits for actual exit. Failed activation does not replace active revision and restores the retained old revision under a new generation when possible.
- Every attachment has an opaque token, scope, revision, generation and native Peer. Invoke/answer/cancel/detach only act on that lease.
- A receipt does not release a call. Original settlement, stream terminal or native exit releases admission.
- Transport replay is bounded and explicitly reports gaps; it does not own Session history.
- No OS confinement is implied by process isolation. Unsupported narrower grants fail closed.
- ZCode Session/V4 and plugin parsing are not changed.
