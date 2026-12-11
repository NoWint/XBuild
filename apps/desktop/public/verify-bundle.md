# UI 资产来源

- `public/assets/v1/**`、`public/assets/legacy-utilities.css`、`public/assets/current-chat/**` 逐字节取自 OpenClaudeDesktop v0.2.187（0.2 UI / 2.42304.0）官方 DMG 内 app.asar 的 `dist/assets/**`（pinned 快照 installed-2.42304.0-20261017 的 prepare:ui 产物）。
- `public/{images,third-party,style-compatibility.json}` 取自 OCD 源仓库 `app/public/`（构建期不变的源资产）。
- 这些文件是设计系统样式表、字体与图标映射；上游 `reference/` 不在任何仓库中，故直接 vendored，vite 构建不再依赖本机 Claude Desktop。
- 哈希抽查基线：`c3fde7009-BH42YUtA.css`、`c66fc489e-2VcCjn5t.woff2`（index.html preload 引用）。
- 许可背景与风险见 docs/superpowers/specs/2026-12-11-xbuild-tauri-restart-design.md §10。
