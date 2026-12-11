## Task 5 — Live conversation, composer, settings and files

**Consumes:** actual V4 `ConversationProjectionStore`, current composer/config callbacks and existing file/platform interfaces.

**Produces:** polished real message/tool/artifact/settings components with no runtime change.

- [ ] Unify 768px reading/composer rails and responsive gutters through `conversationLayout`; preserve actual full-pane/split/resize preferences and virtual scroll anchors/live-tail behavior. Source audit confirmed there is no conversation wider/full setting; do not invent one.
- [ ] Restyle user bubble and assistant rows; Markdown/code/table/citations keep actual Streamdown/code/action components and configurable content sizes.
- [ ] Restyle Thinking/tool expanders and streaming/error/permission/background cards based solely on current projection. Do not fabricate elapsed time, CoT, results or execution states.
- [ ] Align Lexical editor/attachments/+ and model/effort toolbar shell. Preserve IME, Enter/Shift+Enter, mentions/slash, upload transaction/gates, model registry capabilities and busy admission.
- [ ] Recompose existing Settings navigation/content/sections without dropping any registered config page or remounting underlying chat. Keep plugin/MCP/DSH/native provider/remote/config entry paths.
- [ ] Align existing artifact/file/preview/terminal/browser/diff frames with same system; retain real open/download/permissions and mobile drawer behavior.

