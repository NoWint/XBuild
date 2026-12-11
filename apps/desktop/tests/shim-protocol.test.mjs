import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeFrame, decodeFrames, createPendingMap } from "../src/shim/frame-protocol.js";

test("encode/decode roundtrip splits on newline", () => {
  const frames = decodeFrames(encodeFrame({ id: 1, action: "ping" }) + encodeFrame({ id: 2, action: "pong" }));
  assert.deepEqual(
    frames.map((f) => f.id),
    [1, 2],
  );
});

test("decodeFrames ignores blank lines and tolerates partial tails", () => {
  const frames = decodeFrames('{"id":3,"ok":true,"result":{}}\n\n');
  assert.equal(frames.length, 1);
  assert.equal(frames[0].id, 3);
});

test("pending map correlates responses and rejects on error", async () => {
  const map = createPendingMap();
  const p = map.add(7);
  assert.equal(map.size, 1);
  map.settle({ id: 7, ok: true, result: { a: 1 } });
  assert.deepEqual(await p, { a: 1 });
  assert.equal(map.size, 0);
  const q = map.add(8);
  map.settle({ id: 8, ok: false, error: { code: "X", message: "boom" } });
  await assert.rejects(q, /boom/);
});

test("pending map settles only the matching id and rejects all on disconnect", async () => {
  const map = createPendingMap();
  const a = map.add(1);
  const b = map.add(2);
  assert.equal(map.settle({ id: 1, ok: true, result: null }), true);
  await a;
  assert.equal(map.settle({ id: 1, ok: true, result: null }), false);
  map.rejectAll(new Error("closed"));
  await assert.rejects(b, /closed/);
  assert.equal(map.size, 0);
});
