import test from "node:test";
import assert from "node:assert/strict";

test("ArrayBuffer draft storage survives structured clone and restores exact audio bytes", async () => {
  const source = new Blob([new Uint8Array([82, 73, 70, 70, 1, 2, 3, 4, 87, 65, 86, 69])], { type: "audio/wav" });
  const bytes = await source.arrayBuffer();
  const stored = structuredClone({ name: "sample.wav", type: source.type, bytes });
  assert.ok(stored.bytes instanceof ArrayBuffer);
  assert.equal(stored.bytes.byteLength, source.size);
  const restored = new Blob([stored.bytes], { type: stored.type });
  assert.deepEqual([...new Uint8Array(await restored.arrayBuffer())], [...new Uint8Array(await source.arrayBuffer())]);
});

test("empty or mismatched draft buffers are rejected by the same invariants as runtime validation", () => {
  const expected = new Uint8Array([1, 2, 3, 4]).buffer;
  const valid = new Uint8Array([1, 2, 3, 4]).buffer;
  const wrongLength = new Uint8Array([1, 2, 3]).buffer;
  const wrongBoundary = new Uint8Array([0, 2, 3, 5]).buffer;
  const check = (actual, original) => actual instanceof ArrayBuffer && actual.byteLength === original.byteLength && actual.byteLength > 0 && new Uint8Array(actual)[0] === new Uint8Array(original)[0] && new Uint8Array(actual)[actual.byteLength - 1] === new Uint8Array(original)[original.byteLength - 1];
  assert.equal(check(valid, expected), true);
  assert.equal(check(wrongLength, expected), false);
  assert.equal(check(wrongBoundary, expected), false);
  assert.equal(check(new ArrayBuffer(0), expected), false);
});
