# XBuild

极简的 Tauri 桌面 Agent 应用。前端复用 [OpenClaudeDesktop](https://github.com/oleyyu/OpenClaudeDesktop) 的 Claude Desktop 风格界面（作为纯原生前端），后端由 [Pi](https://github.com/earendil-works/pi)（`@earendil-works/pi-coding-agent` SDK）驱动。

旧版 Electron 单体仓库已归档在 `archive/legacy-v3` 分支；本仓库自孤儿起点重新开始。

## 架构

```
Renderer (OCD UI，原样复用)
   │  window.desktop.call / onEvent / terminal（Tauri IPC，字节转发）
Tauri 壳 (Rust)：窗口、sidecar 监管、对话框、协议头。零业务逻辑。
   │  stdio
xbuild-host (Node)：桌面服务唯一所有者（files/git/terminal/history/settings），
   core-manager 负责 pi-core 的拉起与重启。
   │  Codex v2 JSON-RPC（stdio，换行分帧）
xbuild-pi-core (Node)：对外说 Codex app-server 协议子集，对内 Pi SDK。
```

依赖方向单向：Renderer → host → pi-core → Pi SDK。Rust 不持有业务状态。

## 环境要求

- macOS（Apple Silicon）
- Node ≥ 22.19（`nvm` 安装 24.x）
- Rust stable（`rustup`）
- Xcode Command Line Tools

## 文档

- [设计规格](docs/superpowers/specs/2026-12-11-xbuild-tauri-restart-design.md)
- `docs/ARCHITECTURE.md` — 架构与模块边界（随代码演进）
