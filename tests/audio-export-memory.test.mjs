import test from "node:test";
import assert from "node:assert/strict";
import { encodeFloat32ToPcm16, buildPcmWavBlob, zipStoreBlobEntries, splitPcmChunksIntoWavBlobs } from "../audio-export-memory.mjs";

test("PCM conversion clamps and encodes signed 16-bit samples", () => {
  assert.deepEqual([...encodeFloat32ToPcm16(new Float32Array([-2, -1, 0, 0.5, 1, 2]))], [-32768, -32768, 0, 16384, 32767, 32767]);
});

test("WAV Blob has valid PCM mono 24kHz header and concatenated chunks", async () => {
  const blob = buildPcmWavBlob([new Int16Array([-32768, 0]), new Int16Array([32767])]);
  assert.equal(blob.size, 50);
  const bytes = new DataView(await blob.slice(0, 44).arrayBuffer());
  assert.equal(bytes.getUint32(4, true), 42);
  assert.equal(bytes.getUint32(24, true), 24000);
  assert.equal(bytes.getUint16(22, true), 1);
  assert.equal(bytes.getUint16(34, true), 16);
  const pcm = new Int16Array(await blob.slice(44).arrayBuffer());
  assert.deepEqual([...pcm], [-32768, 0, 32767]);
});

test("WAV size limit is enforced before Blob construction", () => {
  assert.throws(() => buildPcmWavBlob([new Int16Array(10)], 24000, 50), /exceeds/);
});

test("ZIP stores Blob entry and text entry with valid local and central records", async () => {
  const zip = await zipStoreBlobEntries([{ name: "combined.wav", data: new Blob(["WAVE"]) }, { name: "note.txt", data: new TextEncoder().encode("hello") }]);
  const bytes = new Uint8Array(await zip.arrayBuffer());
  const view = new DataView(bytes.buffer);
  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(new TextDecoder().decode(bytes.slice(42, 46)), "WAVE");
  assert.ok(new TextDecoder().decode(bytes).includes("hello"));
  assert.equal(view.getUint32(bytes.length - 22, true), 0x06054b50);
});

test("splits long PCM into ordered WAV parts within the configured byte limit", async () => {
  const parts = splitPcmChunksIntoWavBlobs([new Int16Array([1, 2, 3]), new Int16Array([4, 5, 6, 7])], 24000, 50);
  assert.equal(parts.length, 4);
  for (const part of parts) assert.ok(part.size <= 50);
  const samples = [];
  for (const part of parts) {
    const bytes = new DataView(await part.slice(0, 44).arrayBuffer());
    assert.equal(bytes.getUint32(24, true), 24000);
    const pcm = new Int16Array(await part.slice(44).arrayBuffer());
    samples.push(...pcm);
  }
  assert.deepEqual(samples, [1, 2, 3, 4, 5, 6, 7]);
});

test("rejects WAV part limits too small for one PCM sample", () => {
  assert.throws(() => splitPcmChunksIntoWavBlobs([new Int16Array([1])], 24000, 45), RangeError);
});
