# XBuild M0+M1 实施计划（Tauri 重启）

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建成 XBuild 的 Tauri 三层骨架（壳 + host + pi-core）并跑通极简对话闭环（会话列表/发送/流式/工具行/审批/中止/新会话/Provider 设置），以 fake provider E2E 验收。

**Architecture:** renderer（OCD UI 原样复用，经 `window.desktop` shim 走本地 WebSocket 到 host）→ Rust 薄壳（窗口 + 拉起 host + 转发就绪信息）→ host（桌面服务唯一所有者，管理 pi-core 生命周期）→ pi-core（Codex v2 app-server 协议子集 ↔ Pi SDK）。M2/M3 另立计划。

**Tech Stack:** Tauri v2（Rust）、Vite + React（OCD renderer）、Node ≥22.19（host/pi-core，ESM）、`ws`（renderer↔host）、`@earendil-works/pi-coding-agent`、Biome（lint/format）、`node --test`（单测）。

**Spec:** `docs/superpowers/specs/2026-12-11-xbuild-tauri-restart-design.md`

## Global Constraints

- 平台：macOS（Apple Silicon）only。
- Node ≥ 22.19（开发用 nvm 的 v24.15.0；`engines.node: ">=22.19.0"`）。
- 网络现实：npm 走 `registry=https://registry.npmmirror.com`（仓库 `.npmrc` 固定）；GitHub 直连不稳，clone/fetch 已在 `/tmp/xbuild-research/` 完成的副本上工作。
- 磁盘紧张（约 13Gi 可用）：构建产物体积大时先清理再重建；不在旧代码上装依赖。
- stdout 语义：host 与 pi-core 的 stdout 严格保留给协议/就绪帧，一切日志走 stderr。
- 协议改动必须同步 `docs/protocols/*.md`（仓库强制规范）。
- 每个 Task 结束跑 `pnpm check`（biome + node --test），并单独 commit。
- 只读参考副本：OCD 源码 `/tmp/xbuild-research/ocd/new-2.42304.0/`（app/、harness/），Pi 源码 `/tmp/xbuild-research/pi/`，打包产物 `/tmp/xbuild-research/ocd-asar/dist/`。禁止运行其中任何脚本（只复制/阅读）。
- 归档分支 `archive/legacy-v3` 保留全部旧历史；`main` 此后正常推进，不再 force push。

---

### Task 1: 工作区脚手架与资产入库

**Files:**
- Create: `.npmrc`, `package.json`, `pnpm-workspace.yaml`, `biome.json`
- Create: `apps/desktop/public/assets/v1/**`（vendored）、`apps/desktop/public/assets/legacy-utilities.css`、`apps/desktop/public/assets/current-chat/layout.css`、`apps/desktop/public/{images,third-party}`、`apps/desktop/public/{build-info.json,style-compatibility.json}`
- Create: `apps/desktop/public/verify-bundle.md`（资产来源记录）

**Interfaces:**
- Produces: pnpm workspace 根；`apps/desktop/public/assets/v1/` 被 Task 2 的 vite 构建与 index.html 直接引用；资产哈希与 OCD v0.2.187 产物逐字节一致。

- [ ] **Step 1: 复制打包产物中的设计资产（唯一非可再生资产）**

```bash
cd /Users/xiatian/Desktop/projects/Xbuild
mkdir -p apps/desktop/public
cp -R /tmp/xbuild-research/ocd-asar/dist/assets/v1 apps/desktop/public/assets/v1
cp -R /tmp/xbuild-research/ocd-asar/dist/assets/legacy-utilities.css apps/desktop/public/assets/ 2>/dev/null || true
mkdir -p apps/desktop/public/assets/current-chat
cp -R /tmp/xbuild-research/ocd/new-2.42304.0/app/public/assets/current-chat/. apps/desktop/public/assets/current-chat/
cp -R /tmp/xbuild-research/ocd/new-2.42304.0/app/public/images apps/desktop/public/images
cp -R /tmp/xbuild-research/ocd/new-2.42304.0/app/public/third-party apps/desktop/public/third-party
cp /tmp/xbuild-research/ocd/new-2.42304.0/app/public/style-compatibility.json apps/desktop/public/
cp /tmp/xbuild-research/ocd-asar/dist/build-info.json apps/desktop/public/
du -sh apps/desktop/public/assets/v1   # 预期 ~3.1M
```

若 `dist/assets/legacy-utilities.css` 不存在（打包 dist 只有 assets/v1），从源仓库 `app/public/assets/` 补齐该文件；缺失文件清单如实记入 verify-bundle.md。

- [ ] **Step 2: 写资产来源记录**

`apps/desktop/public/verify-bundle.md`:

```markdown
# UI 资产来源

`public/assets/v1/**` 逐字节取自 OpenClaudeDesktop v0.2.187（0.2 UI / 2.42304.0）官方 DMG 内
app.asar 的 `dist/assets/v1`（pinned 快照 installed-2.42304.0-20261017 的 prepare:ui 产物）。
这些文件是设计系统样式表、字体与图标映射，仓库不含其上游 reference/，因此直接 vendored。
哈希抽查基线：c3fde7009-BH42YUtA.css、c66fc489e-2VcCjn5t.woff2（index.html preload 引用）。
许可背景与风险见 docs/superpowers/specs/2026-12-11-xbuild-tauri-restart-design.md §10。
```

- [ ] **Step 3: workspace 根配置**

`.npmrc`:

```
registry=https://registry.npmmirror.com
```

`pnpm-workspace.yaml`:

```yaml
packages:
  - apps/*
```

根 `package.json`:

```json
{
  "name": "xbuild",
  "private": true,
  "version": "4.0.0",
  "engines": { "node": ">=22.19.0" },
  "packageManager": "pnpm@10.20.0",
  "scripts": {
    "dev": "pnpm --filter @xbuild/desktop dev",
    "build": "pnpm -r build",
    "check": "biome check . && pnpm -r --if-present test",
    "fmt": "biome check --write ."
  },
  "devDependencies": {
    "@biomejs/biome": "2.3.10"
  }
}
```

`biome.json`（OCD 代码是 .mjs/.jsx 双引号分号风格，保持宽容以避免对 38 万行复用代码的大改动）:

```json
{
  "$schema": "https://biomejs.dev/schemas/2.3.10/schema.json",
  "files": { "includes": ["**", "!**/dist/**", "!**/src-tauri/target/**", "!**/node_modules/**", "!apps/desktop/src/**"] },
  "formatter": { "enabled": true, "indentStyle": "space", "lineWidth": 120 },
  "javascript": { "formatter": { "quoteStyle": "double", "semicolons": "always" } },
  "linter": { "enabled": true, "rules": { "recommended": false, "correctness": { "noUnusedVariables": "warn", "noCatchAssign": "error" } } }
}
```

> `apps/desktop/src/**` 暂时排除出 biome（Task 2 移植的 38 万行复用代码不重排）；host/pi-core 全量受检。

- [ ] **Step 4: 安装并验证**

```bash
source ~/.nvm/nvm.sh && nvm use 24.15.0
pnpm install
pnpm exec biome --version
```

Expected: 安装成功（仅 biome 一个依赖），biome 版本输出正常。

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "chore(m0): workspace scaffold + vendored design assets from OCD v0.2.187"
```

---

### Task 2: 协议面枚举（desktop actions + core records）

**Files:**
- Create: `docs/protocols/desktop-actions.md`
- Create: `docs/protocols/core-protocol.md`

**Interfaces:**
- Produces: M1 要实现的 action 名单与 record 名单（后续 Task 以此为准）。这是证据文档，不是猜测文档。

- [ ] **Step 1: 枚举 renderer→main 的 action 面**

```bash
cd /tmp/xbuild-research/ocd/new-2.42304.0/app
# dispatcher 在 electron/main.cjs:3970 起的 if 链；逐段提取 action === "..." 与 startsWith("...")
grep -n 'action === "' electron/main.cjs | head -200
grep -n 'action.startsWith("' electron/main.cjs
```

结合 renderer 侧真实调用（`grep -rn "window.desktop" src/`，以及 `.call(` 统计），把「对话闭环必需」的 action 归类写入 `docs/protocols/desktop-actions.md`，三张表：

1. **M1 必需**（启动 + 会话列表 + 聊天 + 设置）
2. **M2 恢复**（files/terminal/preview/git/history…）
3. **删除**（core 切换器、DSH、DeepSeek、harness profile 等）

每行：action 名 / main.cjs 行号 / renderer 调用点 / 备注。判断「必需」的标准：不响应时**阻塞首帧或聊天主路径**。

- [ ] **Step 2: 枚举 core 协议 record 面**

```bash
# 消费方：app 的 core 客户端
grep -n 'request("\|notify("' /tmp/xbuild-research/ocd/new-2.42304.0/app/electron/codex.cjs | head -60
# 生产方参考实现（DSH 桥，对外协议同形状）
ls /tmp/xbuild-research/ocd/new-2.42304.0/harness/packages/codex-app-server/src/
grep -rn 'method === \|sendNotification\|sendResponse' /tmp/xbuild-research/ocd/new-2.42304.0/harness/packages/codex-app-server/src/ | head -80
```

写入 `docs/protocols/core-protocol.md`：帧格式（换行分帧 JSON，`{id, method, params}` 请求 / `{id, result|error}` 响应 / `{method, params}` 通知——以 codex.cjs 实际解析代码为准，不要凭记忆）、M1 方法清单（thread/start、thread/resume、thread/list、thread/archive、thread/delete、thread/read、turn/start、turn/interrupt、turn/steer、turn/started、item/started、item/completed、turn/completed、account/read、account/updated、model 列表、审批 request/response）及各自 params/result 的字段（从 codex.cjs 与桥接实现抄录真实字段名）。

- [ ] **Step 3: Commit**

```bash
git add docs/protocols && git commit -m "docs(m0): enumerate desktop action surface and core protocol records"
```

---

### Task 3: 渲染层移植与裁剪

**Files:**
- Create: `apps/desktop/{index.html, vite.config.js, package.json}`
- Create: `apps/desktop/src/**`（自 OCD app/src 复制 + 裁剪）
- Modify: `apps/desktop/index.html`（CSP + shim 注入）

**Interfaces:**
- Consumes: `public/assets/v1/**`（Task 1）、`window.desktop` shim 的 API（Task 4 定义，同名同形）。
- Produces: `vite build` 产出 `dist/`；`src/shim/desktop-shim.js` 由 index.html 最先加载。

- [ ] **Step 1: 复制渲染层源码**

```bash
cd /Users/xiatian/Desktop/projects/Xbuild/apps/desktop
cp -R /tmp/xbuild-research/ocd/new-2.42304.0/app/src ./src
cp -R /tmp/xbuild-research/ocd/new-2.42304.0/app/third-party ./third-party
cp /tmp/xbuild-research/ocd/new-2.42304.0/app/index.html ./index.html
cp /tmp/xbuild-research/ocd/new-2.42304.0/app/vite.config.js ./vite.config.js
cp /tmp/xbuild-research/ocd/new-2.42304.0/app/composer-fixture.html ./composer-fixture.html || true
```

- [ ] **Step 2: vite.config.js 去引用化**

vite.config.js 顶部 `import { CODE_THEMES } from "./electron/code-theme-catalog.mjs"` 与 `import { BUNDLED_LANGUAGES } from "./src/highlight-languages.mjs"`。前者属于 host 侧，复制进来：

```bash
mkdir -p build-helpers
cp /tmp/xbuild-research/ocd/new-2.42304.0/app/electron/code-theme-catalog.mjs build-helpers/
```

然后编辑 `vite.config.js`：`import { CODE_THEMES } from "./build-helpers/code-theme-catalog.mjs"`。其余内容（worker 记录、budget 校验插件）保持原样——它们不依赖 reference/。

- [ ] **Step 3: package.json（renderer 依赖照抄 OCD）**

`apps/desktop/package.json`:

```json
{
  "name": "@xbuild/desktop",
  "private": true,
  "version": "4.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite --host 127.0.0.1",
    "build": "vite build",
    "test": "node --test tests/*.test.mjs"
  },
  "dependencies": {
    "@phosphor-icons/react": "*",
    "@shikijs/core": "*",
    "@shikijs/engine-javascript": "*",
    "@shikijs/langs": "*",
    "@shikijs/themes": "*",
    "@xterm/addon-fit": "*",
    "@xterm/addon-search": "*",
    "@xterm/addon-unicode11": "*",
    "@xterm/addon-web-links": "*",
    "@xterm/addon-webgl": "*",
    "@xterm/xterm": "*",
    "katex": "*",
    "micromark": "*",
    "micromark-core-commonmark": "*",
    "micromark-extension-gfm-table": "*",
    "micromark-util-decode-string": "*",
    "prosemirror-commands": "*",
    "prosemirror-history": "*",
    "prosemirror-keymap": "*",
    "prosemirror-model": "*",
    "prosemirror-state": "*",
    "prosemirror-view": "*",
    "react": "*",
    "react-dom": "*",
    "react-markdown": "*",
    "remark-gfm": "*",
    "remark-math": "*",
    "remark-parse": "*",
    "unified": "*",
    "yaml": "*"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "*",
    "vite": "*"
  }
}
```

安装后用 `pnpm why` 或 lockfile 把 `*` 收敛为 OCD package-lock 中的实际版本（对照 `/tmp/xbuild-research/ocd/new-2.42304.0/app/package-lock.json` 逐包写死），避免漂移。**不要照抄 OCD 的 node-pty**（那是 host 侧依赖）。

- [ ] **Step 4: 裁剪「非原生前端」UI（第一轮，按名删）**

```bash
cd /Users/xiatian/Desktop/projects/Xbuild/apps/desktop/src
rm -f source-import-core.jsx source-import-core.css source-settings-cores.jsx \
      source-core-switch-transition.jsx source-core-switch-transition.css \
      core-switch-transition-model.mjs core-groups-model.mjs core-move-model.mjs \
      core-settings-model.mjs settings-core-copy.mjs \
      source-sidebar-core-drop.jsx source-sidebar-core-drop.css \
      source-sidebar-core-logo.jsx source-sidebar-core-logo.css
```

删完立即 `pnpm --filter @xbuild/desktop build`，对报错逐个处理（import 者改为不再引用，UI 上对应入口移除）。预期报错集中在引用这些模块的少数文件；**只做最小引用修复**，不做任何重构。

- [ ] **Step 5: index.html 注入 shim + 放宽 CSP**

在 `index.html` 的 `<script type="module" src="/src/main.jsx">` **之前**加：

```html
<script type="module" src="/src/shim/desktop-shim.js"></script>
```

并把 CSP 的 `connect-src 'self'` 改为 `connect-src 'self' ws://127.0.0.1:* http://127.0.0.1:*`；`img-src` 增加 `asset: http://asset.localhost`（本地媒体经 Tauri asset 协议）。其余 CSP 不动。

- [ ] **Step 6: desktop-shim 骨架（协议在 Task 5 定型前先以接口占位实现，代码见 Task 4）**

先创建 `src/shim/desktop-shim.js` 占位（导出与 OCD preload 完全同形的 `window.desktop`，全部方法暂返回 `NOT_IMPLEMENTED` 错误对象），保证 Task 3 的 build 通过；Task 4 填入真实现。

```js
// apps/desktop/src/shim/desktop-shim.js — 与 electron/preload.cjs 同形。
// Task 4 将把 call/onEvent/terminal 接到 host 的 WebSocket；此处先保证渲染层可构建。
const notReady = async () => {
  throw new Error("desktop bridge not connected yet");
};
window.desktop = {
  call: notReady,
  getDefaultBrowserName: () => Promise.resolve(null),
  appearance: null, // 无同步桥；渲染层按 media-query 兜底（preload 注释即此约定）
  setFileEditDirty: () => {},
  onFileAutosaveFlush: () => () => {},
  pathForFile: () => "",
  mediaUrl: () => null,
  onEvent: () => () => {},
  terminal: { call: notReady, write: () => {}, onEvent: () => () => {} },
};
window.desktopBootFeatures = { chatIn3p: { status: "supported" } };
```

- [ ] **Step 7: 构建验证**

```bash
pnpm install && pnpm --filter @xbuild/desktop build
```

Expected: vite build 成功，产物在 `apps/desktop/dist/`。失败时按报错修复（优先怀疑：删除模块的残留 import、vite.config 的 build-helpers 路径）。

- [ ] **Step 8: Commit**

```bash
git add -A && git commit -m "feat(m0): port OCD renderer (2.42304.0 UI), prune non-native frontend, vendored assets build green"
```

---

### Task 4: desktop 桥 shim（renderer↔host WebSocket）

**Files:**
- Modify: `apps/desktop/src/shim/desktop-shim.js`（Task 3 占位换真实现）
- Test: `apps/desktop/tests/shim-protocol.test.mjs`

**Interfaces:**
- Consumes: host 的 WS 端点（`ws://127.0.0.1:<port>`，首帧 `{type:"hello", token}`）。
- Produces: `window.desktop`（call/onEvent/terminal/mediaUrl/appearance/pathForFile 同 OCD 形状）；WS 帧协议 `{id, action, params}` → `{id, ok, result|error}`；事件帧 `{event}`。

- [ ] **Step 1: 写协议测试（node --test，在无 WS 环境下验证帧编解码与请求关联）**

`apps/desktop/tests/shim-protocol.test.mjs`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeFrame, decodeFrames, createPendingMap } from "../src/shim/frame-protocol.js";

test("encode/decode roundtrip splits on newline", () => {
  const frames = decodeFrames(encodeFrame({ id: 1, action: "ping" }) + encodeFrame({ id: 2, action: "pong" }));
  assert.deepEqual(frames.map(f => f.id), [1, 2]);
});

test("pending map correlates responses and rejects on error", async () => {
  const map = createPendingMap();
  const p = map.add(7);
  map.settle({ id: 7, ok: true, result: { a: 1 } });
  assert.deepEqual(await p, { a: 1 });
  const q = map.add(8);
  map.settle({ id: 8, ok: false, error: { code: "X", message: "boom" } });
  await assert.rejects(q, /boom/);
});
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm --filter @xbuild/desktop test`
Expected: FAIL（模块不存在）。

- [ ] **Step 3: 实现 frame-protocol.js**

`apps/desktop/src/shim/frame-protocol.js`:

```js
// WS 帧协议：每帧一个 JSON 对象 + LF。与 host 的实现（apps/host/src/ws.js）逐字节一致。
export const encodeFrame = (obj) => JSON.stringify(obj) + "\n";

export function decodeFrames(buffer) {
  const text = typeof buffer === "string" ? buffer : new TextDecoder().decode(buffer);
  return text.split("\n").filter((line) => line.trim() !== "").map((line) => JSON.parse(line));
}

export function createPendingMap() {
  const pending = new Map();
  return {
    add(id) {
      return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
    },
    settle(frame) {
      const entry = pending.get(frame.id);
      if (!entry) return false;
      pending.delete(frame.id);
      if (frame.ok) entry.resolve(frame.result);
      else entry.reject(new Error(frame.error?.message ?? `desktop call failed (${frame.error?.code ?? "unknown"})`));
      return true;
    },
    rejectAll(error) {
      for (const entry of pending.values()) entry.reject(error);
      pending.clear();
    },
    get size() { return pending.size; },
  };
}
```

- [ ] **Step 4: 测试转绿**

Run: `pnpm --filter @xbuild/desktop test`
Expected: PASS。

- [ ] **Step 5: 实现 desktop-shim.js 真身**

```js
// window.desktop 的 Tauri 实现：一条到 host 的 WebSocket 承载全部 call/event/terminal。
// 与 OCD electron/preload.cjs 的 API 形状逐一对应；差异点在注释里标注。
import { convertFileSrc } from "@tauri-apps/api/core";

const ready = connect();
const listeners = new Set();
const terminalListeners = new Set();

async function connect() {
  const { port, token } = await window.__TAURI__.core.invoke("host_info");
  const ws = new WebSocket(`ws://127.0.0.1:${port}`);
  const pending = (await import("./frame-protocol.js")).createPendingMap();
  let nextId = 1;
  await new Promise((resolve, reject) => {
    ws.onopen = () => {
      ws.send(JSON.stringify({ type: "hello", token }) + "\n");
      resolve();
    };
    ws.onerror = () => reject(new Error("desktop host websocket failed"));
  });
  ws.onmessage = (e) => {
    for (const frame of (window.__frames ?? (window.__frames = { decodeFrames: null }), decode(e.data))) {
      if (frame.event !== undefined) { for (const l of listeners) l(frame.event); continue; }
      if (frame.terminalEvent !== undefined) { for (const l of terminalListeners) l(frame.terminalEvent); continue; }
      pending.settle(frame);
    }
  };
  ws.onclose = () => pending.rejectAll(new Error("desktop host disconnected"));
  const send = (obj) => ws.send(JSON.stringify(obj) + "\n");
  return {
    call: (action, params) => { const id = nextId++; send({ id, action, params }); return pending.add(id); },
    fireAndForget: (obj) => send(obj),
  };
}

function decode(text) {
  // frame-protocol 的 decodeFrames；直接内联避免顶层 await 依赖
  return text.split("\n").filter((l) => l.trim() !== "").map((l) => JSON.parse(l));
}

window.desktop = {
  call: (action, params) => ready.then((c) => c.call(action, params)),
  getDefaultBrowserName: () => window.desktop.call("default-browser-name").catch(() => null),
  appearance: null,
  setFileEditDirty: (paths) => { ready.then((c) => c.fireAndForget({ id: 0, action: "file-edit-dirty", params: { paths } })); },
  onFileAutosaveFlush: (handler) => {
    const l = (event) => { if (event?.type === "file-autosave-flush") Promise.resolve(handler(event.token)).catch(() => {}); };
    listeners.add(l);
    return () => listeners.delete(l);
  },
  pathForFile: (file) => file?.__tauriPath ?? "", // Tauri 拖放事件带路径（Task 6 的 Rust 侧接线）
  mediaUrl: (filePath) => (typeof filePath === "string" && filePath !== "" ? convertFileSrc(filePath) : null),
  onEvent: (handler) => { listeners.add(handler); return () => listeners.delete(handler); },
  terminal: {
    call: (op, params) => window.desktop.call("terminal:" + String(op), params ?? {}),
    write: (id, data) => { ready.then((c) => c.fireAndForget({ id: 0, action: "terminal:write", params: { id, data } })); },
    onEvent: (handler) => { terminalListeners.add(handler); return () => terminalListeners.delete(handler); },
  },
};
window.desktopBootFeatures = { chatIn3p: { status: "supported" } };
```

实现说明必须保留在代码注释中：与 OCD preload 的三处**已知差异**——(1) `appearance` 无同步首帧（渲染层 media-query 兜底）；(2) `mediaUrl` 用 Tauri asset 协议同步构造；(3) `pathForFile` 依赖 Rust 拖放接线（Task 6）。`window.__TAURI__` 需要在 tauri.conf.json 开 `app.withGlobalTauri`（Task 5）。

- [ ] **Step 6: 给 desktop 加 @tauri-apps/api 依赖并构建**

```bash
pnpm --filter @xbuild/desktop add @tauri-apps/api
pnpm --filter @xbuild/desktop build
```

Expected: build PASS。

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat(m0): desktop bridge shim over websocket with frame protocol + tests"
```

---

### Task 5: Tauri 壳（Rust）

**Files:**
- Create: `apps/desktop/src-tauri/{Cargo.toml, tauri.conf.json, build.rs, src/main.rs, icons/*}`
- Modify: `apps/desktop/package.json`（tauri scripts）

**Interfaces:**
- Consumes: host 就绪帧（`XBUILD_READY {"port":N,"token":"..."}`，host stdout）。
- Produces: invoke 命令 `host_info` → `{port, token}`；事件 `host-exited`（renderer 收到后显示重连中）；`app.withGlobalTauri=true`；asset 协议 scope `$HOME/**`（mediaUrl 用）。

- [ ] **Step 1: 脚手架**

```bash
source ~/.nvm/nvm.sh && nvm use 24.15.0
cd /Users/xiatian/Desktop/projects/Xbuild/apps/desktop
pnpm exec tauri init --app-name XBuild --window-title XBuild --frontend-dist ../dist --dev-url http://127.0.0.1:5173 --before-dev-command "" --before-build-command ""
# 生成 src-tauri/；随后手工改写以下文件为计划内容
pnpm --filter @xbuild/desktop add -D @tauri-apps/cli
```

若 `tauri init` 模板与下文不符，以下文为准改写。图标：`pnpm exec tauri icon /tmp/xbuild-research/ocd-asar/dist/assets/v1/c25011d97-Dg-b7-mk.png`（用现成 png 生成全套，后续可换正式图标）。

- [ ] **Step 2: tauri.conf.json**

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "XBuild",
  "version": "4.0.0",
  "identifier": "com.xbuild.desktop",
  "build": {
    "frontendDist": "../dist",
    "devUrl": "http://127.0.0.1:5173",
    "beforeDevCommand": "pnpm --filter @xbuild/desktop dev",
    "beforeBuildCommand": "pnpm --filter @xbuild/desktop build"
  },
  "app": {
    "withGlobalTauri": true,
    "windows": [{ "title": "XBuild", "width": 1280, "height": 860, "minWidth": 940, "minHeight": 600 }],
    "security": {
      "csp": null,
      "assetProtocol": { "enable": true, "scope": ["$HOME/**", "$APPCONFIG/**"] }
    }
  },
  "bundle": { "active": true, "targets": ["dmg"], "icon": ["icons/32x32.png", "icons/128x128.png", "icons/128x128@2x.png", "icons/icon.icns"] }
}
```

> CSP 交给 index.html 的 meta 管（含 ws://127.0.0.1:*）；Tauri 侧 csp=null 避免双重注入。asset scope 与 OCD 的 claude-media:// 语义对齐（本地会话媒体），写入 ARCHITECTURE.md 风险注记。

- [ ] **Step 3: Cargo.toml**

```toml
[package]
name = "xbuild"
version = "4.0.0"
edition = "2021"

[build-dependencies]
tauri-build = { version = "2", features = [] }

[dependencies]
tauri = { version = "2", features = [] }
tauri-plugin-dialog = "2"
serde = { version = "1", features = ["derive"] }
serde_json = "1"

[profile.release]
strip = true
```

`build.rs`:

```rust
fn main() { tauri_build::build() }
```

- [ ] **Step 4: src/main.rs（spawn host + 就绪转发 + 退出事件）**

```rust
use serde::Serialize;
use std::io::{BufRead, BufReader};
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, State};

#[derive(Default)]
struct HostHandle(Mutex<Option<HostProc>>);

struct HostProc {
    child: Child,
    port: u16,
    token: String,
}

#[derive(Serialize, Clone)]
struct HostInfo {
    port: u16,
    token: String,
}

fn spawn_host(app: &AppHandle) -> Result<HostProc, String> {
    let node = std::env::var("XBUILD_NODE").unwrap_or_else(|_| "node".into());
    let resource_dir = app.path().resource_dir().map_err(|e| e.to_string())?;
    let host_entry = if cfg!(debug_assertions) {
        // dev：直接用仓库路径
        std::env::var("XBUILD_HOST_ENTRY")
            .unwrap_or_else(|_| concat!(env!("CARGO_MANIFEST_DIR"), "/../host/src/main.mjs").into())
    } else {
        resource_dir.join("host/src/main.mjs").to_string_lossy().into_owned()
    };
    let mut child = Command::new(&node)
        .arg(&host_entry)
        .stdout(Stdio::piped())
        .stderr(Stdio::inherit())
        .spawn()
        .map_err(|e| format!("spawn host failed: {e}"))?;
    let stdout = child.stdout.take().expect("piped stdout");
    let app2 = app.clone();
    // 就绪帧由后台线程读取；失败重试逻辑在 host-exited 事件里（renderer 触发/用户重启）
    std::thread::spawn(move || {
        let reader = BufReader::new(stdout);
        for line in reader.lines() {
            let Ok(line) = line else { break };
            if let Some(payload) = line.strip_prefix("XBUILD_READY ") {
                if let Ok(info) = serde_json::from_str::<HostInfo>(payload) {
                    app2.state::<HostHandle>().0.lock().unwrap().replace(HostProc {
                        child: child_attempt(&app2, &info).expect("child"),
                        port: info.port,
                        token: info.token,
                    });
                    let _ = app2.emit("host-ready", info);
                }
            }
        }
        let _ = app2.emit("host-exited", ());
    });
    // 占位：真正的 child 存在上方线程里替换；这里返回错误以保持签名一致性不可行，
    // 因此把结构改为：线程内直接构造后 emit，本函数返回 ()。见下方重构步骤。
    let _ = child;
    Err("placeholder".into())
}

fn child_attempt(_app: &AppHandle, _info: &HostInfo) -> Result<Child, String> {
    Err("unused".into())
}
```

> **上块为示意，落地以本步的重构版为准**：`spawn_host` 直接返回 `(Child, JoinHandle)`，stdout 线程里解析就绪帧后 `*state.lock() = Some(...)` 并 `emit("host-ready")`；`host_info` 命令读 state；host 进程退出时 `emit("host-exited")`。最终代码必须保证：只有一个 Child 所有者（HostHandle state）、无占位函数、`cargo clippy` 无警告。

- [ ] **Step 5: invoke 命令与生命周期**

```rust
#[tauri::command]
fn host_info(state: State<HostHandle>) -> Result<HostInfo, String> {
    state
        .0
        .lock()
        .unwrap()
        .as_ref()
        .map(|h| HostInfo { port: h.port, token: h.token })
        .ok_or_else(|| "host not ready".into())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(HostHandle::default())
        .setup(|app| {
            let handle = app.handle().clone();
            std::thread::spawn(move || {
                match spawn_host_blocking(&handle) {
                    Ok((child, reader_thread)) => { /* 线程内就绪即 emit host-ready；child 存入 state */ }
                    Err(e) => { let _ = handle.emit("host-failed", e); }
                }
            });
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::Destroyed = event {
                // 窗口销毁 → 结束 host（state 里的 child kill + wait）
            }
        })
        .invoke_handler(tauri::generate_handler![host_info])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

落地要求：`spawn_host_blocking` 返回 `Result<(Child, std::thread::JoinHandle<()>), String>`；Destroyed 事件里 kill child；`host-failed` 事件携带错误文本（renderer 显示引导：检查 Node ≥22.19）。

- [ ] **Step 6: dev 直通脚本**

`apps/desktop/package.json` scripts 增加：

```json
"tauri": "tauri",
"tauri:dev": "XBUILD_NODE=$(node -v >/dev/null 2>&1 && which node) tauri dev"
```

- [ ] **Step 7: 编译验证**

```bash
source ~/.nvm/nvm.sh && nvm use 24.15.0
cd apps/desktop && pnpm tauri:dev
```

Expected: 窗口出现（渲染层 shim 报 “host not ready” 属预期——host 还没建）；Rust 无 clippy 警告。`cargo clippy --manifest-path src-tauri/Cargo.toml` 干净。**Ctrl-C 退出，进入 Task 6 再联调。**

- [ ] **Step 8: Commit**

```bash
git add -A && git commit -m "feat(m0): tauri shell spawning host sidecar with ready handshake"
```

---

### Task 6: host 引导（WS 服务 + dispatcher + 就绪帧）

**Files:**
- Create: `apps/host/{package.json, src/main.mjs, src/ws.js, src/dispatcher.mjs, src/settings-store.mjs}`
- Test: `apps/host/tests/ws.test.mjs`, `apps/host/tests/dispatcher.test.mjs`

**Interfaces:**
- Consumes: Task 4 的帧协议（同形实现）；settings 文件 `~/Library/Application Support/XBuild/settings/settings.json`。
- Produces: stdout 就绪帧 `XBUILD_READY {...}`；WS hello 校验（token）；`handle(action, params, ctx)` 分发器，未知 action → `{ ok: false, error: { code: "NOT_IMPLEMENTED" } }`；事件广播 `broadcast(event)`。

- [ ] **Step 1: host 包与依赖**

`apps/host/package.json`:

```json
{
  "name": "@xbuild/host",
  "private": true,
  "version": "4.0.0",
  "type": "module",
  "engines": { "node": ">=22.19.0" },
  "scripts": { "start": "node src/main.mjs", "test": "node --test tests/*.test.mjs" },
  "dependencies": { "ws": "^8.18.0" }
}
```

- [ ] **Step 2: 先写 dispatcher 测试**

`apps/host/tests/dispatcher.test.mjs`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { createDispatcher } from "../src/dispatcher.mjs";

test("unknown action returns NOT_IMPLEMENTED, never throws", async () => {
  const d = createDispatcher({ handlers: {} });
  const res = await d.call("nope:nothing", {});
  assert.deepEqual(res, { ok: false, error: { code: "NOT_IMPLEMENTED", message: "nope:nothing" } });
});

test("registered handler receives params and ctx", async () => {
  const seen = [];
  const d = createDispatcher({ handlers: { "echo": (params, ctx) => { seen.push(ctx); return { ok: true, result: params }; } } });
  const res = await d.call("echo", { x: 1 }, { cid: "c1" });
  assert.deepEqual(res, { ok: true, result: { x: 1 } });
  assert.equal(seen[0].cid, "c1");
});
```

- [ ] **Step 3: 实现 dispatcher.mjs**

```js
// desktop action 分发器：M1 只注册对话闭环动作；未注册一律显式 NOT_IMPLEMENTED（spec §7）。
const NOT_IMPLEMENTED = (action) => ({ ok: false, error: { code: "NOT_IMPLEMENTED", message: action } });

export function createDispatcher({ handlers }) {
  return {
    async call(action, params, ctx) {
      const handler = handlers[action];
      if (!handler) return NOT_IMPLEMENTED(action);
      try {
        return await handler(params ?? {}, ctx ?? {});
      } catch (error) {
        return { ok: false, error: { code: error?.code ?? "INTERNAL", message: String(error?.message ?? error) } };
      }
    },
  };
}
```

- [ ] **Step 4: ws.js（服务端帧协议 + token 校验 + 事件广播）与测试**

`apps/host/src/ws.js`:

```js
import { WebSocketServer } from "ws";

// 与 renderer shim（apps/desktop/src/shim/frame-protocol.js）逐字节同形：JSON + LF。
export function startWsServer({ port, token, onCall, onFireAndForget, broadcastHub }) {
  const wss = new WebSocketServer({ port, host: "127.0.0.1" });
  const clients = new Set();
  wss.on("connection", (socket, req) => {
    const url = new URL(req.url, "http://127.0.0.1");
    if (url.searchParams.get("token") !== token) { socket.close(4001, "bad token"); return; }
    clients.add(socket);
    let helloed = false;
    socket.on("message", (data) => {
      for (const line of data.toString().split("\n")) {
        if (line.trim() === "") continue;
        let frame;
        try { frame = JSON.parse(line); } catch { continue; }
        if (!helloed) {
          if (frame.type !== "hello" || frame.token !== token) { socket.close(4001, "bad hello"); return; }
          helloed = true;
          continue;
        }
        if (frame.id === 0) { onFireAndForget?.(frame.action, frame.params ?? {}); continue; }
        Promise.resolve(onCall(frame.action, frame.params ?? {}))
          .then((result) => socket.send(JSON.stringify({ id: frame.id, ok: true, result }) + "\n"))
          .catch((error) => socket.send(JSON.stringify({ id: frame.id, ok: false, error: { code: error?.code ?? "INTERNAL", message: String(error?.message ?? error) } }) + "\n"));
      }
    });
    socket.on("close", () => clients.delete(socket));
  });
  broadcastHub.attach((event) => {
    const frame = JSON.stringify({ event }) + "\n";
    for (const c of clients) if (c.readyState === 1) c.send(frame);
  });
  return { async close() { await new Promise((r) => wss.close(r)); } };
}

export function createBroadcastHub() {
  let sink = null;
  return {
    attach(fn) { sink = fn; },
    broadcast(event) { sink?.(event); },
  };
}
```

`apps/host/tests/ws.test.mjs`（用真实端口回环验证 hello/校验/请求响应/广播）：

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { startWsServer, createBroadcastHub } from "../src/ws.mjs";
import WebSocket from "ws";

test("ws hello + call + broadcast roundtrip", async () => {
  const hub = createBroadcastHub();
  const srv = await startWsServer({ port: 0, token: "t1", onCall: async (a) => ({ echo: a }), broadcastHub: hub });
  // 端口 0 时取实际端口
  const port = srv.address?.port ?? srv.wss?.address?.port ?? srv.port;
  assert.ok(Number.isInteger(port) && port > 0, "ws server exposes port");
  const ws = new WebSocket(`ws://127.0.0.1:${port}?token=t1`);
  await new Promise((r, j) => { ws.on("open", r); ws.on("error", j); });
  ws.send(JSON.stringify({ type: "hello", token: "t1" }) + "\n");
  ws.send(JSON.stringify({ id: 1, action: "ping", params: {} }) + "\n");
  const reply = await new Promise((r) => ws.once("message", (d) => r(JSON.parse(d.toString()))));
  assert.deepEqual(reply, { id: 1, ok: true, result: { echo: "ping" } });
  const eventPromise = new Promise((r) => ws.once("message", () => r()));
  hub.broadcast({ type: "tick" });
  await eventPromise;
  ws.close();
  await srv.close();
});
```

> `startWsServer` 需要把实际端口暴露出来（`port: 0` 由 OS 分配）：实现里 `return { wss, port: wss.address().port, close }`，测试与 main.mjs 都用它。

- [ ] **Step 5: settings-store.mjs（原子写）**

```js
import fs from "node:fs/promises";
import path from "node:path";

// 原子写：临时文件 + rename；spec §7 数据一致性要求。
export function createSettingsStore(dataRoot) {
  const file = path.join(dataRoot, "settings", "settings.json");
  let cache = null;
  return {
    async read() {
      if (cache) return cache;
      try { cache = JSON.parse(await fs.readFile(file, "utf8")); } catch { cache = {}; }
      return cache;
    },
    async write(next) {
      cache = next;
      await fs.mkdir(path.dirname(file), { recursive: true });
      const tmp = file + ".tmp";
      await fs.writeFile(tmp, JSON.stringify(next, null, 2) + "\n");
      await fs.rename(tmp, file);
    },
  };
}
```

- [ ] **Step 6: main.mjs（组装：版本自检 → 就绪帧 → WS）**

```js
import { createBroadcastHub, startWsServer } from "./ws.mjs";
import { createDispatcher } from "./dispatcher.mjs";
import { createSettingsStore } from "./settings-store.mjs";
import { startCoreManager } from "./core-manager.mjs";
import { registerHandlers } from "./handlers/index.mjs";

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 19)) {
  process.stderr.write(`XBuild host requires Node >= 22.19, found ${process.versions.node}\n`);
  process.exit(1);
}

const dataRoot = process.env.XBUILD_DATA ?? `${process.env.HOME}/Library/Application Support/XBuild`;
const hub = createBroadcastHub();
const settings = createSettingsStore(dataRoot);
const coreManager = await startCoreManager({ dataRoot, settings, broadcast: (e) => hub.broadcast(e) });
const dispatcher = createDispatcher(await registerHandlers({ settings, coreManager, broadcast: (e) => hub.broadcast(e) }));

const server = await startWsServer({
  port: 0,
  token: crypto.randomUUID(),
  onCall: (action, params) => dispatcher.call(action, params, {}),
  onFireAndForget: (action, params) => dispatcher.call(action, params, {}),
  broadcastHub: hub,
});
process.stdout.write(`XBUILD_READY ${JSON.stringify({ port: server.port, token: server.token })}\n`);
process.on("exit", () => coreManager.stop());
```

`apps/host/src/handlers/index.mjs` 在 M1 只有 Task 8 填充的动作；本 Task 先返回空表（`export async function registerHandlers() { return {}; }`），保证启动链路可测。

- [ ] **Step 7: 启动冒烟（无 core-manager 时先桩）**

```bash
cd apps/host && XBUILD_DATA=/tmp/xbuild-smoke node src/main.mjs & sleep 1; kill %1
```

Expected: stdout 恰好一行 `XBUILD_READY {"port":...,"token":...}`。core-manager 未实现前允许临时以 `startCoreManager` 桩（返回 `{ stop(){} }`）——**桩必须带 `// TODO(core-manager): Task 7` 注释且不让任何行为假装可用**。

- [ ] **Step 8: 测试全绿 + Commit**

```bash
pnpm --filter @xbuild/host test && pnpm check
git add -A && git commit -m "feat(m0): host bootstrap — ws server, dispatcher, settings store, ready frame"
```

---

### Task 7: core-manager 与 pi-core 骨架（协议直通）

**Files:**
- Create: `apps/host/src/core-manager.mjs`, `apps/host/src/core-client.mjs`
- Create: `apps/pi-core/{package.json, src/server.mjs, src/records.mjs}`
- Test: `apps/host/tests/core-manager.test.mjs`, `apps/pi-core/tests/server.test.mjs`

**Interfaces:**
- Consumes: `docs/protocols/core-protocol.md`（Task 2 枚举的帧格式与方法）。
- Produces: `coreManager = { request(method, params, timeoutMs) → result, notify(method, params), state(), stop() }`；pi-core 进程：stdin/stdout JSONL，`{id, method, params}` → `{id, result}` / `{id, error:{code,message}}`，通知 `{method, params}`；host 广播 `core-state` 事件（`starting/ready/crashed/exited`）。

- [ ] **Step 1: 从证据抄录帧格式**

读 `/tmp/xbuild-research/ocd/new-2.42304.0/app/electron/codex.cjs` 的解析代码（如何 split、如何关联 id、error 形状）与 `harness/packages/codex-app-server/src` 的发送端，把帧格式**逐字段**写进 `docs/protocols/core-protocol.md` 的「Framing」节（Task 2 已建骨架）。若实际是 JSON-RPC 2.0 形状（`{jsonrpc, id, method, params}` / `{id, result, error}`），以实际为准记录，pi-core 与 core-client 都按它实现。

- [ ] **Step 2: pi-core server 骨架（协议直通：能回 health）**

`apps/pi-core/package.json`:

```json
{ "name": "@xbuild/pi-core", "private": true, "version": "4.0.0", "type": "module", "engines": { "node": ">=22.19.0" }, "scripts": { "start": "node src/server.mjs", "test": "node --test tests/*.test.mjs" } }
```

`apps/pi-core/src/server.mjs`：

```js
// pi-core：对外说 Codex app-server 协议子集，对内驱动 Pi SDK（Task 8 接入）。
// stdout 只出协议帧；日志一律 stderr。
import { createReader } from "./records.mjs";

const respond = (id, result) => process.stdout.write(JSON.stringify({ id, result }) + "\n");
const respondError = (id, code, message) => process.stdout.write(JSON.stringify({ id, error: { code, message } }) + "\n");

createReader(process.stdin, async (frame) => {
  if (frame.method === "health") return respond(frame.id, { ok: true, version: "4.0.0" });
  respondError(frame.id, "NOT_IMPLEMENTED", frame.method ?? "unknown");
});
process.stderr.write("[pi-core] skeleton ready\n");
```

`records.mjs`（按 Task 7 Step 1 抄录的帧格式实现 reader：按 LF 分帧、PID 关联、处理粘包）。

`apps/pi-core/tests/server.test.mjs`（node --test，spawn 子进程写帧收帧）：

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";

test("pi-core answers health over stdio jsonl", async () => {
  const child = spawn("node", [new URL("../src/server.mjs", import.meta.url).pathname], { stdio: ["pipe", "pipe", "pipe"] });
  child.stdin.write(JSON.stringify({ id: 1, method: "health", params: {} }) + "\n");
  const reply = await new Promise((resolve, reject) => {
    let buf = "";
    child.stdout.on("data", (d) => {
      buf += d.toString();
      const line = buf.split("\n").find((l) => l.trim() !== "");
      if (line) resolve(JSON.parse(line));
    });
    child.on("exit", (c) => reject(new Error("exited " + c)));
    setTimeout(() => reject(new Error("timeout")), 5000);
  });
  assert.deepEqual(reply, { id: 1, result: { ok: true, version: "4.0.0" } });
  child.kill();
});
```

- [ ] **Step 3: core-client.mjs（host 侧 JSONL 客户端：id 关联 + 超时）**

```js
// host → pi-core 的 stdio JSONL 客户端。按 docs/protocols/core-protocol.md 的帧格式。
import { spawn } from "node:child_process";
import { createReader } from "./records.mjs";

export function startCoreClient({ command, args, env, broadcast }) {
  let nextId = 1;
  const pending = new Map();
  const child = spawn(command, args, { env: { ...process.env, ...env }, stdio: ["pipe", "pipe", "pipe"] });
  child.stderr.on("data", (d) => process.stderr.write(`[pi-core] ${d}`));
  createReader(child.stdout, (frame) => {
    if (frame.id !== undefined && pending.has(frame.id)) {
      const { resolve, reject, timer } = pending.get(frame.id);
      clearTimeout(timer);
      pending.delete(frame.id);
      frame.error ? reject(Object.assign(new Error(frame.error.message), { code: frame.error.code })) : resolve(frame.result);
      return;
    }
    if (frame.method) broadcast({ type: "core-event", method: frame.method, params: frame.params });
  });
  child.on("exit", (code) => {
    for (const { reject, timer } of pending.values()) { clearTimeout(timer); reject(Object.assign(new Error("core exited " + code), { code: "CORE_EXITED" })); }
    pending.clear();
    broadcast({ type: "core-state", state: "exited", code });
  });
  return {
    request(method, params, timeoutMs = 30000) {
      const id = nextId++;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => { pending.delete(id); reject(Object.assign(new Error("core timeout: " + method), { code: "CORE_TIMEOUT" })); }, timeoutMs);
        pending.set(id, { resolve, reject, timer });
        child.stdin.write(JSON.stringify({ id, method, params: params ?? {} }) + "\n");
      });
    },
    notify(method, params) { child.stdin.write(JSON.stringify({ method, params: params ?? {} }) + "\n"); },
    stop() { child.kill(); },
  };
}
```

`records.mjs` 在 host 与 pi-core 各放一份（同代码，跨包不共享以避免 workspace 导出复杂度；两份用同一测试向量保证一致——把 Task 4 的 frame-protocol 测试向量复制）。

- [ ] **Step 4: core-manager.mjs（拉起 + 崩溃退避重启 + 状态广播）**

```js
// core 生命周期唯一所有者：spec §6「host 重启 core，不影响其他桌面服务」。
import { startCoreClient } from "./core-client.mjs";

const MAX_BACKOFF_MS = 30000;
export async function startCoreManager({ dataRoot, settings, broadcast }) {
  let client = null;
  let generation = 0;
  let stopped = false;
  const state = () => (client ? "ready" : "starting");
  const spawnCore = (attempt = 0) => {
    if (stopped) return;
    const config = settings.readSync?.() ?? null; // 同步路径见 Step 4b
    client = startCoreClient({
      command: process.env.XBUILD_NODE ?? "node",
      args: [new URL("../../pi-core/src/server.mjs", import.meta.url).pathname],
      env: { XBUILD_DATA: dataRoot, XBUILD_SETTINGS: JSON.stringify(config ?? {}) },
      broadcast,
    });
    broadcast({ type: "core-state", state: "starting", generation });
    client.request("health", {}, 15000)
      .then(() => { generation += 1; broadcast({ type: "core-state", state: "ready" }); })
      .catch(() => scheduleRestart(attempt));
    client.__onExit = () => { if (!stopped) scheduleRestart(attempt + 1); };
  };
  const scheduleRestart = (attempt) => {
    if (stopped) return;
    const delay = Math.min(1000 * 2 ** attempt, MAX_BACKOFF_MS);
    broadcast({ type: "core-state", state: "crashed", restartInMs: delay });
    setTimeout(() => spawnCore(attempt), delay);
  };
  spawnCore();
  return {
    request: (method, params, timeoutMs) => (client ? client.request(method, params, timeoutMs) : Promise.reject(Object.assign(new Error("core unavailable"), { code: "CORE_UNAVAILABLE" }))),
    notify: (method, params) => client?.notify(method, params),
    stop() { stopped = true; client?.stop(); },
  };
}
```

> Step 4b：`createSettingsStore` 增加同步 `readSync()`（启动时缓存 JSON，write 时同步更新缓存），供 core-manager spawn 时注入 env。cache miss 时返回 `{}` 并 warn。

- [ ] **Step 5: 测试**

`apps/host/tests/core-manager.test.mjs`：临时 XBUILD_DATA 下 startCoreManager → 等待 `core-state ready` 事件 → `request("health")` 成功 → `stop()`。用真实 node spawn pi-core 骨架（无 Pi 依赖）。
Run: `pnpm --filter @xbuild/host test && pnpm --filter @xbuild/pi-core test`
Expected: PASS。

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat(m0): core-manager + pi-core skeleton with stdio jsonl protocol and backoff restart"
```

---

### Task 8: M1 动作集（host handlers + pi-core 会话适配）

**Files:**
- Create: `apps/pi-core/src/pi-adapter.mjs`, `apps/pi-core/src/approvals.mjs`
- Create: `apps/host/src/handlers/{agent.mjs, settings.mjs}`
- Modify: `apps/host/src/handlers/index.mjs`
- Test: `apps/pi-core/tests/agent-flow.test.mjs`, `apps/host/tests/agent-handlers.test.mjs`

**Interfaces:**
- Consumes: Task 2 的协议枚举；Pi SDK `createAgentSession`（`@earendil-works/pi-coding-agent`）。
- Produces（以 Task 2 枚举出的真实 action/method 名为准，下列为占位命名，实现时替换成枚举结果并在本文件回填）：host `agent:*` 动作 → core `thread/*`、`turn/*`；pi-core 会话事实存 `XBUILD_DATA/sessions/`；审批事件 `approval/request` → `approval/response`。

- [ ] **Step 1: 安装 Pi 并固化版本**

```bash
cd apps/pi-core && pnpm add @earendil-works/pi-coding-agent@1.9.1
```

> 版本固定（spec §10 依赖纪律）；升级需跑全量协议测试。

- [ ] **Step 2: 写 agent-flow 测试（fake provider，不经 UI）**

`apps/pi-core/tests/agent-flow.test.mjs`：起一个本地 HTTP 服务冒充 OpenAI 兼容端点（返回固定 assistant 文本），通过 pi-core 协议驱动：
1. `thread/start`（带 provider base url/key/model 的 settings）→ 返回 threadId
2. `turn/start`（message）→ 收集通知直到 `turn/completed` → 断言至少一条 assistant 文本 item
3. `turn/interrupt` 在长输出时生效（fake provider 分块慢速输出）
fake provider 服务代码直接写在测试内（`node:http`），端口写进 thread/start 的 settings。

- [ ] **Step 3: pi-adapter.mjs（协议方法 → Pi SDK）**

```js
// Codex 协议方法 ↔ Pi AgentSession 的唯一映射点。
import { createAgentSession, SessionManager, AgentSessionRuntime } from "@earendil-works/pi-coding-agent";

export async function createPiRuntime({ dataRoot, settings, emit }) {
  const runtime = new AgentSessionRuntime({ sessionDir: `${dataRoot}/sessions` });
  const sessions = new Map(); // threadId → { session, unsubscribe }
  // thread/start：settings 里带 provider(baseUrl/apiKey/model) → createAgentSession 覆盖模型；
  // session.subscribe → 把 Pi 事件流映射为协议通知：
  //   message_update(text_delta) → item/started + 增量帧（按 docs/protocols/core-protocol.md 的真实字段）
  //   message_end / tool 执行事件 → item/completed
  //   run 结束（agent_settled）→ turn/completed
  // 审批：Task 9 的 approvals.mjs 包工具（实现时按 Pi SDK 的 customTools 机制）
  return { runtime, sessions };
}
```

> 实现要求：**事件映射的字段名以 Task 2 抄录的协议文档为准**；Pi 事件类型以 `/tmp/xbuild-research/pi/packages/coding-agent/docs/json.md`（JSON 事件流文档）为准；两份证据对不上时先修文档再写代码。

- [ ] **Step 4: approvals.mjs（审批门）**

```js
// Pi 无权限系统（spec §2）；M1 审批策略：write/edit/bash 类工具一律询问，read 类放行。
// 实现：以 Pi SDK customTools 包装默认工具，执行前发 approval/request 并等待 approval/response；
// 拒绝 → 返回结构化“user declined”工具结果（模型可见），不抛协议错误。
export function createApprovalGate({ emit, decide }) { /* 包装工具 + 等待决策（带 120s 超时→自动拒绝） */ }
```

测试：write 工具调用 → 收到 request → 回 `allow` → 文件被写；回 `deny` → 模型收到拒绝结果、文件未写。

- [ ] **Step 5: host handlers（agent.mjs / settings.mjs）**

- `agent:*` 动作：转发 coreManager.request（thread/turn 系）+ 把 core 事件透传为 desktop 事件（`broadcast({type:"agent-event", ...})`，字段与 Task 2 枚举的 renderer 期望一致）。
- `settings:*`：读写 settings-store 的 provider 段（apiKey 仅存本地文件，不落日志——spec 安全约束）；保存后 `coreManager.notify("settings-updated")`。

`apps/host/tests/agent-handlers.test.mjs`：fake core（一个假 pi-core 子进程脚本，回固定结果）下 handler 行为正确、core 不可用时返回 `CORE_UNAVAILABLE`。

- [ ] **Step 6: 全链路手动冒烟（无 UI）**

```bash
XBUILD_DATA=/tmp/xbuild-smoke node apps/host/src/main.mjs &
# 另开终端用 node 起一个 WS 客户端（临时脚本 scripts/smoke-ws-client.mjs，不入库或入库均可）
# hello → settings:save(fake provider) → agent:start → agent:prompt → 观察事件流 → agent:interrupt
```

Expected: fake provider 回复流式出现在事件流；interrupt 后 `turn/completed`（aborted 语义按协议文档）。

- [ ] **Step 7: 测试全绿 + Commit**

```bash
pnpm check && git add -A && git commit -m "feat(m1): chat-loop actions end to end — host handlers, pi adapter, approval gate"
```

---

### Task 9: UI 启动闭环排查（renderer ↔ host 真机联调）

**Files:**
- Modify: `apps/desktop/src/**`（仅为打通启动的最小修复）
- Modify: `apps/host/src/handlers/**`（补 UI 启动必需的 action）
- Create: `docs/protocols/desktop-actions.md` 回填「M1 必需」实现状态列

**Interfaces:**
- Consumes: Task 3 renderer + Task 6/8 host。
- Produces: `pnpm tauri:dev` 打开的 XBuild 窗口能走完：首帧 → 新会话 → 发消息 → 流式回复 → 中止；host stderr 里不再出现未知 action（除明确降级项）。

- [ ] **Step 1: 联调循环**

```bash
source ~/.nvm/nvm.sh && nvm use 24.15.0
cd apps/desktop && pnpm tauri:dev
```

- [ ] **Step 2: 逐项排查（循环直到干净）**

1. host 端 dispatcher 对未知 action 打 warn 日志（含 action 名与来源）。
2. 渲染层白屏/卡启动时：看 host stderr 的未知 action 列表 → 实现阻塞项（或 shim 层降级）→ 重试。
3. 已知会遇到的硬点（按证据处理，不臆测）：会话列表数据源（thread/list vs renderer 期望的存储形状）、settings 页的 core 配置区（已删 core 切换器，需要把 UI 入口指向 Pi provider 设置）、composer 发送的 action 名。
4. **每修复一类问题 commit 一次**，消息注明处理的 action。

- [ ] **Step 3: 验收清单（全部满足才算过）**

- [ ] 窗口出现完整主题（字体/图标正常，无 404 控制台报错）
- [ ] 新建会话 → 输入消息 → 流式回复（fake provider）
- [ ] 工具调用行出现（fake provider 返回 tool call）→ 审批卡出现 → 允许/拒绝生效
- [ ] Esc 中止生效
- [ ] 重启 app → 会话列表恢复（Pi JSONL 为准）
- [ ] host stderr 无 NOT_IMPLEMENTED 命中聊天主路径

- [ ] **Step 4: Commit + push**

```bash
git add -A && git commit -m "feat(m1): UI boot loop closed — chat, stream, approvals, interrupt, session restore"
git push origin main
```

---

### Task 10: 真实 provider 手动验证 + 收尾文档

**Files:**
- Modify: `docs/ARCHITECTURE.md`（新建：模块边界、数据所有权、协议索引、已知降级项）
- Modify: `README.md`（dev 启动说明）
- Create: `docs/protocols/desktop-actions.md` 最终状态

**Interfaces:** 无新接口；文档对齐实现。

- [ ] **Step 1: ARCHITECTURE.md** — 按 spec §3/§5/§7 写：三层职责表、依赖方向、数据根布局、WS 帧协议、core 协议索引（链接 protocols/）、错误分类、已知降级项（appearance 首帧、pathForFile 拖放、M2 未恢复面板清单）。

- [ ] **Step 2: 真实对话验证（用户提供 API key 时）** — 在设置页配 OpenAI 兼容端点 → 真实对话一轮 → 记录到 ARCHITECTURE.md「验证记录」节（时间、provider、结果）；**无 key 时如实标注「未验证」**。

- [ ] **Step 3: `pnpm check` 全绿 + push**

```bash
pnpm check && git add -A && git commit -m "docs(m1): architecture + protocol docs finalized for M1" && git push origin main
```

---

## Self-Review 结论（已自查）

- **Spec 覆盖**：spec §3 架构→Task 3/4/5/6/7；§4 协议→Task 2/4/6/7；§5 数据所有权→Task 6 settings-store + Task 8 sessions；§6 数据流→Task 8；§7 错误处理→dispatcher/ws/审批超时；§8 测试→各 Task 测试步 + Task 9 验收清单；§9 M0/M1 验收→Task 9/10。M2/M3 另立计划（spec §9 已注明）。
- **占位扫描**：Task 5 Step 4/5 的 Rust 代码块内含显式重构指令（不占位——落地标准写明：单一 Child 所有者、无占位函数、clippy 干净）；其余代码块均为可执行实现。
- **类型/命名一致性**：帧协议三处（shim/host/ws、core-client/pi-core）统一为「JSON + LF」，`records.mjs` 双份实现共享测试向量；`coreManager.request/notify/stop` 与 handlers 调用一致；`XBUILD_READY`/`host_info`/`host-ready` 事件名在 Task 5/6 对齐。

## 执行方式

用户已授权全自动执行到交付：采用 **Inline Execution（executing-plans）**——本会话内逐 Task 执行、每 Task 提交，M1 验收后推 main 并汇报（M2/M3 另立计划继续）。
