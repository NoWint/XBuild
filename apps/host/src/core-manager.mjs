// core 生命周期唯一所有者（spec §6）：拉起 pi-core、健康检查、崩溃退避重启。
import { fileURLToPath } from "node:url";
import { startCoreClient } from "./core-client.mjs";

const MAX_BACKOFF_MS = 30000;

const PI_CORE_ENTRY = fileURLToPath(new URL("../../pi-core/src/server.mjs", import.meta.url));

export function startCoreManager({ dataRoot, settings, broadcast, log = () => {}, onServerRequest }) {
  let client = null;
  let generation = 0;
  let stopped = false;

  const spawnCore = (attempt) => {
    if (stopped) return;
    broadcast({ type: "core-state", state: "starting", generation, attempt });
    const next = startCoreClient({
      command: process.execPath,
      args: [PI_CORE_ENTRY],
      env: { XBUILD_DATA: dataRoot, XBUILD_SETTINGS: JSON.stringify(settings.readSync() ?? {}) },
      broadcast,
      log,
      onServerRequest,
    });
    client = next;
    // ready = 握手（initialize/initialized）完成；随后的健康检查失败会触发重启，
    // 所以状态序列可能是 starting → ready → crashed → starting → ready（如实反映现实）。
    next
      .start()
      .then(() => {
        if (stopped || client !== next) return;
        generation += 1;
        broadcast({ type: "core-state", state: "ready", generation });
        return next.request("health", {}, 15000);
      })
      .catch((error) => {
        if (stopped || client !== next) return;
        log(`[core-manager] core failed to become ready: ${error.message}`);
        next.stop();
        scheduleRestart(attempt + 1, error);
      });
    // 进程退出（含崩溃）：由 exit 事件驱动重启
    const pollExit = setInterval(() => {
      if (stopped || client !== next) {
        clearInterval(pollExit);
        return;
      }
      if (!next.alive) {
        clearInterval(pollExit);
        // exit 事件已广播 core-state exited；这里只负责重启
        scheduleRestart(attempt + 1, null);
      }
    }, 500);
  };

  const scheduleRestart = (attempt, error) => {
    if (stopped) return;
    const delay = Math.min(1000 * 2 ** Math.min(attempt, 5), MAX_BACKOFF_MS);
    broadcast({ type: "core-state", state: "crashed", restartInMs: delay, error: error?.message ?? null });
    setTimeout(() => spawnCore(attempt), delay);
  };

  spawnCore(0);

  return {
    request(method, params, timeoutMs) {
      if (stopped || !client?.alive) {
        return Promise.reject(Object.assign(new Error("core is not running"), { code: "CORE_UNAVAILABLE" }));
      }
      return client.request(method, params, timeoutMs);
    },
    notify(method, params) {
      client?.notify(method, params);
    },
    /** 服务端→客户端请求（审批）的应答帧 */
    respondToServerRequest(id, result) {
      client?.respondToServerRequest(id, result);
    },
    /** 重启 core（provider 配置变更后用）；不影响其他桌面服务。 */
    restart() {
      if (stopped) return;
      client?.stop();
      spawnCore(0);
    },
    stop() {
      stopped = true;
      client?.stop();
    },
  };
}
