// pi-core：对外说 Codex app-server 协议子集（docs/protocols/core-protocol.md），对内驱动 Pi SDK（Task 8 接入）。
// stdout 只出协议帧；日志一律 stderr。
import { createFrameReader } from "./records.mjs";

const VERSION = "4.0.0";
const SERVER_INFO = { model: null, models: [], approvalPolicy: "on-request", version: VERSION };

const send = (frame) => process.stdout.write(JSON.stringify(frame) + "\n");
const respond = (id, result) => send({ id, result });
const respondError = (id, code, message) => send({ id, error: { code, message } });
const log = (message) => process.stderr.write(`[pi-core] ${message}\n`);

let initialized = false;

createFrameReader(process.stdin, (frame, error) => {
  if (error) {
    log(`bad frame: ${error.message}`);
    return;
  }
  if (!frame || typeof frame !== "object") return;

  // 客户端→服务端请求
  if (frame.method !== undefined && frame.id !== undefined) {
    if (!initialized && frame.method !== "initialize") {
      return respondError(frame.id, "NOT_INITIALIZED", "call initialize first");
    }
    switch (frame.method) {
      case "initialize":
        initialized = true;
        log("initialized by host");
        return respond(frame.id, SERVER_INFO);
      case "health":
        return respond(frame.id, { ok: true, version: VERSION });
      default:
        return respondError(frame.id, "NOT_IMPLEMENTED", frame.method);
    }
  }

  // 通知
  if (frame.method === "initialized") {
    initialized = true;
    return;
  }
  log(`unknown notification: ${String(frame.method)}`);
});
