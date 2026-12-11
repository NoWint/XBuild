// renderer ↔ host 的本地 WebSocket 传输。
// 帧协议与 apps/desktop/src/shim/frame-protocol.js 逐字节同形：每帧一个 JSON 对象 + LF。
// 协议文档：docs/protocols/desktop-actions.md
import { WebSocketServer } from "ws";

export function createBroadcastHub() {
  let eventSink = null;
  let terminalSink = null;
  return {
    attach({ event, terminal }) {
      eventSink = event ?? eventSink;
      terminalSink = terminal ?? terminalSink;
    },
    broadcast(event) {
      eventSink?.(event);
    },
    broadcastTerminal(event) {
      terminalSink?.(event);
    },
  };
}

export async function startWsServer({ port, token, onCall, onFireAndForget, broadcastHub }) {
  const wss = new WebSocketServer({ port, host: "127.0.0.1" });
  const clients = new Set();

  wss.on("connection", (socket, req) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (url.searchParams.get("token") !== token) {
      socket.close(4001, "bad token");
      return;
    }
    clients.add(socket);
    let helloed = false;
    socket.on("message", (data) => {
      for (const line of data.toString().split("\n")) {
        if (line.trim() === "") continue;
        let frame;
        try {
          frame = JSON.parse(line);
        } catch {
          continue;
        }
        if (!helloed) {
          if (frame.type !== "hello" || frame.token !== token) {
            socket.close(4001, "bad hello");
            return;
          }
          helloed = true;
          continue;
        }
        if (frame.id === 0) {
          onFireAndForget?.(frame.action, frame.params ?? {});
          continue;
        }
        Promise.resolve()
          .then(() => onCall(frame.action, frame.params ?? {}))
          .then((result) => {
            if (socket.readyState === 1) socket.send(JSON.stringify({ id: frame.id, ok: true, result }) + "\n");
          })
          .catch((error) => {
            if (socket.readyState === 1) {
              const payload = { id: frame.id, ok: false, error: { code: error?.code ?? "INTERNAL", message: String(error?.message ?? error) } };
              socket.send(JSON.stringify(payload) + "\n");
            }
          });
      }
    });
    socket.on("close", () => clients.delete(socket));
  });

  broadcastHub.attach({
    event: (event) => sendAll(clients, { event }),
    terminal: (event) => sendAll(clients, { terminalEvent: event }),
  });

  await new Promise((resolve, reject) => {
    wss.once("listening", resolve);
    wss.once("error", reject);
  });
  const address = wss.address();
  return {
    port: address && typeof address === "object" ? address.port : port,
    token,
    async close() {
      for (const client of clients) client.close();
      await new Promise((resolve) => wss.close(() => resolve()));
    },
  };
}

function sendAll(clients, frame) {
  const line = JSON.stringify(frame) + "\n";
  for (const client of clients) {
    if (client.readyState === 1) client.send(line);
  }
}
