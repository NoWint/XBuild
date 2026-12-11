import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as controllerModule from "../src/dsh-controller/index.js";
import type { DshController } from "../src/dsh-controller/contract.js";
import { ZCodeProtocolAgentServer, type ZCodeProtocolAgentDependencies } from "../src/zcode-protocol/server.js";
import { zcodeProtocolMethods } from "@zcode/shared";
import { dshEventSchema, dshResultSchema, type DshCommand, type DshScope } from "@zcode/shared/dsh-compat";

// 真实 DSH UI 插件 fixture（固定 0.2.2-rc.3 线）：host 半端 + classic client bundle，
// 通过真实 launcher/prepare/grant/enable/attach 验证服务端 UI 托管链路。
// 本测试不执行 DOM：client bundle 字节与 client graph 的正确性在此验证，
// 渲染验证属于桌面 E2E（见 CONTRACT.md 未覆盖项）。
const roots: string[] = [];
const owners: Array<{ shutdown(): Promise<void> }> = [];
const fixtureSource = fileURLToPath(new URL("../../dsh-runtime/tests/fixtures/dsh-ui-probe", import.meta.url));
const deadline = 90_000;

async function setup() {
  const root = await mkdtemp(join(tmpdir(), "xbuild-dsh-ui-hosting-"));
  roots.push(root);
  const workspacePath = join(root, "workspace");
  await mkdir(workspacePath);
  const scope: DshScope = { workspacePath, workspaceIdentity: "ssh:ui-hosting:/workspace", remoteSessionId: "remote-one" };
  const controller = await controllerModule.createDefaultDshController({
    cliStorageRoot: root,
    distribution: {
      kind: "development", launcherAnchor: fileURLToPath(new URL("../package.json", import.meta.url)),
      runner: { kind: "node", executable: process.execPath },
    },
  });
  owners.push(controller);
  return { root, scope, controller };
}

function serverFor(controller: DshController) {
  const createZCodeApp = vi.fn(() => { throw new Error("DSH must not create a ZCode session"); });
  const deps: ZCodeProtocolAgentDependencies & { createDshController(): Promise<DshController> } = {
    createZCodeApp, createDshController: () => Promise.resolve(controller),
  };
  const server = new ZCodeProtocolAgentServer(deps);
  owners.push(server);
  return { server, createZCodeApp };
}

async function dispatch(server: ZCodeProtocolAgentServer, scope: DshScope, command: DshCommand, id = "dsh") {
  return await server.handleMessage({ id, method: zcodeProtocolMethods.pluginsDshDispatch, params: { scope, command } });
}

async function value(server: ZCodeProtocolAgentServer, scope: DshScope, command: DshCommand) {
  const response = await dispatch(server, scope, command);
  if (!response || !("result" in response)) throw new Error(JSON.stringify(response));
  return dshResultSchema.parse(response.result).value;
}

afterEach(async () => {
  await Promise.allSettled(owners.splice(0).map((owner) => owner.shutdown()));
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

describe("real DSH UI plugin hosting through the protocol server", () => {
  it("prepares, trusts with nativeUi, enables and serves the real plugin client bundle", async () => {
    const fixture = await setup();
    const { server, createZCodeApp } = serverFor(fixture.controller);
    const prepared = await value(server, fixture.scope, {
      kind: "prepare",
      source: `file:${fixtureSource}`,
      configPatches: [{ insert: [
        { id: "credentials", name: "@deepseek-ai/dsh-credentials-local", config: { watch: false } },
        { id: "connection", name: "@deepseek-ai/dsh-client-connection" },
        { id: "ui-renderer", name: "@deepseek-ai/dsh-client-ui-renderer" },
      ] }],
    }) as { domainId: string; revision: string; digest: string; manifest: { name: string } };
    expect(prepared.manifest.name).toBe("xbuild-dsh-ui-probe");
    expect(createZCodeApp).not.toHaveBeenCalled();

    await value(server, fixture.scope, { kind: "grant", domainId: prepared.domainId, grant: {
      revision: prepared.revision, digest: prepared.digest, nativeCode: true, nativeUi: true,
      executionMode: "trusted-process", filesystem: "unrestricted", network: true,
      subprocess: true, installationScripts: [],
    } });
    await value(server, fixture.scope, { kind: "set-enabled", domainId: prepared.domainId, enabled: true });

    const attachId = `ui-hosting-${Date.now()}`;
    const attached = await value(server, fixture.scope, {
      kind: "attach", domainId: prepared.domainId, attachmentId: attachId, clientMode: "desktop-continuous",
    }) as { attachment: { token: string; generation: number; revision: string }; clientGraph: {
      rev: string;
      entries: Array<{ id: string; url: string; rev: string }>;
      batches: Array<{ phase: string; url: string; entries: string[] }>;
    }; nativeUi: boolean };
    expect(attached.nativeUi).toBe(true);
    expect(attached.attachment.revision).toBe(prepared.revision);

    // clientGraph 必须同时含 fixture 与官方 renderer 行，且每行带可取的 bundle URL。
    const graph = attached.clientGraph;
    expect(graph.entries.map((row) => row.id)).toEqual(expect.arrayContaining([
      "xbuild-dsh-ui-probe", "@deepseek-ai/dsh-client-ui-renderer",
    ]));
    for (const row of graph.entries) {
      expect(row.url, row.id).toMatch(/^plugins\//);
      expect(row.rev, row.id).toBeTruthy();
    }
    expect(graph.batches.length).toBeGreaterThan(0);

    const attachment = attached.attachment;
    // bundle 体经 stream 事件透传（原始字节不改写）；bodyBase64 只用于空 body。
    // result 帧先于 chunk 事件到达：response 一到就登记等待，sink 按 streamId 解决，
    // 不依赖「已见过 chunk」——否则 await 会在事件到达前空返回。
    const streams = new Map<string, { chunks: Buffer[]; end: Promise<void> }>();
    const streamEndResolvers = new Map<string, () => void>();
    server.setNotificationSink((message) => {
      const event = dshEventSchema.parse(message.params);
      if (event.kind !== "stream") return;
      const payload = event.payload as { streamId?: string; event?: string; chunkBase64?: string };
      if (!payload.streamId) return;
      let stream = streams.get(payload.streamId);
      if (!stream) {
        const done = Promise.withResolvers<void>();
        stream = { chunks: [], end: done.promise };
        streams.set(payload.streamId, stream);
        streamEndResolvers.set(payload.streamId, done.resolve);
      }
      if (payload.event === "chunk" && payload.chunkBase64) stream.chunks.push(Buffer.from(payload.chunkBase64, "base64"));
      if (payload.event === "end") streamEndResolvers.get(payload.streamId)?.();
    });
    const fetchBundle = async (rowUrl: string) => {
      const path = rowUrl.startsWith("/") ? rowUrl : `/${rowUrl}`;
      const response = await value(server, fixture.scope, {
        kind: "invoke", attachment, callId: `fetch-${Math.random().toString(16).slice(2)}`,
        request: { kind: "fetch", path },
      }) as { status: number; bodyBase64?: string; streamId?: string };
      if (response.streamId) {
        let stream = streams.get(response.streamId);
        if (!stream) {
          const done = Promise.withResolvers<void>();
          stream = { chunks: [], end: done.promise };
          streams.set(response.streamId, stream);
          streamEndResolvers.set(response.streamId, done.resolve);
        }
        await stream.end;
        return { status: response.status, source: Buffer.concat(stream.chunks).toString("utf8") };
      }
      return { status: response.status, source: Buffer.from(response.bodyBase64 ?? "", "base64").toString("utf8") };
    };

    // renderer bundle: 官方 classic bundle，含其原始 __ModuleLoader__ 注册。
    const rendererRow = graph.entries.find((row) => row.id === "@deepseek-ai/dsh-client-ui-renderer");
    expect(rendererRow).toBeDefined();
    const rendererBundle = await fetchBundle(rendererRow!.url);
    expect(rendererBundle.status).toBe(200);
    expect(rendererBundle.source).toContain(`@deepseek-ai/dsh-client-ui-renderer`);
    expect(rendererBundle.source).toContain(`__ModuleLoader__`);

    // fixture bundle: 真实插件 client 半端按原始字节透传，不被改写。
    const probeRow = graph.entries.find((row) => row.id === "xbuild-dsh-ui-probe");
    expect(probeRow).toBeDefined();
    const probeBundle = await fetchBundle(probeRow!.url);
    expect(probeBundle.status).toBe(200);
    expect(probeBundle.source).toContain(`xbuild-dsh-ui-probe`);
    expect(probeBundle.source).toContain(`__ModuleLoader__`);
    expect(probeBundle.source).toContain(`XBUILD_DSH_UI_OK`);
    // slots 注入面保持原样：不改写插件注册的目标 slot。
    expect(probeBundle.source).toContain(`ctx.slots.inject(`);

    // 未知插件资源 404，不把任意路径当 bundle。
    const missing = await value(server, fixture.scope, {
      kind: "invoke", attachment, callId: `missing-${Math.random().toString(16).slice(2)}`,
      request: { kind: "fetch", path: "/plugins/xbuild-dsh-ui-probe/client.nope.js?rev=x" },
    }) as { status: number };
    expect(missing.status).toBe(404);
  }, deadline);
});
