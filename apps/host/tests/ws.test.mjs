import { test } from "node:test";
import assert from "node:assert/strict";
import WebSocket from "ws";
import { startWsServer, createBroadcastHub } from "../src/ws.js";

const open = (url) => new Promise((resolve, reject) => {
  const ws = new WebSocket(url);
  ws.on("open", () => resolve(ws));
  ws.on("error", reject);
});

const nextMessage = (ws) => new Promise((resolve) => ws.once("message", (data) => resolve(JSON.parse(data.toString()))));

test("ws hello + call + broadcast roundtrip", async () => {
  const hub = createBroadcastHub();
  const server = await startWsServer({
    port: 0,
    token: "t1",
    onCall: async (action) => ({ echo: action }),
    broadcastHub: hub,
  });
  assert.ok(Number.isInteger(server.port) && server.port > 0);

  const ws = await open(`ws://127.0.0.1:${server.port}?token=t1`);
  ws.send(JSON.stringify({ type: "hello", token: "t1" }) + "\n");
  ws.send(JSON.stringify({ id: 1, action: "ping", params: {} }) + "\n");
  assert.deepEqual(await nextMessage(ws), { id: 1, ok: true, result: { echo: "ping" } });

  const eventPromise = nextMessage(ws);
  hub.broadcast({ type: "tick" });
  assert.deepEqual(await eventPromise, { event: { type: "tick" } });

  const terminalPromise = nextMessage(ws);
  hub.broadcastTerminal({ type: "output", data: "x" });
  assert.deepEqual(await terminalPromise, { terminalEvent: { type: "output", data: "x" } });

  ws.close();
  await server.close();
});

test("wrong token is rejected", async () => {
  const hub = createBroadcastHub();
  const server = await startWsServer({ port: 0, token: "good", onCall: async () => null, broadcastHub: hub });
  const ws = new WebSocket(`ws://127.0.0.1:${server.port}?token=bad`);
  const code = await new Promise((resolve) => ws.on("close", resolve));
  assert.equal(code, 4001);
  await server.close();
});

test("handler rejection becomes an error frame", async () => {
  const hub = createBroadcastHub();
  const server = await startWsServer({
    port: 0,
    token: "t",
    onCall: async () => {
      throw Object.assign(new Error("nope"), { code: "E_TEST" });
    },
    broadcastHub: hub,
  });
  const ws = await open(`ws://127.0.0.1:${server.port}?token=t`);
  ws.send(JSON.stringify({ type: "hello", token: "t" }) + "\n");
  ws.send(JSON.stringify({ id: 9, action: "x", params: {} }) + "\n");
  const reply = await nextMessage(ws);
  assert.equal(reply.ok, false);
  assert.equal(reply.error.code, "E_TEST");
  ws.close();
  await server.close();
});
