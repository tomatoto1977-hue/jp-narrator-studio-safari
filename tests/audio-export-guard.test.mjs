import test from "node:test";
import assert from "node:assert/strict";
import { assertPcmWavSize, pcmWavByteLength, MAX_COMBINED_WAV_BYTES } from "../audio-export-guard.mjs";

test("computes PCM WAV size including the 44-byte header", () => {
  assert.equal(pcmWavByteLength(0), 44);
  assert.equal(pcmWavByteLength(24000), 48044);
});

test("accepts output exactly at the configured limit", () => {
  const samples = (MAX_COMBINED_WAV_BYTES - 44) / 2;
  assert.equal(assertPcmWavSize(samples), MAX_COMBINED_WAV_BYTES);
});

test("rejects output one sample beyond the configured limit", () => {
  const samples = (MAX_COMBINED_WAV_BYTES - 44) / 2 + 1;
  assert.throws(() => assertPcmWavSize(samples), /48 MiB/);
});

test("rejects invalid sample counts and limits", () => {
  assert.throws(() => pcmWavByteLength(-1), RangeError);
  assert.throws(() => pcmWavByteLength(Number.MAX_SAFE_INTEGER), RangeError);
  assert.throws(() => assertPcmWavSize(1, 43), RangeError);
});
