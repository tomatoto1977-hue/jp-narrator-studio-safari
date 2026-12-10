import test from "node:test";
import assert from "node:assert/strict";
import { splitNarrationText } from "../kokoro-text-chunks.mjs";

test("keeps short text in one chunk", () => {
  assert.deepEqual(splitNarrationText("こんにちは。"), ["こんにちは。"]);
});

test("splits long Japanese text at sentence boundaries when possible", () => {
  const text = ("これはテストです。".repeat(50));
  const chunks = splitNarrationText(text, { maxChars: 80 });
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every(chunk => Array.from(chunk).length <= 80));
  assert.equal(chunks.join(""), text);
  assert.ok(chunks.slice(0, -1).every(chunk => chunk.endsWith("。")));
});

test("preserves English punctuation and exact source text", () => {
  const text = ("A sentence with a pause, and another sentence. ").repeat(30);
  const chunks = splitNarrationText(text, { maxChars: 64 });
  assert.ok(chunks.length > 1);
  assert.equal(chunks.join(""), text);
  assert.ok(chunks.every(chunk => Array.from(chunk).length <= 64));
});

test("does not split surrogate pairs", () => {
  const text = "😀".repeat(100);
  const chunks = splitNarrationText(text, { maxChars: 32 });
  assert.equal(chunks.join(""), text);
  assert.ok(chunks.every(chunk => Array.from(chunk).length <= 32));
});

test("rejects unsafe chunk sizes", () => {
  assert.throws(() => splitNarrationText("text", { maxChars: 10 }), RangeError);
  assert.throws(() => splitNarrationText("text", { maxChars: 2001 }), RangeError);
});
