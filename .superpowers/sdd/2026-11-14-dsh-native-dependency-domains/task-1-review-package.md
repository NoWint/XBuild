# Task 1 review package

Uncommitted native DSH runtime files; no commits authorized.

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/package.json
@@ -0,0 +1,41 @@
+{
+  "name": "@zcode/dsh-runtime",
+  "version": "0.1.0",
+  "private": true,
+  "type": "module",
+  "main": "./dist/index.js",
+  "types": "./dist/index.d.ts",
+  "exports": {
+    ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" },
+    "./contract": { "types": "./dist/contract.d.ts", "import": "./dist/contract.js" },
+    "./worker": { "types": "./dist/worker.d.ts", "import": "./dist/worker.js" }
+  },
+  "scripts": {
+    "build": "tsc",
+    "typecheck": "tsc --noEmit",
+    "test": "vitest run tests",
+    "lint": "oxlint src tests",
+    "clean": "node ../../scripts/clean-dist.mjs"
+  },
+  "dependencies": {
+    "@deepseek-ai/cordis": "4.1.0",
+    "@deepseek-ai/dsh": "0.2.2-rc.3",
+    "@deepseek-ai/dsh-agent": "0.2.2-rc.3",
+    "@deepseek-ai/dsh-app-boot": "0.2.2-rc.3",
+    "@deepseek-ai/dsh-client-connection": "0.2.2-rc.3",
+    "@deepseek-ai/dsh-client-modules": "0.2.2-rc.3",
+    "@deepseek-ai/dsh-llm": "0.2.2-rc.3",
+    "@deepseek-ai/dsh-launch-environment": "0.2.2-rc.3",
+    "@deepseek-ai/dsh-http-proxy": "0.2.2-rc.3",
+    "@deepseek-ai/dsh-official-bundles": "0.2.2-rc.3",
+    "@deepseek-ai/dsh-sdk-jsonrpc-server": "0.2.2-rc.3",
+    "@deepseek-ai/dsh-sdk-protocol": "0.2.2-rc.3",
+    "@deepseek-ai/dsh-session": "0.2.2-rc.3",
+    "@deepseek-ai/dsh-typert-protocol": "0.2.2-rc.3",
+    "zod": "4.6.5"
+  },
+  "devDependencies": {
+    "@types/node": "^24.0.0",
+    "vitest": "^4.1.5"
+  }
+}

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/src/CONTRACT.md
@@ -0,0 +1,19 @@
+# cli-dsh-runtime
+
+本模块是已授权 DSH 依赖域的进程 adapter，不负责授予信任或改写插件。原始 Cordis/DSH Context、Agent、Session、Hook、Tool 和 LLM 对象图只在域子进程内存在；父进程只持生命周期和可序列化传输。
+
+- domainId + revision + generation + workspace identity 绑定一次启动。不得按路径复用远程身份、接受旧代际返回或在旧进程尚未退出时报告新一代就绪。
+- 安装及 Profile 由调用方准备；缺包、skipped Bundle、必需服务不就绪、enabled 插件失败必须拒绝启动。包内原始文件不改写。
+- 子环境显式构造；HOME/DSH_HOME/TMP 指向域目录。不默认继承父 credentials、NODE_OPTIONS 或模块注入。stdout/stderr 与 IPC 分离。
+- 初始 Config 是父 owner 已准备并授权的真实 Profile；只加载该 Profile 的 Bundle／patch，不隐式引入 base、sdk-minimal 或 danger-full-access。根 `dataDirectory/cordis.runtime.yml` 由 worker 异步重置为空列表（授权 Profile 不写回），使用上游 Profile resolution、PluginPackages 和 boot 装配。通过公开 Loader hook 保持原 Profile 的资源／解析 baseUrl，原始 Include.filename 与写回在域 data；包含退休 Bundle 的 Profile 必须在授权前迁移，本包只拒绝、不代迁移。显式嵌套 Include 仍拥有其配置文件写回路径，父 owner 必须独立授权这些路径。精确 `@deepseek-ai/dsh-sdk-jsonrpc-server` row 通过启动层 carrier patch 映射为同一上游 HarnessSdkJsonRpcServer 的 IPC wrapper，保留原始 Config／inject／name 和 sdkSessionActivation，不修改源 Profile／包文件；这不是原生 stdio 部署等效。
+- SDK 返回上游 result；notification.payload 保留 `{jsonrpc:'2.0',method,params?}`。上游没有 session/cancel，取消指定 session 的在途调用使用真实 Agent.cancel，文件／网络 stream 用 AbortSignal；已接受的原生 inbox 仍归 Agent 所有。
+- Fetch 返回 `{status,statusText,headers,bodyBase64}`（无 body）或 `{status,statusText,headers,streamId}`；stream.payload 为 `{streamId,event:'chunk'|'end'|'error',chunkBase64?/error?}`，原始字节透传，不重组 SSE。调用者 AbortSignal 绑定 stream 直至 end/error，传输 sequence 不取代原生 Session 日志 sequence。
+- 父进程只接受严格 JSON IPC schema、当前 domainId/generation、已登记 requestId 与递增 eventSeq；未知／超限帧不推进状态。异常退出拒绝所有在途调用及 host 审批，stop 在 cleanup 后等待进程退出；cleanup 失败及强制 kill 不报告成功。
+- host request 由 worker 在当前 SDK invocation 中关联 requestId，父 owner 使用 signal 生命周期返回原生答复。没有 host handler 时明确拒绝，不默认授权工具。stdout/stderr 仅作有界 log event，绝不解析成协议。
+- stop 先封闭调用入口，再 await 原始清理和进程退出。不得以过了若干毫秒等同清理成功；终止失联进程后仍需确认退出。
+- 本模块的 IPC 不是逐插件安全沙箱。可信依赖域内共享同步语义的产品边界见 docs/plugins/dsh-compatibility/spec.md。
+
+```text
+已授权 Profile → supervisor → generation-bound IPC → native Context
+stop          → 禁止新调用 → native dispose → child exit → 请求结算
+```

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/src/contract.example.ts
@@ -0,0 +1,9 @@
+import type { DshDomain, DshJson } from "./contract.js";
+
+export async function inspectAndCloseDshDomain(domain: DshDomain): Promise<DshJson> {
+  try {
+    return await domain.request({ kind: "plugins" });
+  } finally {
+    await domain.stop();
+  }
+}

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/src/contract.ts
@@ -0,0 +1,103 @@
+export type DshJson = null | boolean | number | string | DshJson[] | { [key: string]: DshJson };
+
+export interface DshWorkspace {
+  workspacePath: string;
+  workspaceIdentity?: string;
+  remoteSessionId?: string;
+}
+
+export interface DshDomainRunner {
+  executable: string;
+  /** Prefix selects the CLI's embedded worker for SEA; absent uses the built Node worker. */
+  argsPrefix?: string[];
+}
+
+export interface DshDomainStartOptions {
+  domainId: string;
+  revision: string;
+  generation: number;
+  workspace: DshWorkspace;
+  profileDirectory: string;
+  installationAnchor: string;
+  dataDirectory: string;
+  /** An explicit environment, never implicitly merged with process.env. */
+  environment: Record<string, string>;
+  runner?: DshDomainRunner;
+  /** Only liveness bounds; a native model turn has no fixed request deadline. */
+  startupTimeoutMs?: number;
+  shutdownTimeoutMs?: number;
+  onHostRequest?: (
+    method: string,
+    params: DshJson,
+    context: { signal: AbortSignal },
+  ) => Promise<DshJson>;
+}
+
+export type DshDomainRequest =
+  | { kind: "sdk"; method: string; params: DshJson }
+  | { kind: "plugins" }
+  | { kind: "client-graph" }
+  | {
+      kind: "fetch";
+      path: string;
+      method?: "GET" | "HEAD" | "POST";
+      headers?: Record<string, string>;
+      bodyBase64?: string;
+    };
+
+export interface DshSdkNotification {
+  jsonrpc: "2.0";
+  method: string;
+  params?: DshJson;
+}
+
+export type DshFetchResult = {
+  status: number;
+  statusText: string;
+  headers: Record<string, string>;
+} & ({ bodyBase64: string; streamId?: never } | { streamId: string; bodyBase64?: never });
+
+export type DshStreamPayload =
+  | { streamId: string; event: "chunk"; chunkBase64: string }
+  | { streamId: string; event: "end" }
+  | { streamId: string; event: "error"; error: string };
+
+export type DshDomainErrorCode =
+  | "DSH_DOMAIN_INVALID_OPTIONS"
+  | "DSH_DOMAIN_CONFLICT"
+  | "DSH_DOMAIN_STARTUP_FAILED"
+  | "DSH_DOMAIN_STARTUP_TIMEOUT"
+  | "DSH_DOMAIN_REQUEST_FAILED"
+  | "DSH_DOMAIN_CANCELLED"
+  | "DSH_DOMAIN_STOPPED"
+  | "DSH_DOMAIN_EXITED"
+  | "DSH_DOMAIN_SHUTDOWN_FAILED"
+  | "DSH_DOMAIN_SHUTDOWN_TIMEOUT"
+  | "DSH_DOMAIN_PROTOCOL_ERROR";
+
+export interface DshDomainInfo {
+  domainId: string;
+  revision: string;
+  generation: number;
+  workspace: DshWorkspace;
+  state: "starting" | "running" | "stopping" | "stopped" | "failed";
+  pid?: number;
+  runtimeVersion: string;
+}
+
+export interface DshDomainEvent {
+  domainId: string;
+  generation: number;
+  /** Transport ordering only; original Session sequence remains in payload. */
+  sequence: number;
+  kind: "notification" | "log" | "exit" | "stream";
+  payload: DshJson;
+}
+
+export interface DshDomain {
+  readonly info: DshDomainInfo;
+  request(request: DshDomainRequest, options?: { signal?: AbortSignal }): Promise<DshJson>;
+  subscribe(listener: (event: DshDomainEvent) => void): () => void;
+  /** Refuses new work, settles native cleanup and confirms process exit. Idempotent. */
+  stop(): Promise<void>;
+}

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/src/index.ts
@@ -0,0 +1,4 @@
+export type * from './contract.js';
+export { DshDomainError } from './ipc.js';
+export { startDshDomain } from './supervisor.js';
+export { runDshDomainWorker } from './worker.js';

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/src/ipc.ts
@@ -0,0 +1,107 @@
+import { z } from 'zod';
+import type { DshDomainErrorCode, DshJson } from './contract.js';
+
+export const PROTOCOL_VERSION = 1;
+export const MAX_FRAME_BYTES = 8 * 1024 * 1024;
+export const STREAM_CHUNK_BYTES = 64 * 1024;
+export const STARTUP_TIMEOUT_MS = 30_000;
+export const SHUTDOWN_TIMEOUT_MS = 10_000;
+
+const text = z.string().min(1);
+const positive = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
+const base64 = z.string().regex(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/);
+const notificationSchema = z.strictObject({ jsonrpc: z.literal('2.0'), method: text, params: z.json().optional() });
+const streamSchema = z.discriminatedUnion('event', [
+  z.strictObject({ streamId: text, event: z.literal('chunk'), chunkBase64: base64 }),
+  z.strictObject({ streamId: text, event: z.literal('end') }),
+  z.strictObject({ streamId: text, event: z.literal('error'), error: z.string() }),
+]);
+export const workspaceSchema = z.strictObject({
+  workspacePath: text, workspaceIdentity: text.optional(), remoteSessionId: text.optional(),
+});
+export const workerOptionsSchema = z.strictObject({
+  domainId: text, revision: text, generation: positive,
+  workspace: workspaceSchema, profileDirectory: text, installationAnchor: text, dataDirectory: text,
+  environment: z.record(text, z.string()),
+});
+export type WorkerOptions = z.infer<typeof workerOptionsSchema>;
+
+export const requestSchema = z.discriminatedUnion('kind', [
+  z.strictObject({ kind: z.literal('sdk'), method: text, params: z.json() }),
+  z.strictObject({ kind: z.literal('plugins') }),
+  z.strictObject({ kind: z.literal('client-graph') }),
+  z.strictObject({
+    kind: z.literal('fetch'), path: text, method: z.enum(['GET', 'HEAD', 'POST']).optional(),
+    headers: z.record(text, z.string()).optional(), bodyBase64: base64.optional(),
+  }),
+]);
+
+const base = {
+  protocolVersion: z.literal(PROTOCOL_VERSION), domainId: text, generation: positive,
+};
+const errorSchema = z.strictObject({ code: text, message: z.string(), details: z.json().optional() });
+export type WireError = z.infer<typeof errorSchema>;
+export const parentMessageSchema = z.discriminatedUnion('type', [
+  z.strictObject({ ...base, type: z.literal('init'), options: workerOptionsSchema }),
+  z.strictObject({ ...base, type: z.literal('request'), requestId: positive, request: requestSchema }),
+  z.strictObject({ ...base, type: z.literal('cancel'), requestId: positive }),
+  z.strictObject({ ...base, type: z.literal('stop') }),
+  z.strictObject({ ...base, type: z.literal('host-result'), hostRequestId: positive, result: z.json() }),
+  z.strictObject({ ...base, type: z.literal('host-error'), hostRequestId: positive, error: errorSchema }),
+]);
+export const childMessageSchema = z.discriminatedUnion('type', [
+  z.strictObject({ ...base, type: z.literal('ready'), runtimeVersion: text }),
+  z.strictObject({ ...base, type: z.literal('failed'), error: errorSchema }),
+  z.strictObject({ ...base, type: z.literal('stopped') }),
+  z.strictObject({ ...base, type: z.literal('result'), requestId: positive, result: z.json() }),
+  z.strictObject({ ...base, type: z.literal('error'), requestId: positive, error: errorSchema }),
+  z.strictObject({
+    ...base, type: z.literal('event'), eventSeq: positive,
+    kind: z.enum(['notification', 'stream']), payload: z.json(),
+  }).superRefine((message, context) => {
+    // JSON 合法不等于 carrier envelope 合法；未知嵌套字段不能推进 generation 的 event sequence。
+    const schema = message.kind === 'notification' ? notificationSchema : streamSchema;
+    if (!schema.safeParse(message.payload).success) context.addIssue({ code: 'custom', message: 'Invalid native event carrier payload' });
+  }),
+  z.strictObject({ ...base, type: z.literal('host-request'), requestId: positive, hostRequestId: positive, method: text, params: z.json() }),
+  z.strictObject({ ...base, type: z.literal('host-cancel'), hostRequestId: positive }),
+]);
+export type ParentMessage = z.infer<typeof parentMessageSchema>;
+export type ChildMessage = z.infer<typeof childMessageSchema>;
+export type Envelope = { protocolVersion: 1; domainId: string; generation: number };
+
+export class DshDomainError extends Error {
+  constructor(readonly code: DshDomainErrorCode, message: string, options?: ErrorOptions, readonly details?: DshJson) {
+    super(message, options);
+    this.name = 'DshDomainError';
+  }
+}
+
+export function wireError(error: unknown, fallback: DshDomainErrorCode): WireError {
+  return {
+    code: error instanceof DshDomainError ? error.code : fallback,
+    message: error instanceof Error ? error.message : String(error),
+    ...(error instanceof DshDomainError && error.details !== undefined ? { details: error.details } : {}),
+  };
+}
+export function fromWire(error: WireError, fallback: DshDomainErrorCode): DshDomainError {
+  return new DshDomainError(fallback, error.message, undefined, error.details);
+}
+
+export function parseFrame<S extends z.ZodType>(schema: S, value: unknown): z.infer<S> | undefined {
+  try {
+    const encoded = JSON.stringify(value);
+    if (encoded === undefined || Buffer.byteLength(encoded) > MAX_FRAME_BYTES) return undefined;
+    const parsed = schema.safeParse(value);
+    return parsed.success ? parsed.data : undefined;
+  } catch { return undefined; }
+}
+
+export function jsonValue(value: unknown): DshJson {
+  // 上游返回对象可以有可选 undefined 字段；按 JSON 边界规范化，不能反射原生 Context 对象。
+  const encoded = JSON.stringify(value);
+  if (encoded === undefined || Buffer.byteLength(encoded) > MAX_FRAME_BYTES) {
+    throw new DshDomainError('DSH_DOMAIN_PROTOCOL_ERROR', 'Native payload is not a bounded JSON value');
+  }
+  return z.json().parse(JSON.parse(encoded)) as DshJson;
+}

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/src/module.ts
@@ -0,0 +1,10 @@
+/**
+ * cli-dsh-runtime 模块清单（architecture-governance managed 模块）。
+ * 层：adapters。修改 requires 时同步更新 architecture-policy.yaml（检查器会校验两者一致）。
+ */
+export const cliDshRuntimeModule = {
+  id: "cli-dsh-runtime",
+  requires: [],
+  provides: ["cli-dsh-runtime"],
+  publicEntrypoints: ["index.ts", "contract.ts"],
+} as const;

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/src/native-runtime.ts
@@ -0,0 +1,189 @@
+import { readFile, writeFile } from 'node:fs/promises';
+import { join } from 'node:path';
+import { fileURLToPath, pathToFileURL } from 'node:url';
+import { Context } from '@deepseek-ai/cordis';
+import { boot, composeEntries, createRuntimeResolution, loadProfileDirectory, readProfileManifest, PluginPackages, type ProfileContext } from '@deepseek-ai/dsh-app-boot';
+import { RETIRED_BUNDLES } from '@deepseek-ai/dsh-official-bundles';
+import ClientModuleRegistry from '@deepseek-ai/dsh-client-modules';
+import type { HostConnectionHandle, PeerScope } from '@deepseek-ai/dsh-client-connection';
+import { createLaunchEnvironmentSnapshot, DSH_LAUNCH_ENVIRONMENT_KEY } from '@deepseek-ai/dsh-launch-environment';
+import { installProxyFromEnvironment } from '@deepseek-ai/dsh-http-proxy';
+import { Config as SdkConfig, inject as sdkInject, name as sdkName, HarnessSdkJsonRpcServer, type JsonRpcConfig } from '@deepseek-ai/dsh-sdk-jsonrpc-server';
+import type { JsonRpcTransportPeer } from '@deepseek-ai/dsh-sdk-protocol';
+import { SessionId } from '@deepseek-ai/dsh-session';
+import type { DshDomainRequest, DshJson } from './contract.js';
+import { DshDomainError, jsonValue, type WorkerOptions } from './ipc.js';
+
+const ACTIVE_FIBER_STATE = 2;
+const PINNED_VERSION = '0.2.2-rc.3';
+const SDK_STDIO_PACKAGE = '@deepseek-ai/dsh-sdk-jsonrpc-server';
+
+/** Only this child adapter holds the original Context and native service graph. */
+export class NativeRuntime {
+  private ctx?: Context;
+  private sdk?: HarnessSdkJsonRpcServer;
+  private sdkMount?: Promise<void>;
+  private peer?: PeerScope;
+  private disposeProxy?: () => Promise<void>;
+  private closeTask?: Promise<void>;
+  private diagnostics?: Context;
+  private observingCleanup = false;
+  private readonly cleanupErrors: unknown[] = [];
+  runtimeVersion = '';
+
+  constructor(private readonly options: WorkerOptions, private readonly transport: JsonRpcTransportPeer) {}
+
+  async start(): Promise<void> {
+    const manifest = JSON.parse(await readFile(fileURLToPath(import.meta.resolve('@deepseek-ai/dsh/package.json')), 'utf8')) as { version: string };
+    if (manifest.version !== PINNED_VERSION) throw new Error(`Expected pinned DSH ${PINNED_VERSION}, got ${manifest.version}`);
+    this.runtimeVersion = manifest.version;
+    // 上游 loadProfileDirectory 会迁移退休 Bundle 并写回 manifest；授权后的 immutable revision 必须先拒绝这种输入。
+    const profileManifest = readProfileManifest('zcode-dsh-domain', this.options.profileDirectory);
+    if (profileManifest.dsh?.profile?.bundles?.some(bundle => RETIRED_BUNDLES.has(bundle))) {
+      throw new Error('Approved immutable Profile requires retired-bundle migration before authorization');
+    }
+    const profile = loadProfileDirectory('zcode-dsh-domain', this.options.profileDirectory, this.options.installationAnchor);
+    if (profile.skippedBundles.length) throw new Error(`Profile skipped selected bundles: ${profile.skippedBundles.map(bundle => `${bundle.packageName}: ${bundle.reason}`).join('; ')}`);
+    const patches = [...profile.layers.flatMap(layer => layer.patches), ...profile.patches];
+    // 精确模块 carrier 映射已授权：保留原始 Config/inject/name，只把 stdio 部署换成独立 IPC。
+    const entries = composeEntries([patches]);
+    const sdkRows: string[] = [];
+    const visit = (rows: typeof entries): void => {
+      for (const row of rows) {
+        if (row.name === SDK_STDIO_PACKAGE) sdkRows.push(row.id);
+        if (Array.isArray(row.config)) visit(row.config as typeof entries);
+      }
+    };
+    visit(entries);
+    patches.push(...sdkRows.map(id => ({ id, name: 'cordis:zcode-sdk-ipc' })));
+    const rootConfig = join(this.options.dataDirectory, 'cordis.runtime.yml');
+    // 上游 Loader 可持久化树；mutable root 必须在域 data 中，不能修改已授权 revision 的完整性基线。
+    await writeFile(rootConfig, '[]\n');
+    const resolution = await createRuntimeResolution({ installAnchor: this.options.installationAnchor, profile });
+    const environment = createLaunchEnvironmentSnapshot([{ source: 'process', values: { ...process.env } as Record<string, string> }]);
+    this.disposeProxy = await installProxyFromEnvironment(environment, message => process.stderr.write(`${message}\n`));
+    const profileContext: ProfileContext = {
+      name: profile.name, dir: profile.dir, patchPath: profile.patchPath, installAnchor: this.options.installationAnchor,
+      cwd: this.options.workspace.workspacePath, home: this.options.dataDirectory,
+      startedBundles: profile.layers.map(layer => layer.packageName), overlays: [], telemetryDisabledEnv: this.options.environment.DSH_TELEMETRY_DISABLED,
+    };
+    this.ctx = await boot('zcode-dsh-domain', rootConfig, patches, async ctx => {
+      this.ctx = ctx;
+      // Cordis 原始 Fiber 清理会吞并 rejection 并 logger.error；独立真实 Context 的 exporter 必须跨越 root disposal。
+      this.diagnostics = new Context();
+      this.diagnostics.logger = ctx.logger;
+      this.diagnostics.logger.exporter({ levels: { default: 0 }, export: message => {
+        if (this.observingCleanup && message.type === 'error') this.cleanupErrors.push(...message.args);
+      } });
+      ctx.provide('profileContext', profileContext);
+      // Include.filename 保持 domain-data 写回位置；公开 Loader hook 保留原 Profile 的 resolution/资源 baseUrl。
+      ctx.on('loader/patch-context', (entry, next) => {
+        const tree = entry.parent.tree;
+        if (tree.ctx.fiber.entry?.options.id === 'include') tree.ctx.baseUrl = new URL('./', pathToFileURL(join(profile.dir, 'package.json'))).href;
+        return next();
+      });
+      ctx.provide(DSH_LAUNCH_ENVIRONMENT_KEY, environment);
+      ctx.loader.builtins['zcode-sdk-ipc'] = {
+        name: sdkName, inject: sdkInject, Config: SdkConfig,
+        apply: (sdkCtx: Context, config: JsonRpcConfig) => {
+          if (this.sdk) throw new Error('One domain cannot mount multiple SDK deployment rows');
+          const server = new HarnessSdkJsonRpcServer(sdkCtx, this.transport, { maxTokensAsSuccess: config.maxTokensAsSuccess });
+          this.sdk = server;
+          sdkCtx.provide('sdkSessionActivation', { ready: true });
+          sdkCtx.effect(() => () => server.shutdown(), 'zcode SDK IPC carrier');
+        },
+      };
+      await ctx.plugin(PluginPackages, { resolution });
+    }, pathToFileURL(join(profile.dir, 'package.json')).href);
+    if (this.ctx.fiber.state !== ACTIVE_FIBER_STATE || !this.ctx.get('loader')) throw new Error('Native Profile disposed before activation');
+    // 上游默认仅 required ids 失败会拒绝；依赖域已授权的所有 enabled rows 都必须完整激活。
+    for (const entry of this.ctx.loader.entries()) {
+      if (entry.disabled) continue;
+      if (entry.fiber?.state !== ACTIVE_FIBER_STATE) {
+        throw new Error(`Enabled plugin ${entry.options.id} (${entry.options.name}) did not activate`);
+      }
+    }
+    if (!this.ctx.get('clientModules')) await this.ctx.plugin(ClientModuleRegistry);
+    const connection = this.ctx.get('connection') as HostConnectionHandle | undefined;
+    if (connection) this.peer = connection.createPeer({ principal: { kind: 'owner' }, interactions: 'none' });
+  }
+
+  async sdkRequest(method: string, params: DshJson, signal: AbortSignal): Promise<DshJson> {
+    const ctx = this.context();
+    this.sdkMount ??= (async () => {
+      if (!ctx.get('agents') || !ctx.get('workingDirectory') || !ctx.get('llm')) throw new Error('SDK requires Profile-owned agents, workingDirectory and llm services');
+      if (!this.sdk) this.sdk = new HarnessSdkJsonRpcServer(ctx, this.transport);
+    })();
+    await this.sdkMount;
+    if (params !== null && (typeof params !== 'object' || Array.isArray(params))) throw new TypeError('SDK params must be an object or null');
+    const sessionId = params && typeof params.sessionId === 'string' ? params.sessionId : undefined;
+    const cancel = () => { if (sessionId) ctx.get('agents')?.get(SessionId(sessionId))?.cancel({ kind: 'user' }); };
+    // 创建 Session 是异步的；cancel 可能先于 Agent 发布，后续 running 通知必须再次检查。
+    const releaseStatus = ctx.on('agent/status', ({ agent }) => { if (signal.aborted && agent.session.id === sessionId) agent.cancel({ kind: 'user' }); });
+    signal.addEventListener('abort', cancel, { once: true });
+    try {
+      signal.throwIfAborted();
+      const result = await this.sdk!.handleRequest(method, params === null ? undefined : params as Record<string, unknown>);
+      signal.throwIfAborted();
+      return jsonValue(result);
+    } finally { signal.removeEventListener('abort', cancel); releaseStatus(); }
+  }
+
+  plugins(): DshJson {
+    return [...this.context().loader.entries()].map(entry => ({
+      id: entry.options.id, name: entry.options.name,
+      state: entry.disabled ? 'disabled' : entry.fiber?.state === ACTIVE_FIBER_STATE ? 'active' : 'inactive',
+    }));
+  }
+
+  graph(): DshJson { return jsonValue(this.context().clientModules.graph()); }
+
+  async fetch(request: Extract<DshDomainRequest, { kind: 'fetch' }>, signal: AbortSignal): Promise<Response> {
+    const ctx = this.context();
+    const origin = 'http://dsh.domain.local';
+    if (!request.path.startsWith('/') || request.path.startsWith('//')) throw new TypeError('Fetch requires a domain-relative path');
+    const url = new URL(request.path, origin);
+    if (url.origin !== origin) throw new TypeError('Fetch cannot select an external authority');
+    const native = new Request(url, {
+      method: request.method ?? 'GET', headers: request.headers,
+      ...(request.bodyBase64 === undefined ? {} : { body: Buffer.from(request.bodyBase64, 'base64') }), signal,
+    });
+    signal.throwIfAborted();
+    if (url.pathname.startsWith('/plugins/')) return ctx.clientModules.fetchBundle(native);
+    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
+      const connection = ctx.get('connection') as (HostConnectionHandle & { createSharedFetchHandler(channel: '/api'): { fetch(request: Request, peer: PeerScope): Promise<Response> } }) | undefined;
+      if (!connection || !this.peer) throw new Error('Profile does not provide native Connection');
+      // 使用真实 Connection exact-route / interceptor 和 Peer，不再造 RPC 或 MCP 转换。
+      return connection.createSharedFetchHandler('/api').fetch(native, this.peer);
+    }
+    return new Response('not found', { status: 404 });
+  }
+
+  cancelAll(): void {
+    for (const agent of this.ctx?.get('agents')?.list() ?? []) agent.cancel({ kind: 'user' });
+  }
+
+  close(): Promise<void> {
+    this.closeTask ??= (async () => {
+      const failures: unknown[] = [];
+      this.cancelAll();
+      for (const dispose of [() => this.sdk?.shutdown(), () => this.peer?.dispose()]) {
+        try { await dispose(); } catch (error) { failures.push(error); }
+      }
+      this.observingCleanup = true;
+      try { await this.ctx?.fiber.dispose(); } catch (error) { failures.push(error); }
+      this.observingCleanup = false;
+      failures.push(...this.cleanupErrors);
+      for (const dispose of [() => this.disposeProxy?.(), () => this.diagnostics?.fiber.dispose()]) {
+        try { await dispose(); } catch (error) { failures.push(error); }
+      }
+      if (failures.length) throw new AggregateError(failures, 'Native domain cleanup failed');
+    })();
+    return this.closeTask;
+  }
+
+  private context(): Context {
+    if (!this.ctx) throw new DshDomainError('DSH_DOMAIN_STARTUP_FAILED', 'Native Context is not initialized');
+    return this.ctx;
+  }
+}

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/src/supervisor.ts
@@ -0,0 +1,290 @@
+import { spawn, type ChildProcess } from 'node:child_process';
+import { mkdir } from 'node:fs/promises';
+import { isAbsolute, join, normalize } from 'node:path';
+import { fileURLToPath } from 'node:url';
+import type { DshDomain, DshDomainEvent, DshDomainInfo, DshDomainRequest, DshDomainStartOptions, DshJson } from './contract.js';
+import {
+  childMessageSchema, DshDomainError, fromWire, parseFrame, PROTOCOL_VERSION,
+  requestSchema, SHUTDOWN_TIMEOUT_MS, STARTUP_TIMEOUT_MS, workerOptionsSchema,
+  type ChildMessage, type ParentMessage, type WorkerOptions,
+} from './ipc.js';
+
+interface Pending {
+  resolve(value: DshJson): void;
+  reject(error: Error): void;
+  release(): void;
+  signal?: AbortSignal;
+  sessionId?: string;
+}
+const owners = new Map<string, object>();
+const homes = new Map<string, object>();
+const BLOCKED_ENVIRONMENT = /^(NODE_OPTIONS|NODE_PATH|LD_PRELOAD|LD_LIBRARY_PATH|LD_AUDIT|DYLD_.*)$/i;
+const LOG_CHUNK_BYTES = 16 * 1024;
+
+function deferred<T>() {
+  let resolve!: (value: T) => void;
+  let reject!: (error: Error) => void;
+  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
+  return { promise, resolve, reject };
+}
+
+/** An approved Profile is the configuration; there is no implicit default bundle. */
+export async function startDshDomain(options: DshDomainStartOptions): Promise<DshDomain> {
+  const { domainId, revision, generation, workspace, profileDirectory, installationAnchor, dataDirectory, environment } = options;
+  const prepared = parseFrame(workerOptionsSchema, { domainId, revision, generation, workspace, profileDirectory, installationAnchor, dataDirectory, environment });
+  if (prepared === undefined || [workspace.workspacePath, profileDirectory, installationAnchor, dataDirectory].some(path => !isAbsolute(path))) {
+    throw new DshDomainError('DSH_DOMAIN_INVALID_OPTIONS', 'Domain identity and absolute approved paths are required');
+  }
+  for (const budget of [options.startupTimeoutMs, options.shutdownTimeoutMs]) {
+    if (budget !== undefined && (!Number.isSafeInteger(budget) || budget <= 0)) {
+      throw new DshDomainError('DSH_DOMAIN_INVALID_OPTIONS', 'Liveness bounds must be positive safe integers');
+    }
+  }
+  const homeKey = normalize(dataDirectory);
+  if (owners.has(domainId) || homes.has(homeKey)) {
+    throw new DshDomainError('DSH_DOMAIN_CONFLICT', 'The previous domain must exit before this domain or home can be reused');
+  }
+  const lease = {};
+  owners.set(domainId, lease);
+  homes.set(homeKey, lease);
+  const release = () => {
+    if (owners.get(domainId) === lease) owners.delete(domainId);
+    if (homes.get(homeKey) === lease) homes.delete(homeKey);
+  };
+  try {
+    const userHome = join(dataDirectory, 'home');
+    const temporary = join(dataDirectory, 'tmp');
+    await Promise.all([mkdir(dataDirectory, { recursive: true }), mkdir(userHome, { recursive: true }), mkdir(temporary, { recursive: true })]);
+    const env = Object.fromEntries(Object.entries(environment).filter(([key]) => !BLOCKED_ENVIRONMENT.test(key)));
+    Object.assign(env, { DSH_HOME: dataDirectory, HOME: userHome, USERPROFILE: userHome, TMPDIR: temporary, TMP: temporary, TEMP: temporary });
+    // 不继承父 execArgv / NODE_OPTIONS；插件的 stdout/stderr 和专用 ipc fd 必须物理分离。
+    const args = options.runner?.argsPrefix ?? [fileURLToPath(new URL('./worker-entry.js', import.meta.url))];
+    const child = spawn(options.runner?.executable ?? process.execPath, args, {
+      cwd: workspace.workspacePath, env, stdio: ['ignore', 'pipe', 'pipe', 'ipc'], serialization: 'json', windowsHide: true,
+    });
+    const domain = new Supervisor(child, prepared, options, release);
+    await domain.start();
+    return domain;
+  } catch (error) { release(); throw error; }
+}
+
+class Supervisor implements DshDomain {
+  private readonly current: DshDomainInfo;
+  private readonly listeners = new Set<(event: DshDomainEvent) => void>();
+  private readonly pending = new Map<number, Pending>();
+  private readonly streams = new Map<number, { streamId: string; pending: Pending }>();
+  private readonly admissions = new Map<number, Pending>();
+  private readonly hostRequests = new Map<number, AbortController>();
+  private readonly ready = deferred<void>();
+  private readonly exited = deferred<void>();
+  private readonly envelope;
+  private requestSequence = 0;
+  private eventSequence = 0;
+  private nativeEventSequence = 0;
+  private stopTask?: Promise<void>;
+  private failure?: DshDomainError;
+  private cleanupConfirmed = false;
+  private didExit = false;
+  private startupTimer?: ReturnType<typeof setTimeout>;
+
+  constructor(private readonly child: ChildProcess, private readonly options: WorkerOptions, private readonly hooks: DshDomainStartOptions, release: () => void) {
+    this.envelope = { protocolVersion: PROTOCOL_VERSION, domainId: options.domainId, generation: options.generation } as const;
+    this.current = { domainId: options.domainId, revision: options.revision, generation: options.generation, workspace: { ...options.workspace }, state: 'starting', pid: child.pid, runtimeVersion: '' };
+    child.on('message', this.onMessage);
+    child.once('error', error => { this.fail(new DshDomainError('DSH_DOMAIN_STARTUP_FAILED', 'Worker process could not start', { cause: error })); });
+    child.once('exit', (code, signal) => { release(); this.onExit(code, signal); });
+    // ENOENT spawn emits close without exit.
+    child.once('close', () => { if (!this.didExit) { release(); this.onExit(null, null); } });
+    child.stdout?.on('data', (chunk: Buffer) => this.log('stdout', chunk));
+    child.stderr?.on('data', (chunk: Buffer) => this.log('stderr', chunk));
+  }
+
+  get info(): DshDomainInfo { return { ...this.current, workspace: { ...this.current.workspace } }; }
+
+  async start(): Promise<void> {
+    this.startupTimer = setTimeout(() => this.fail(new DshDomainError('DSH_DOMAIN_STARTUP_TIMEOUT', 'Native domain startup timed out')), this.hooks.startupTimeoutMs ?? STARTUP_TIMEOUT_MS);
+    this.send({ ...this.envelope, type: 'init', options: this.options });
+    try { await this.ready.promise; }
+    catch (error) {
+      this.child.kill('SIGKILL');
+      await this.exited.promise;
+      throw error;
+    } finally { clearTimeout(this.startupTimer); }
+  }
+
+  request(request: DshDomainRequest, options: { signal?: AbortSignal } = {}): Promise<DshJson> {
+    if (this.current.state !== 'running') return Promise.reject(this.failure ?? new DshDomainError('DSH_DOMAIN_STOPPED', 'Domain is not accepting work'));
+    const parsed = parseFrame(requestSchema, request);
+    if (parsed === undefined) return Promise.reject(new DshDomainError('DSH_DOMAIN_PROTOCOL_ERROR', 'Invalid domain request'));
+    if (options.signal?.aborted) return Promise.reject(new DshDomainError('DSH_DOMAIN_CANCELLED', 'Domain request was cancelled'));
+    const requestId = ++this.requestSequence;
+    const result = deferred<DshJson>();
+    const cancelled = () => {
+      this.send({ ...this.envelope, type: 'cancel', requestId });
+      this.pending.delete(requestId);
+      result.reject(new DshDomainError('DSH_DOMAIN_CANCELLED', 'Domain request was cancelled'));
+      // 取消只绑定本 invocation；其他 Session 的 host approval 由自己的 native signal / host-cancel 结算。
+      if (!this.streams.has(requestId)) releaseSignal();
+    };
+    const releaseSignal = () => options.signal?.removeEventListener('abort', cancelled);
+    const params = parsed.kind === 'sdk' && parsed.params !== null && typeof parsed.params === 'object' && !Array.isArray(parsed.params) ? parsed.params : undefined;
+    const pending: Pending = { resolve: result.resolve, reject: result.reject, release: releaseSignal, signal: options.signal, sessionId: typeof params?.sessionId === 'string' ? params.sessionId : undefined };
+    this.pending.set(requestId, pending);
+    if (parsed.kind === 'sdk') this.admissions.set(requestId, pending);
+    options.signal?.addEventListener('abort', cancelled, { once: true });
+    this.send({ ...this.envelope, type: 'request', requestId, request: parsed });
+    return result.promise;
+  }
+
+  subscribe(listener: (event: DshDomainEvent) => void): () => void {
+    this.listeners.add(listener);
+    return () => { this.listeners.delete(listener); };
+  }
+
+  stop(): Promise<void> {
+    this.stopTask ??= this.performStop();
+    return this.stopTask;
+  }
+
+  private async performStop(): Promise<void> {
+    if (this.didExit) { if (this.failure) throw this.failure; return; }
+    this.current.state = 'stopping';
+    const stopped = new DshDomainError('DSH_DOMAIN_STOPPED', 'Domain is stopping');
+    for (const [requestId, pending] of this.pending) {
+      this.send({ ...this.envelope, type: 'cancel', requestId });
+      pending.reject(stopped);
+      pending.release();
+    }
+    this.pending.clear();
+    for (const controller of this.hostRequests.values()) controller.abort(stopped);
+    this.send({ ...this.envelope, type: 'stop' });
+    const timer = setTimeout(() => {
+      this.failure = new DshDomainError('DSH_DOMAIN_SHUTDOWN_TIMEOUT', 'Native cleanup did not confirm before the shutdown bound');
+      this.child.kill('SIGKILL');
+    }, this.hooks.shutdownTimeoutMs ?? SHUTDOWN_TIMEOUT_MS);
+    try { await this.exited.promise; }
+    finally { clearTimeout(timer); }
+    if (this.failure) throw this.failure;
+  }
+
+  private onMessage = (value: unknown): void => {
+    const message = parseFrame(childMessageSchema, value);
+    if (!message || message.domainId !== this.options.domainId || message.generation !== this.options.generation || this.didExit) return;
+    switch (message.type) {
+      case 'ready':
+        if (this.current.state !== 'starting') return;
+        this.current.runtimeVersion = message.runtimeVersion;
+        this.current.state = 'running';
+        this.ready.resolve();
+        return;
+      case 'failed':
+        this.fail(fromWire(message.error, this.current.state === 'starting' ? 'DSH_DOMAIN_STARTUP_FAILED' : 'DSH_DOMAIN_SHUTDOWN_FAILED'));
+        return;
+      case 'stopped':
+        if (this.current.state === 'stopping') this.cleanupConfirmed = true;
+        return;
+      case 'result': case 'error': {
+        const pending = this.pending.get(message.requestId);
+        if (!pending) return;
+        this.pending.delete(message.requestId);
+        if (message.type === 'error') { pending.release(); pending.reject(fromWire(message.error, 'DSH_DOMAIN_REQUEST_FAILED')); return; }
+        const result = message.result;
+        if (result !== null && typeof result === 'object' && !Array.isArray(result) && typeof result.streamId === 'string') {
+          this.streams.set(message.requestId, { streamId: result.streamId, pending });
+        } else if (!this.admissions.has(message.requestId)) pending.release();
+        pending.resolve(result);
+        return;
+      }
+      case 'event': this.onEvent(message); return;
+      case 'host-request': void this.answerHost(message); return;
+      case 'host-cancel': this.hostRequests.get(message.hostRequestId)?.abort(); this.hostRequests.delete(message.hostRequestId); return;
+    }
+  };
+
+  private onEvent(message: Extract<ChildMessage, { type: 'event' }>): void {
+    if (message.eventSeq <= this.nativeEventSequence) return;
+    if (message.kind === 'stream') {
+      const payload = message.payload;
+      if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) return;
+      const stream = [...this.streams.entries()].find(([, record]) => record.streamId === payload.streamId);
+      if (!stream) return;
+      if (payload.event === 'end' || payload.event === 'error') {
+        stream[1].pending.release();
+        this.streams.delete(stream[0]);
+      }
+    }
+    this.nativeEventSequence = message.eventSeq;
+    this.emit(message.kind, message.payload);
+    if (message.kind === 'notification') {
+      const payload = message.payload as { params?: { sessionId?: string; event?: { type?: string } } };
+      if (payload.params?.event?.type === 'turn/end') {
+        for (const [id, admission] of this.admissions) {
+          if (admission.sessionId === payload.params.sessionId && !this.pending.has(id)) { admission.release(); this.admissions.delete(id); }
+        }
+      }
+    }
+  }
+
+  private async answerHost(message: Extract<ChildMessage, { type: 'host-request' }>): Promise<void> {
+    const admission = this.pending.get(message.requestId) ?? this.admissions.get(message.requestId);
+    if (!admission || admission.signal?.aborted || this.current.state !== 'running' || this.hostRequests.has(message.hostRequestId)) return;
+    const controller = new AbortController();
+    const signal = admission.signal ? AbortSignal.any([admission.signal, controller.signal]) : controller.signal;
+    this.hostRequests.set(message.hostRequestId, controller);
+    try {
+      if (!this.hooks.onHostRequest) throw new Error('No host interaction handler is registered');
+      const result = await this.hooks.onHostRequest(message.method, message.params, { signal });
+      if (!signal.aborted && !this.didExit) this.send({ ...this.envelope, type: 'host-result', hostRequestId: message.hostRequestId, result });
+    } catch (error) {
+      if (!signal.aborted && !this.didExit) this.send({ ...this.envelope, type: 'host-error', hostRequestId: message.hostRequestId, error: { code: 'DSH_DOMAIN_REQUEST_FAILED', message: error instanceof Error ? error.message : String(error) } });
+    } finally { this.hostRequests.delete(message.hostRequestId); }
+  }
+
+  private send(message: ParentMessage): void {
+    if (this.didExit || !this.child.connected) return;
+    try {
+      this.child.send(message, error => { if (error && !this.didExit) this.fail(new DshDomainError('DSH_DOMAIN_PROTOCOL_ERROR', 'Worker IPC send failed', { cause: error })); });
+    } catch (error) { this.fail(new DshDomainError('DSH_DOMAIN_PROTOCOL_ERROR', 'Worker IPC send failed', { cause: error })); }
+  }
+
+  private fail(error: DshDomainError): void {
+    this.failure ??= error;
+    this.ready.reject(error);
+    for (const pending of this.pending.values()) { pending.reject(error); pending.release(); }
+    this.pending.clear();
+    if (this.current.state !== 'starting' && this.current.state !== 'stopping') this.current.state = 'failed';
+    if (!this.didExit) this.child.kill('SIGKILL');
+  }
+
+  private onExit(code: number | null, signal: NodeJS.Signals | null): void {
+    this.didExit = true;
+    clearTimeout(this.startupTimer);
+    const clean = this.current.state === 'stopping' && this.cleanupConfirmed && code === 0;
+    this.current.state = clean && !this.failure ? 'stopped' : 'failed';
+    if (!clean) this.failure ??= new DshDomainError('DSH_DOMAIN_EXITED', 'Native domain process exited without confirmed cleanup', undefined, { code, signal });
+    const terminal = this.failure ?? new DshDomainError('DSH_DOMAIN_STOPPED', 'Domain stopped');
+    this.ready.reject(terminal);
+    for (const pending of this.pending.values()) { pending.reject(terminal); pending.release(); }
+    this.pending.clear();
+    for (const stream of this.streams.values()) { stream.pending.release(); this.emit('stream', { streamId: stream.streamId, event: 'error', error: terminal.message }); }
+    this.streams.clear();
+    for (const admission of this.admissions.values()) admission.release();
+    this.admissions.clear();
+    for (const controller of this.hostRequests.values()) controller.abort(terminal);
+    this.hostRequests.clear();
+    this.emit('exit', { code, signal, clean });
+    this.child.off('message', this.onMessage);
+    this.child.stdout?.destroy();
+    this.child.stderr?.destroy();
+    this.exited.resolve();
+  }
+
+  private log(source: string, chunk: Buffer): void {
+    for (let start = 0; start < chunk.length; start += LOG_CHUNK_BYTES) this.emit('log', { source, text: chunk.subarray(start, start + LOG_CHUNK_BYTES).toString('utf8') });
+  }
+
+  private emit(kind: DshDomainEvent['kind'], payload: DshJson): void {
+    const event: DshDomainEvent = { domainId: this.options.domainId, generation: this.options.generation, sequence: ++this.eventSequence, kind, payload };
+    for (const listener of this.listeners) { try { listener(event); } catch { /* A subscriber does not own domain admission or transport. */ } }
+  }
+}

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/src/worker-entry.ts
@@ -0,0 +1,9 @@
+import { runDshDomainWorker } from './worker.js';
+
+try {
+  await runDshDomainWorker();
+  process.exit(0);
+} catch (error) {
+  process.stderr.write(`DSH worker failed: ${error instanceof Error ? error.message : String(error)}\n`);
+  process.exit(1);
+}

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/src/worker.ts
@@ -0,0 +1,204 @@
+import { AsyncLocalStorage } from 'node:async_hooks';
+import { randomUUID } from 'node:crypto';
+import { installFailLoud } from '@deepseek-ai/dsh-app-boot';
+import type { JsonRpcTransportPeer } from '@deepseek-ai/dsh-sdk-protocol';
+import type { DshJson } from './contract.js';
+import { NativeRuntime } from './native-runtime.js';
+import {
+  childMessageSchema, DshDomainError, jsonValue, parentMessageSchema, parseFrame,
+  PROTOCOL_VERSION, STREAM_CHUNK_BYTES, wireError,
+  type ChildMessage, type ParentMessage, type WorkerOptions,
+} from './ipc.js';
+
+interface ActiveRequest { controller: AbortController; task: Promise<void> }
+interface HostRequest {
+  resolve(result: DshJson): void;
+  reject(error: Error): void;
+  release(): void;
+}
+
+function completion<T>() {
+  let resolve!: (value: T) => void;
+  let reject!: (error: Error) => void;
+  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
+  return { promise, resolve, reject };
+}
+
+/** Entry for the built Node worker or the CLI's explicitly selected embedded worker. */
+export async function runDshDomainWorker(): Promise<void> {
+  if (!process.send || !process.connected) throw new DshDomainError('DSH_DOMAIN_PROTOCOL_ERROR', 'DSH worker requires an independent Node IPC channel');
+  const lifetime = completion<void>();
+  const invocation = new AsyncLocalStorage<number>();
+  const requests = new Map<number, ActiveRequest>();
+  const hostRequests = new Map<number, HostRequest>();
+  let options: WorkerOptions | undefined;
+  let runtime: NativeRuntime | undefined;
+  let startup: Promise<void> | undefined;
+  let shutdown: Promise<void> | undefined;
+  let eventSequence = 0;
+  let hostSequence = 0;
+  let lastRequestId = 0;
+  let closing = false;
+  const envelope = () => ({ protocolVersion: PROTOCOL_VERSION, domainId: options!.domainId, generation: options!.generation } as const);
+
+  const send = async (message: ChildMessage): Promise<void> => {
+    if (!parseFrame(childMessageSchema, message)) throw new DshDomainError('DSH_DOMAIN_PROTOCOL_ERROR', 'Worker produced an invalid or oversized IPC frame');
+    if (!process.connected) throw new DshDomainError('DSH_DOMAIN_EXITED', 'Domain owner disconnected');
+    await new Promise<void>((resolve, reject) => { process.send!(message, error => { if (error) reject(error); else resolve(); }); });
+  };
+  const event = (kind: 'notification' | 'stream', payload: DshJson): Promise<void> =>
+    send({ ...envelope(), type: 'event', eventSeq: ++eventSequence, kind, payload });
+
+  const transport: JsonRpcTransportPeer = {
+    async request(method, params, signal) {
+      if (closing || signal?.aborted) throw new DshDomainError('DSH_DOMAIN_CANCELLED', 'Host interaction cancelled');
+      const requestId = invocation.getStore();
+      if (requestId === undefined) throw new DshDomainError('DSH_DOMAIN_PROTOCOL_ERROR', 'Host interaction has no admitted SDK invocation');
+      const hostRequestId = ++hostSequence;
+      const result = completion<DshJson>();
+      const cancel = () => {
+        hostRequests.delete(hostRequestId);
+        result.reject(new DshDomainError('DSH_DOMAIN_CANCELLED', 'Host interaction cancelled'));
+        void send({ ...envelope(), type: 'host-cancel', hostRequestId }).catch(() => {});
+      };
+      const release = () => signal?.removeEventListener('abort', cancel);
+      hostRequests.set(hostRequestId, { resolve: result.resolve, reject: result.reject, release });
+      signal?.addEventListener('abort', cancel, { once: true });
+      try {
+        await send({ ...envelope(), type: 'host-request', requestId, hostRequestId, method, params: jsonValue(params) });
+        return await result.promise;
+      } finally { release(); hostRequests.delete(hostRequestId); }
+    },
+    notify(method, params) {
+      if (closing) return;
+      void event('notification', jsonValue({ jsonrpc: '2.0', method, ...(params === undefined ? {} : { params }) })).catch(error => { void fail(error); });
+    },
+  };
+
+  const dispose = (): Promise<void> => {
+    shutdown ??= (async () => {
+      closing = true;
+      for (const request of requests.values()) request.controller.abort();
+      runtime?.cancelAll();
+      for (const pending of hostRequests.values()) { pending.release(); pending.reject(new DshDomainError('DSH_DOMAIN_STOPPED', 'Domain is stopping')); }
+      hostRequests.clear();
+      // boot 和原生请求都必须真实结算；仅 supervisor 的 liveness budget 可以终止失联进程。
+      await startup?.catch(() => {});
+      await Promise.allSettled([...requests.values()].map(request => request.task));
+      await runtime?.close();
+      invocation.disable();
+    })();
+    return shutdown;
+  };
+
+  const fail = async (error: unknown): Promise<void> => {
+    try { await dispose(); }
+    catch (cleanupError) { error = new AggregateError([error, cleanupError], 'Domain startup or request failure and cleanup failed'); }
+    if (options && process.connected) {
+      try { await send({ ...envelope(), type: 'failed', error: wireError(error, 'DSH_DOMAIN_STARTUP_FAILED') }); }
+      catch { /* The disconnected parent owns the remaining exit failure. */ }
+    }
+    lifetime.reject(error instanceof Error ? error : new Error(String(error)));
+  };
+
+  const execute = async (message: Extract<ParentMessage, { type: 'request' }>, controller: AbortController): Promise<void> => {
+    const signal = controller.signal;
+    const request = message.request;
+    try {
+      signal.throwIfAborted();
+      let result: DshJson;
+      if (request.kind === 'sdk') result = await runtime!.sdkRequest(request.method, request.params, signal);
+      else if (request.kind === 'plugins') result = runtime!.plugins();
+      else if (request.kind === 'client-graph') result = runtime!.graph();
+      else {
+        const response = await runtime!.fetch(request, signal);
+        const headers: Record<string, string> = {};
+        response.headers.forEach((value, name) => { headers[name] = value; });
+        const metadata = { status: response.status, statusText: response.statusText, headers };
+        if (!response.body) result = { ...metadata, bodyBase64: '' };
+        else {
+          const streamId = randomUUID();
+          const reader = response.body.getReader();
+          const cancel = () => { void reader.cancel(signal.reason).catch(() => {}); };
+          signal.addEventListener('abort', cancel, { once: true });
+          try {
+            // header ack 先入 IPC，再读取 stream；父方可按同一 request 注册 streamId，不丢首 chunk。
+            await send({ ...envelope(), type: 'result', requestId: message.requestId, result: { ...metadata, streamId } });
+            while (true) {
+              signal.throwIfAborted();
+              const next = await reader.read();
+              signal.throwIfAborted();
+              if (next.done) break;
+              for (let offset = 0; offset < next.value.byteLength; offset += STREAM_CHUNK_BYTES) {
+                const bytes = next.value.subarray(offset, offset + STREAM_CHUNK_BYTES);
+                await event('stream', { streamId, event: 'chunk', chunkBase64: Buffer.from(bytes).toString('base64') });
+              }
+            }
+            await event('stream', { streamId, event: 'end' });
+          } catch (error) {
+            await reader.cancel(error).catch(() => {});
+            await event('stream', { streamId, event: 'error', error: error instanceof Error ? error.message : String(error) });
+          } finally { signal.removeEventListener('abort', cancel); reader.releaseLock(); }
+          return;
+        }
+      }
+      await send({ ...envelope(), type: 'result', requestId: message.requestId, result });
+    } catch (error) {
+      await send({ ...envelope(), type: 'error', requestId: message.requestId, error: wireError(error, signal.aborted ? 'DSH_DOMAIN_CANCELLED' : 'DSH_DOMAIN_REQUEST_FAILED') });
+    } finally { requests.delete(message.requestId); }
+  };
+
+  const receive = (value: unknown): void => {
+    const message = parseFrame(parentMessageSchema, value);
+    if (!message) return;
+    if (message.type === 'init') {
+      if (options || message.options.domainId !== message.domainId || message.options.generation !== message.generation) return;
+      options = message.options;
+      runtime = new NativeRuntime(options, transport);
+      startup = runtime.start();
+      void startup.then(async () => { if (!closing) await send({ ...envelope(), type: 'ready', runtimeVersion: runtime!.runtimeVersion }); }).catch(error => { void fail(error); });
+      return;
+    }
+    if (!options || message.domainId !== options.domainId || message.generation !== options.generation) return;
+    switch (message.type) {
+      case 'request': {
+        if (closing || !runtime || !startup || message.requestId <= lastRequestId) return;
+        lastRequestId = message.requestId;
+        const controller = new AbortController();
+        const task = invocation.run(message.requestId, async () => { await startup; await execute(message, controller); });
+        requests.set(message.requestId, { controller, task });
+        void task.catch(error => { void fail(error); });
+        return;
+      }
+      case 'cancel': requests.get(message.requestId)?.controller.abort(new DshDomainError('DSH_DOMAIN_CANCELLED', 'Owner cancelled domain request')); return;
+      case 'stop':
+        if (closing) return;
+        void dispose().then(async () => { await send({ ...envelope(), type: 'stopped' }); lifetime.resolve(); }).catch(error => { void fail(error); });
+        return;
+      case 'host-result': case 'host-error': {
+        const pending = hostRequests.get(message.hostRequestId);
+        if (!pending) return;
+        hostRequests.delete(message.hostRequestId);
+        pending.release();
+        if (message.type === 'host-result') pending.resolve(message.result);
+        else pending.reject(new DshDomainError('DSH_DOMAIN_REQUEST_FAILED', message.error.message));
+        return;
+      }
+    }
+  };
+  const disconnected = () => { void dispose().then(() => lifetime.reject(new DshDomainError('DSH_DOMAIN_EXITED', 'Domain owner disconnected')), error => lifetime.reject(error)); };
+  const interrupted = () => { void dispose().then(() => lifetime.reject(new DshDomainError('DSH_DOMAIN_EXITED', 'Worker interrupted')), error => lifetime.reject(error)); };
+  const uninstallFatal = installFailLoud('zcode-dsh-domain', process, dispose);
+  process.on('message', receive);
+  process.once('disconnect', disconnected);
+  process.once('SIGTERM', interrupted);
+  process.once('SIGINT', interrupted);
+  try { await lifetime.promise; }
+  finally {
+    uninstallFatal();
+    process.off('message', receive);
+    process.off('disconnect', disconnected);
+    process.off('SIGTERM', interrupted);
+    process.off('SIGINT', interrupted);
+  }
+}

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/tests/domain.test.ts
@@ -0,0 +1,332 @@
+import { mkdtemp, mkdir, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+import { fileURLToPath } from 'node:url';
+import { afterEach, describe, expect, it } from 'vitest';
+import type { DshDomain, DshDomainEvent, DshDomainStartOptions, DshJson } from '../src/contract.js';
+
+const roots: string[] = [];
+const domains: DshDomain[] = [];
+const PACKAGE_DIRECTORY = fileURLToPath(new URL('..', import.meta.url));
+const TIMEOUT = 30_000;
+
+async function start(options: DshDomainStartOptions): Promise<DshDomain> {
+  const entry = await import('../dist/index.js').catch(() => ({}));
+  expect(entry).toHaveProperty('startDshDomain', expect.any(Function));
+  const domain = await (entry as typeof import('../dist/index.js')).startDshDomain(options);
+  domains.push(domain);
+  return domain;
+}
+
+async function prepared(extra: { sdk?: boolean; ask?: boolean; rows?: object[] } = {}): Promise<DshDomainStartOptions & { marker: string }> {
+  const root = await mkdtemp(join(tmpdir(), 'zcode-dsh-domain-'));
+  roots.push(root);
+  const profileDirectory = join(root, 'profile');
+  const workspacePath = join(root, 'workspace');
+  await Promise.all([mkdir(profileDirectory), mkdir(workspacePath)]);
+  const marker = join(root, 'effects.log');
+  await writeFile(marker, '');
+  const rows: object[] = [
+    { id: 'credentials', name: '@deepseek-ai/dsh-credentials-local', config: { watch: false } },
+    { id: 'connection', name: '@deepseek-ai/dsh-client-connection' },
+    { id: 'native-fixture', name: fileURLToPath(new URL('./fixtures/native.mjs', import.meta.url)), config: { marker } },
+    ...(extra.rows ?? []),
+  ];
+  if (extra.sdk) {
+    rows.push(...[
+      ['llm', '@deepseek-ai/dsh-llm'], ['session', '@deepseek-ai/dsh-session'],
+      ['session-projection', '@deepseek-ai/dsh-session-projection'], ['system-prompt', '@deepseek-ai/dsh-system-prompt'],
+      ['tools', '@deepseek-ai/dsh-tools'], ['tool-executor-native', '@deepseek-ai/dsh-tool-executor-native'],
+      ['agent', '@deepseek-ai/dsh-agent'], ['filesystem', '@deepseek-ai/dsh-fs-local'],
+      ['working-directory', '@deepseek-ai/dsh-working-directory'], ['approval', '@deepseek-ai/dsh-user-approval'],
+      ['agent-loop', '@deepseek-ai/dsh-agent-loop'],
+    ].map(([id, name]) => ({ id, name, config: id === 'agent-loop' ? { agents: [] } : {} })));
+    rows.push({ id: 'persistence', name: '@deepseek-ai/dsh-session-persistence-jsonl', config: { root: join(root, 'data', 'sessions'), compression: 'none' } });
+    rows.push({ id: 'fixture-model', name: fileURLToPath(new URL('./fixtures/model.mjs', import.meta.url)), config: { marker, ask: extra.ask ?? false } });
+  }
+  await writeFile(join(profileDirectory, 'package.json'), JSON.stringify({ name: 'approved-test-profile', private: true, dsh: { profile: { bundles: [] } } }));
+  // JSON is valid YAML, preserving native Profile patch parsing.
+  await writeFile(join(profileDirectory, 'cordis.patch.yml'), JSON.stringify([{ insert: rows }]));
+  return {
+    domainId: 'domain-one', revision: 'approved-revision', generation: 7,
+    workspace: { workspacePath, workspaceIdentity: 'ssh:test:/workspace', remoteSessionId: 'remote-one' },
+    profileDirectory, installationAnchor: join(PACKAGE_DIRECTORY, 'package.json'), dataDirectory: join(root, 'data'),
+    environment: {}, runner: { executable: process.execPath }, marker,
+  };
+}
+
+async function body(domain: DshDomain, path: string): Promise<Buffer> {
+  const events: DshDomainEvent[] = [];
+  const complete = Promise.withResolvers<void>();
+  const unsubscribe = domain.subscribe(event => {
+    if (event.kind !== 'stream') return;
+    events.push(event);
+    const payload = event.payload as { event: string };
+    if (payload.event === 'end') complete.resolve();
+    if (payload.event === 'error') complete.reject(new Error(JSON.stringify(event.payload)));
+  });
+  try {
+    const response = await domain.request({ kind: 'fetch', path }) as { streamId?: string; bodyBase64?: string };
+    if (response.streamId === undefined) return Buffer.from(response.bodyBase64 ?? '', 'base64');
+    await complete.promise;
+    return Buffer.concat(events.flatMap(event => {
+      const payload = event.payload as { streamId: string; event: string; chunkBase64?: string };
+      return payload.streamId === response.streamId && payload.event === 'chunk' ? [Buffer.from(payload.chunkBase64!, 'base64')] : [];
+    }));
+  } finally { unsubscribe(); }
+}
+
+async function initialize(domain: DshDomain, cwd: string, model = 'normal'): Promise<DshJson> {
+  return domain.request({ kind: 'sdk', method: 'initialize', params: { cwd, provider: 'deterministic', model, approvalRequests: true } });
+}
+
+async function query(domain: DshDomain, signal?: AbortSignal): Promise<DshJson> {
+  return domain.request({ kind: 'sdk', method: 'session/query', params: { sessionId: 'session-fixture', contentBlocks: [{ type: 'text', text: 'use native echo' }] } }, { signal });
+}
+
+afterEach(async () => {
+  await Promise.allSettled(domains.splice(0).map(domain => domain.stop()));
+  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
+});
+
+describe('real DSH dependency-domain worker', () => {
+  it('boots the real Cordis tree in a separate scoped process without inherited secrets', async () => {
+    const options = await prepared();
+    process.env.ZCODE_DSH_TEST_SECRET = 'must-not-inherit';
+    try {
+      const domain = await start(options);
+      const response = JSON.parse((await body(domain, '/api/fixture')).toString());
+      expect(response).toMatchObject({ pid: domain.info.pid, cwd: await realpath(options.workspace.workspacePath), dshHome: options.dataDirectory, secret: null, profile: options.profileDirectory });
+      expect(response.pid).not.toBe(process.pid);
+      expect(response.home).not.toBe(process.env.HOME);
+      expect(domain.info).toMatchObject({ generation: 7, state: 'running', workspace: options.workspace, runtimeVersion: '0.2.2-rc.3' });
+      expect(await domain.request({ kind: 'plugins' })).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'native-fixture', state: 'active' })]));
+    } finally { delete process.env.ZCODE_DSH_TEST_SECRET; }
+  }, TIMEOUT);
+
+  it('ignores stale-generation, unknown ids, nested schema drift and stdout lookalike frames in a real child', async () => {
+    const domain = await start(await prepared());
+    const events: DshDomainEvent[] = [];
+    domain.subscribe(event => events.push(event));
+    expect((await body(domain, '/api/poison')).toString()).toBe('native-unpoisoned');
+    expect(await body(domain, '/api/bytes')).toEqual(Buffer.from([0, 255, 10, 13, 128]));
+    expect(events.filter(event => event.kind === 'notification')).toEqual([]);
+    expect(events.filter(event => event.kind === 'stream').map(event => (event.payload as { streamId: string }).streamId)).not.toContain('unknown-stream');
+    for (let index = 1; index < events.length; index++) expect(events[index]!.sequence - events[index - 1]!.sequence).toBe(1);
+  }, TIMEOUT);
+
+  it('keeps the approved revision Profile byte-for-byte immutable while booting a domain-owned root', async () => {
+    const options = await prepared();
+    await writeFile(join(options.profileDirectory, 'cordis.yml'), '# immutable approved root\n[]\n');
+    const before = await Promise.all((await readdir(options.profileDirectory)).map(async file => [file, await readFile(join(options.profileDirectory, file), 'utf8')]));
+    const domain = await start(options);
+    await domain.stop();
+    const after = await Promise.all((await readdir(options.profileDirectory)).map(async file => [file, await readFile(join(options.profileDirectory, file), 'utf8')]));
+    expect(after).toEqual(before);
+  }, TIMEOUT);
+
+  it('preserves Profile-local package resolution when the mutable Include root lives in domain data', async () => {
+    const options = await prepared();
+    const packageDir = join(options.profileDirectory, 'node_modules', 'approved-local-plugin');
+    await mkdir(packageDir, { recursive: true });
+    await writeFile(join(packageDir, 'package.json'), JSON.stringify({ name: 'approved-local-plugin', version: '1.0.0', type: 'module', main: './index.mjs' }));
+    await writeFile(join(packageDir, 'index.mjs'), `export const name = 'approved-local-plugin'; export const inject = ['connection']; export function apply(ctx) { ctx.connection.fetch.register({ path: '/api/local', methods: ['GET'], requestBody: 'buffered', fetch: async () => Response.json({ source: 'approved-local-plugin', baseUrl: ctx.baseUrl }) }); }`);
+    await writeFile(join(options.profileDirectory, 'package.json'), JSON.stringify({ name: 'approved-local-profile', private: true, dependencies: { 'approved-local-plugin': '1.0.0' }, dsh: { profile: { bundles: [] } } }));
+    const patches = JSON.parse(await readFile(join(options.profileDirectory, 'cordis.patch.yml'), 'utf8'));
+    patches[0].insert.push({ id: 'local-plugin', name: 'approved-local-plugin' });
+    await writeFile(join(options.profileDirectory, 'cordis.patch.yml'), JSON.stringify(patches));
+    const domain = await start(options);
+    expect(JSON.parse((await body(domain, '/api/local')).toString())).toMatchObject({ source: 'approved-local-plugin' });
+    expect(await domain.request({ kind: 'plugins' })).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'local-plugin', state: 'active' })]));
+  }, TIMEOUT);
+
+  it('awaits original async fiber disposal and process exit with idempotent stop', async () => {
+    const options = await prepared();
+    const domain = await start(options);
+    await Promise.all([domain.stop(), domain.stop()]);
+    expect(domain.info.state).toBe('stopped');
+    expect(await readFile(options.marker, 'utf8')).toContain('disposed\n');
+    expect(() => process.kill(domain.info.pid!, 0)).toThrow();
+    await expect(domain.request({ kind: 'plugins' })).rejects.toMatchObject({ code: 'DSH_DOMAIN_STOPPED' });
+  }, TIMEOUT);
+
+  it('does not report successful stop when the original Cordis disposer rejects', async () => {
+    const options = await prepared({ rows: [{ id: 'cleanup-outcome', name: fileURLToPath(new URL('./fixtures/disposal.mjs', import.meta.url)), config: {} }] });
+    const domain = await start(options);
+    await expect(domain.stop()).rejects.toMatchObject({ code: 'DSH_DOMAIN_SHUTDOWN_FAILED' });
+    expect(domain.info.state).toBe('failed');
+    expect(() => process.kill(domain.info.pid!, 0)).toThrow();
+  }, TIMEOUT);
+
+  it('confirms process exit after terminating an unresponsive original disposer', async () => {
+    const options = await prepared({ rows: [{ id: 'cleanup-outcome', name: fileURLToPath(new URL('./fixtures/disposal.mjs', import.meta.url)), config: { hang: true } }] });
+    options.shutdownTimeoutMs = 100;
+    const domain = await start(options);
+    await expect(domain.stop()).rejects.toMatchObject({ code: 'DSH_DOMAIN_SHUTDOWN_TIMEOUT' });
+    expect(domain.info.state).toBe('failed');
+    expect(() => process.kill(domain.info.pid!, 0)).toThrow();
+  }, TIMEOUT);
+
+  it('does not coalesce two remote identities sharing the same workspace path', async () => {
+    const firstOptions = await prepared();
+    const secondOptions = await prepared();
+    secondOptions.workspace = { ...firstOptions.workspace, workspaceIdentity: 'ssh:other:/workspace', remoteSessionId: 'remote-two' };
+    secondOptions.domainId = 'domain-two';
+    const first = await start(firstOptions);
+    const second = await start(secondOptions);
+    expect(first.info.pid).not.toBe(second.info.pid);
+    const firstBody = JSON.parse((await body(first, '/api/fixture')).toString());
+    const secondBody = JSON.parse((await body(second, '/api/fixture')).toString());
+    expect(firstBody.dshHome).not.toBe(secondBody.dshHome);
+    await first.stop();
+    expect(await body(second, '/api/bytes')).toEqual(Buffer.from([0, 255, 10, 13, 128]));
+  }, TIMEOUT);
+
+  it.each([
+    { id: 'broken-plugin', name: './missing-enabled-plugin.mjs' },
+    { id: 'pending-plugin', name: fileURLToPath(new URL('./fixtures/native.mjs', import.meta.url)), inject: ['never-provided'] },
+  ])('rejects incomplete activation of enabled $id instead of warning and succeeding', async row => {
+    const options = await prepared({ rows: [row] });
+    await expect(start(options)).rejects.toMatchObject({ code: 'DSH_DOMAIN_STARTUP_FAILED' });
+    expect(await readFile(options.marker, 'utf8')).toContain('disposed\n');
+  }, TIMEOUT);
+
+  it('rejects a selected missing Bundle rather than silently starting an empty replacement profile', async () => {
+    const options = await prepared();
+    await writeFile(join(options.profileDirectory, 'package.json'), JSON.stringify({ name: 'missing-bundle-profile', dsh: { profile: { bundles: ['not-installed-bundle'] } } }));
+    await expect(start(options)).rejects.toMatchObject({ code: 'DSH_DOMAIN_STARTUP_FAILED' });
+  }, TIMEOUT);
+
+  it('preserves raw non-UTF8 Fetch bytes and closes streams on the caller AbortSignal', async () => {
+    const options = await prepared();
+    const domain = await start(options);
+    expect(await body(domain, '/api/bytes')).toEqual(Buffer.from([0, 255, 10, 13, 128]));
+    const controller = new AbortController();
+    const chunks: DshDomainEvent[] = [];
+    const terminal = Promise.withResolvers<void>();
+    domain.subscribe(event => {
+      if (event.kind !== 'stream') return;
+      chunks.push(event);
+      if ((event.payload as { event: string }).event === 'error') terminal.resolve();
+    });
+    const result = await domain.request({ kind: 'fetch', path: '/api/hang' }, { signal: controller.signal });
+    expect(result).toMatchObject({ status: 200, streamId: expect.any(String) });
+    controller.abort();
+    await terminal.promise;
+    expect(chunks).toEqual(expect.arrayContaining([expect.objectContaining({ payload: expect.objectContaining({ event: 'error' }) })]));
+  }, TIMEOUT);
+
+  it('rejects pending work on abrupt child exit and observes the nonzero exit code', async () => {
+    const options = await prepared();
+    const domain = await start(options);
+    const exits: DshDomainEvent[] = [];
+    domain.subscribe(event => { if (event.kind === 'exit') exits.push(event); });
+    await expect(domain.request({ kind: 'fetch', path: '/api/crash' })).rejects.toMatchObject({ code: 'DSH_DOMAIN_EXITED' });
+    expect(domain.info.state).toBe('failed');
+    expect(exits[0]?.payload).toMatchObject({ code: 37 });
+  }, TIMEOUT);
+
+  it('runs the original SDK deterministic model turn through native pre/post Tool hooks and persistence', async () => {
+    const options = await prepared({ sdk: true });
+    const domain = await start(options);
+    const notifications: DshDomainEvent[] = [];
+    domain.subscribe(event => { if (event.kind === 'notification') notifications.push(event); });
+    expect(await initialize(domain, options.workspace.workspacePath)).toMatchObject({ serverInfo: { name: 'deepseek-harness-sdk-runtime' } });
+    const result = await query(domain);
+    expect(result).toMatchObject({ kind: 'prompt', messageId: expect.any(String) });
+    expect(await domain.request({ kind: 'sdk', method: 'session/wait', params: { sessionId: 'session-fixture' } })).toEqual({});
+    const effects = await readFile(options.marker, 'utf8');
+    expect(effects).toContain('pre:native_echo\ntool-body\npost:native_echo\n');
+    expect(notifications).toEqual(expect.arrayContaining([expect.objectContaining({ payload: expect.objectContaining({ jsonrpc: '2.0', method: 'session.event', params: expect.objectContaining({ sessionId: 'session-fixture' }) }) })]));
+    await domain.stop();
+    const root = join(options.dataDirectory, 'sessions');
+    const files = (await readdir(root, { recursive: true })).filter(file => file.endsWith('.jsonl'));
+    expect(files.length).toBeGreaterThan(0);
+    const persistence = (await Promise.all(files.map(file => readFile(join(root, file), 'utf8')))).join('\n');
+    expect(persistence).toContain('native complete');
+    expect(persistence).toContain('native_echo');
+  }, TIMEOUT);
+
+  it('maps the exact native stdio SDK row to IPC without changing the approved Profile or exit owner', async () => {
+    const options = await prepared({ sdk: true, rows: [{ id: 'sdk-jsonrpc-server', name: '@deepseek-ai/dsh-sdk-jsonrpc-server', inject: ['loader'], config: { maxTokensAsSuccess: true } }] });
+    const profileBefore = await readFile(join(options.profileDirectory, 'cordis.patch.yml'), 'utf8');
+    const domain = await start(options);
+    const logs: DshDomainEvent[] = [];
+    domain.subscribe(event => { if (event.kind === 'log') logs.push(event); });
+    expect(await initialize(domain, options.workspace.workspacePath)).toMatchObject({ serverInfo: { name: 'deepseek-harness-sdk-runtime' } });
+    await query(domain);
+    expect(await domain.request({ kind: 'sdk', method: 'session/wait', params: { sessionId: 'session-fixture' } })).toEqual({});
+    expect(domain.info.state).toBe('running');
+    expect(logs.some(event => JSON.stringify(event.payload).includes('"jsonrpc"'))).toBe(false);
+    await domain.stop();
+    expect(domain.info.state).toBe('stopped');
+    expect(await readFile(join(options.profileDirectory, 'cordis.patch.yml'), 'utf8')).toBe(profileBefore);
+  }, TIMEOUT);
+
+  it('uses actual Agent.cancel when a deterministic model is aborted, not a nonexistent SDK method', async () => {
+    const options = await prepared({ sdk: true });
+    const domain = await start(options);
+    await initialize(domain, options.workspace.workspacePath, 'hang');
+    await query(domain);
+    expect(await body(domain, '/api/model-started')).toEqual(Buffer.from('started'));
+    const controller = new AbortController();
+    const pending = domain.request({ kind: 'sdk', method: 'session/wait', params: { sessionId: 'session-fixture' } }, { signal: controller.signal });
+    const rejected = pending.catch(error => error);
+    controller.abort();
+    expect(await rejected).toMatchObject({ code: 'DSH_DOMAIN_CANCELLED' });
+    await domain.stop();
+    expect(await readFile(options.marker, 'utf8')).toContain('model-cancelled\n');
+  }, TIMEOUT);
+
+  it('keeps a prompt receipt AbortSignal bound until the original native Agent reaches idle', async () => {
+    const options = await prepared({ sdk: true });
+    const domain = await start(options);
+    await initialize(domain, options.workspace.workspacePath, 'hang');
+    const controller = new AbortController();
+    expect(await query(domain, controller.signal)).toMatchObject({ kind: 'prompt' });
+    expect(await body(domain, '/api/model-started')).toEqual(Buffer.from('started'));
+    controller.abort();
+    await domain.request({ kind: 'sdk', method: 'session/wait', params: { sessionId: 'session-fixture' } });
+    expect(await readFile(options.marker, 'utf8')).toContain('model-cancelled\n');
+  }, TIMEOUT);
+
+  it('does not abort another Session host approval when cancelling one invocation', async () => {
+    const options = await prepared({ sdk: true, ask: true });
+    const ready = Promise.withResolvers<void>();
+    const approvals = new Map<string, { signal: AbortSignal; release(): void }>();
+    options.onHostRequest = async (_method, params, { signal }) => {
+      const sessionId = (params as { sessionId: string }).sessionId;
+      const answer = Promise.withResolvers<void>();
+      approvals.set(sessionId, { signal, release: () => answer.resolve() });
+      if (approvals.size === 2) ready.resolve();
+      await answer.promise;
+      return { outcome: 'allowed-once' };
+    };
+    const domain = await start(options);
+    await initialize(domain, options.workspace.workspacePath);
+    for (const sessionId of ['session-a', 'session-b']) {
+      await domain.request({ kind: 'sdk', method: 'session/query', params: { sessionId, contentBlocks: [{ type: 'text', text: 'use tool' }] } });
+    }
+    await ready.promise;
+    const controller = new AbortController();
+    const waitA = domain.request({ kind: 'sdk', method: 'session/wait', params: { sessionId: 'session-a' } }, { signal: controller.signal }).catch(error => error);
+    controller.abort();
+    expect(await waitA).toMatchObject({ code: 'DSH_DOMAIN_CANCELLED' });
+    expect(approvals.get('session-b')!.signal.aborted).toBe(false);
+    approvals.get('session-b')!.release();
+    await domain.request({ kind: 'sdk', method: 'session/wait', params: { sessionId: 'session-b' } });
+    expect(await readFile(options.marker, 'utf8')).toContain('tool-body\n');
+  }, TIMEOUT);
+
+  it('roundtrips native approval to the host owner and does not execute when denied', async () => {
+    const options = await prepared({ sdk: true, ask: true });
+    const approvals: string[] = [];
+    options.onHostRequest = async (method, params) => { approvals.push(method); return { outcome: 'rejected' }; };
+    const domain = await start(options);
+    await initialize(domain, options.workspace.workspacePath);
+    await query(domain);
+    await domain.request({ kind: 'sdk', method: 'session/wait', params: { sessionId: 'session-fixture' } });
+    expect(approvals).toEqual(['approval/request']);
+    expect(await readFile(options.marker, 'utf8')).not.toContain('tool-body\n');
+  }, TIMEOUT);
+});

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/tests/fixtures/disposal.mjs
@@ -0,0 +1,8 @@
+export const name = 'disposal-outcome-fixture';
+
+export function apply(ctx, config) {
+  ctx.effect(() => () => {
+    if (config.hang) return new Promise(() => {});
+    throw new Error('native-disposer-rejected');
+  });
+}

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/tests/fixtures/model.mjs
@@ -0,0 +1,60 @@
+import { appendFile } from 'node:fs/promises';
+import { LlmAdapter, ToolCallId } from '@deepseek-ai/dsh-llm';
+
+export const name = 'deterministic-native-model';
+export const inject = ['llm', 'tools', 'connection'];
+
+export function apply(ctx, config) {
+  let started;
+  const modelStarted = new Promise(resolve => { started = resolve; });
+  ctx.connection.fetch.register({ path: '/api/model-started', methods: ['GET'], requestBody: 'buffered', fetch: async () => { await modelStarted; return new Response('started'); } });
+  class DeterministicAdapter extends LlmAdapter {
+    resolveModel(provider, model) { return Promise.resolve({ provider, id: model, name: model }); }
+    async *stream(options) {
+      await appendFile(config.marker, `model:${options.model}\n`);
+      started();
+      if (options.model === 'hang') {
+        yield { type: 'block-start', index: 0, blockType: 'text' };
+        yield { type: 'text-delta', index: 0, text: 'waiting' };
+        await new Promise((resolve, reject) => {
+          const aborted = async () => {
+            await appendFile(config.marker, 'model-cancelled\n');
+            reject(options.signal.reason);
+          };
+          if (options.signal.aborted) void aborted();
+          else options.signal.addEventListener('abort', aborted, { once: true });
+        });
+        return;
+      }
+      const alreadyCalled = options.messages.some(message => message.role === 'tool');
+      if (!alreadyCalled) {
+        const id = ToolCallId('native-call');
+        yield { type: 'block-start', index: 0, blockType: 'tool-call' };
+        yield { type: 'tool-call-delta', index: 0, id, name: 'native_echo', argumentsDelta: '{"value":"native"}' };
+        yield { type: 'block-end', index: 0, block: { type: 'tool-call', id, name: 'native_echo', arguments: '{"value":"native"}' } };
+        yield { type: 'finish', reason: { kind: 'tool-calls' } };
+        return;
+      }
+      yield { type: 'block-start', index: 0, blockType: 'text' };
+      yield { type: 'text-delta', index: 0, text: 'native complete' };
+      yield { type: 'block-end', index: 0, block: { type: 'text', text: 'native complete' } };
+      yield { type: 'usage', usage: { inputTokens: 10, outputTokens: 3 } };
+      yield { type: 'finish', reason: { kind: 'stop' } };
+    }
+  }
+  ctx.llm.registerAdapter(['deterministic'], new DeterministicAdapter());
+  ctx.tools.register({
+    name: 'native_echo', description: 'Echo a value through the native tool pipeline',
+    parameters: { type: 'object', properties: { value: { type: 'string' } }, required: ['value'], additionalProperties: false },
+    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: value }] },
+    async execute(args) { await appendFile(config.marker, 'tool-body\n'); return args.value; },
+  });
+  ctx.on('tools/pre-execute', async (exec, next) => {
+    await appendFile(config.marker, `pre:${exec.name}\n`);
+    return config.ask ? { kind: 'ask', reason: 'fixture approval' } : next();
+  });
+  ctx.on('tools/post-execute', async (exec, result, next) => {
+    await appendFile(config.marker, `post:${exec.name}\n`);
+    return next();
+  });
+}

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/tests/fixtures/native.mjs
@@ -0,0 +1,55 @@
+import { appendFile } from 'node:fs/promises';
+
+export const name = 'native-domain-fixture';
+export const inject = ['connection'];
+
+export function apply(ctx, config) {
+  let incoming;
+  const received = message => { if (message.type === 'request' && message.request.kind === 'fetch' && message.request.path === '/api/poison') incoming = message; };
+  process.on('message', received);
+  ctx.effect(() => () => { process.off('message', received); });
+  ctx.connection.fetch.register({
+    path: '/api/poison', methods: ['GET'], requestBody: 'buffered',
+    fetch: async () => {
+      const envelope = { protocolVersion: 1, domainId: incoming.domainId, generation: incoming.generation };
+      process.send({ ...envelope, type: 'result', generation: incoming.generation - 1, requestId: incoming.requestId, result: 'stale-generation' });
+      process.send({ ...envelope, type: 'result', requestId: incoming.requestId + 10_000, result: 'unknown-id' });
+      process.send({ ...envelope, type: 'result', requestId: incoming.requestId, result: 'unknown-fields', unknown: true });
+      process.send({ ...envelope, type: 'event', eventSeq: 1_000_000, kind: 'stream', payload: { streamId: 'unknown-stream', event: 'end' } });
+      process.send({ ...envelope, type: 'event', eventSeq: 1_000_001, kind: 'notification', payload: { jsonrpc: '1.0', method: 'fabricated' } });
+      process.stdout.write('{"type":"result","requestId":1,"result":"stdout-is-not-ipc"}\n');
+      return new Response('native-unpoisoned');
+    },
+  });
+  process.stdout.write('plugin stdout is not a protocol\n');
+  ctx.effect(() => async () => { await appendFile(config.marker, 'disposed\n'); });
+  ctx.connection.fetch.register({
+    path: '/api/fixture', methods: ['GET'], requestBody: 'buffered',
+    fetch: async () => Response.json({
+      pid: process.pid, cwd: process.cwd(), home: process.env.HOME,
+      dshHome: process.env.DSH_HOME, tmp: process.env.TMPDIR,
+      secret: process.env.ZCODE_DSH_TEST_SECRET ?? null,
+      profile: ctx.profileContext.dir,
+    }),
+  });
+  ctx.connection.fetch.register({
+    path: '/api/bytes', methods: ['GET'], requestBody: 'buffered',
+    fetch: async () => new Response(new Uint8Array([0, 255, 10, 13, 128]), {
+      status: 201, headers: { 'content-type': 'application/octet-stream', 'x-native': 'true' },
+    }),
+  });
+  ctx.connection.fetch.register({
+    path: '/api/hang', methods: ['GET'], requestBody: 'buffered',
+    fetch: async (request) => new Response(new ReadableStream({
+      start(controller) {
+        controller.enqueue(new Uint8Array([255, 0]));
+        request.signal.addEventListener('abort', () => controller.error(new Error('cancelled-native-stream')), { once: true });
+      },
+      async cancel() { await appendFile(config.marker, 'stream-cancelled\n'); },
+    }), { headers: { 'content-type': 'text/event-stream' } }),
+  });
+  ctx.connection.fetch.register({
+    path: '/api/crash', methods: ['GET'], requestBody: 'buffered',
+    fetch: async () => { process.exit(37); },
+  });
+}

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/tests/ipc.test.ts
@@ -0,0 +1,22 @@
+import { describe, expect, it } from 'vitest';
+import { childMessageSchema, parentMessageSchema, parseFrame, MAX_FRAME_BYTES } from '../src/ipc.js';
+
+const envelope = { protocolVersion: 1, domainId: 'domain', generation: 3 };
+
+describe('DSH process IPC schema boundary', () => {
+  it('rejects nested notification drift rather than advertising a fabricated JSON-RPC envelope', () => {
+    expect(parseFrame(childMessageSchema, { ...envelope, type: 'event', eventSeq: 1, kind: 'notification', payload: { jsonrpc: '1.0', method: 'session.event', extra: true } })).toBeUndefined();
+  });
+  it('rejects malformed and unknown stream fields before they can advance sequence', () => {
+    expect(parseFrame(childMessageSchema, { ...envelope, type: 'event', eventSeq: 1, kind: 'stream', payload: { streamId: 'native', event: 'chunk', chunkBase64: 'not base64!!', unknown: true } })).toBeUndefined();
+  });
+  it('refuses unsafe sequence ids, unknown frame fields and oversized JSON messages', () => {
+    expect(parseFrame(childMessageSchema, { ...envelope, type: 'result', requestId: Number.MAX_SAFE_INTEGER + 1, result: null })).toBeUndefined();
+    expect(parseFrame(childMessageSchema, { ...envelope, type: 'ready', runtimeVersion: '0.2.2-rc.3', credentials: 'must-not-cross' })).toBeUndefined();
+    expect(parseFrame(childMessageSchema, { ...envelope, type: 'result', requestId: 1, result: 'x'.repeat(MAX_FRAME_BYTES) })).toBeUndefined();
+  });
+  it('rejects non-JSON host data and invalid binary request bodies before sending to native Connection', () => {
+    expect(parseFrame(parentMessageSchema, { ...envelope, type: 'host-result', hostRequestId: 1, result: undefined })).toBeUndefined();
+    expect(parseFrame(parentMessageSchema, { ...envelope, type: 'request', requestId: 1, request: { kind: 'fetch', path: '/api', method: 'POST', bodyBase64: '%%%invalid' } })).toBeUndefined();
+  });
+});

--- /dev/null
+++ apps/zcode-cli/packages/dsh-runtime/tsconfig.json
@@ -0,0 +1,20 @@
+{
+  "compilerOptions": {
+    "module": "NodeNext",
+    "moduleResolution": "NodeNext",
+    "target": "ES2022",
+    "lib": ["ES2023", "DOM"],
+    "outDir": "./dist",
+    "rootDir": "./src",
+    "declaration": true,
+    "declarationMap": true,
+    "esModuleInterop": true,
+    "forceConsistentCasingInFileNames": true,
+    "strict": true,
+    "noUncheckedIndexedAccess": true,
+    "skipLibCheck": true,
+    "types": ["node"]
+  },
+  "include": ["src/**/*"],
+  "exclude": ["node_modules", "dist"]
+}
