import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createSettingsStore } from "../src/settings-store.mjs";
import { startCoreManager } from "../src/core-manager.mjs";

test("core-manager reaches ready and answers health over the real protocol", async () => {
  const dataRoot = await fs.mkdtemp(path.join(os.tmpdir(), "xbuild-core-"));
  const events = [];
  let onEvent = null;
  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timed out waiting for core ready")), 30000);
    onEvent = (event) => {
      events.push(event);
      if (event.type === "core-state" && event.state === "ready") {
        clearTimeout(timer);
        resolve(event);
      }
    };
  });
  const manager = startCoreManager({
    dataRoot,
    settings: createSettingsStore(dataRoot),
    broadcast: (event) => onEvent(event),
    log: () => {},
  });
  try {
    const result = await manager.request("health", {}, 30000);
    assert.deepEqual(result, { ok: true, version: "4.0.0" });
    const readyEvent = await ready;
    assert.equal(readyEvent.generation, 1);
  } finally {
    manager.stop();
  }
});

test("manager rejects with CORE_UNAVAILABLE after stop", async () => {
  const dataRoot = await fs.mkdtemp(path.join(os.tmpdir(), "xbuild-core-"));
  const manager = startCoreManager({
    dataRoot,
    settings: createSettingsStore(dataRoot),
    broadcast: () => {},
    log: () => {},
  });
  manager.stop();
  await assert.rejects(() => manager.request("health", {}, 5000), (error) => error.code === "CORE_UNAVAILABLE");
});
