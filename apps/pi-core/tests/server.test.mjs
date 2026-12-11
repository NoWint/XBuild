import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const SERVER = fileURLToPath(new URL("../src/server.mjs", import.meta.url));

function startServer() {
  const child = spawn(process.execPath, [SERVER], { stdio: ["pipe", "pipe", "pipe"] });
  let buffer = "";
  const frames = [];
  const waiters = [];
  child.stdout.on("data", (chunk) => {
    buffer += chunk.toString("utf8");
    let index;
    while ((index = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, index);
      buffer = buffer.slice(index + 1);
      if (line.trim() === "") continue;
      const frame = JSON.parse(line);
      const waiter = waiters.shift();
      if (waiter) waiter(frame);
      else frames.push(frame);
    }
  });
  const send = (frame) => child.stdin.write(JSON.stringify(frame) + "\n");
  const next = () => (frames.length ? Promise.resolve(frames.shift()) : new Promise((resolve) => waiters.push(resolve)));
  return { child, send, next, stderr: [] };
}

test("handshake then health then unknown method error", async () => {
  const { child, send, next } = startServer();
  try {
    send({ id: 1, method: "initialize", params: { clientInfo: { name: "xbuild_host", title: "XBuild", version: "4.0.0" }, capabilities: { experimentalApi: true } } });
    const info = await next();
    assert.equal(info.id, 1);
    assert.equal(info.result.version, "4.0.0");
    assert.ok(Array.isArray(info.result.models));

    send({ method: "initialized", params: {} });
    send({ id: 2, method: "health", params: {} });
    const health = await next();
    assert.deepEqual(health, { id: 2, result: { ok: true, version: "4.0.0" } });

    send({ id: 3, method: "thread/start", params: {} });
    const miss = await next();
    assert.deepEqual(miss, { id: 3, error: { code: "NOT_IMPLEMENTED", message: "thread/start" } });
  } finally {
    child.kill();
  }
});

test("requests before initialize are refused", async () => {
  const { child, send, next } = startServer();
  try {
    send({ id: 5, method: "thread/list", params: {} });
    const reply = await next();
    assert.equal(reply.error.code, "NOT_INITIALIZED");
  } finally {
    child.kill();
  }
});
