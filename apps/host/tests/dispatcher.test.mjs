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
  const d = createDispatcher({ handlers: { echo: (params, ctx) => { seen.push(ctx); return params; } } });
  const res = await d.call("echo", { x: 1 }, { cid: "c1" });
  assert.deepEqual(res, { ok: true, result: { x: 1 } });
  assert.equal(seen[0].cid, "c1");
});

test("handler error keeps its code and message", async () => {
  const d = createDispatcher({
    handlers: {
      boom: () => {
        throw Object.assign(new Error("core is down"), { code: "CORE_UNAVAILABLE" });
      },
    },
  });
  const res = await d.call("boom", {});
  assert.deepEqual(res, { ok: false, error: { code: "CORE_UNAVAILABLE", message: "core is down" } });
});
