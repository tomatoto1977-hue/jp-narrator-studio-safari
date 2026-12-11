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


test("keeps English words intact when a long narration crosses the chunk limit", () => {
  const words = Array.from({ length: 80 }, (_, index) => index === 76 ? "quickly" : "ordinary");
  const text = words.join(" ");
  const chunks = splitNarrationText(text, { maxChars: 160 });
  assert.ok(chunks.length > 1);
  assert.equal(chunks.join(""), text);
  assert.ok(chunks.every(chunk => Array.from(chunk).length <= 160));
  for (let index = 0; index < chunks.length - 1; index += 1) {
    assert.ok(/\s$/u.test(chunks[index]), "each English chunk boundary should end after whitespace");
  }
  assert.ok(chunks.some(chunk => /(?:^|\s)quickly(?:\s|$)/u.test(chunk)));
  assert.ok(!chunks.some(chunk => chunk.endsWith("quick")));
  assert.ok(!chunks.some(chunk => chunk.startsWith("ly")));
});

test("preserves exact text when a single unbroken token needs the hard fallback", () => {
  const text = "x".repeat(350);
  const chunks = splitNarrationText(text, { maxChars: 160 });
  assert.deepEqual(chunks.map(chunk => Array.from(chunk).length), [160, 160, 30]);
  assert.equal(chunks.join(""), text);
});


test("round-trips a 100k mixed Japanese and English narration within chunk limits", () => {
  const text = "今日は晴れです。 The narrator speaks clearly and quickly. ".repeat(2000);
  const chunks = splitNarrationText(text, { maxChars: 160 });
  assert.ok(chunks.length > 500);
  assert.equal(chunks.join(""), text);
  assert.ok(chunks.every(chunk => Array.from(chunk).length <= 160));
  assert.ok(chunks.some(chunk => chunk.includes("quickly")));
  for (let index = 0; index < chunks.length - 1; index += 1) {
    assert.ok(!(/[A-Za-z]$/u.test(chunks[index]) && /^[A-Za-z]/u.test(chunks[index + 1])));
  }
});

test("preserves repeated spaces, newlines, and tabs exactly", () => {
  const text = "line one  line two\\nline three\\tline four ".repeat(500);
  const chunks = splitNarrationText(text, { maxChars: 64 });
  assert.equal(chunks.join(""), text);
  assert.ok(chunks.every(chunk => Array.from(chunk).length <= 64));
});
