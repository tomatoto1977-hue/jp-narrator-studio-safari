import test from "node:test";
import assert from "node:assert/strict";
import { encodeAudioBufferToPcm16, buildPcmWavBlob } from "../kokoro-pcm.mjs";

function audioBuffer(channels, sampleRate) {
  return {
    numberOfChannels: channels.length,
    length: channels[0].length,
    sampleRate,
    getChannelData(index) { return channels[index]; },
  };
}

test("downmixes stereo to mono and clamps PCM16 samples", () => {
  const pcm = encodeAudioBufferToPcm16(
    audioBuffer([new Float32Array([-1, 1, 2]), new Float32Array([1, 1, 2])], 24000),
    24000,
  );
  assert.deepEqual([...pcm], [0, 32767, 32767]);
});

test("resamples linearly to the target sample rate without changing the endpoint", () => {
  const pcm = encodeAudioBufferToPcm16(
    audioBuffer([new Float32Array([0, 1])], 24000),
    48000,
  );
  assert.equal(pcm.length, 4);
  assert.deepEqual([...pcm], [0, 16384, 32767, 32767]);
});

test("rejects a decoded chunk that exceeds the remaining sample budget", () => {
  assert.throws(
    () => encodeAudioBufferToPcm16(audioBuffer([new Float32Array([0, 0, 0])], 24000), 24000, 2),
    RangeError,
  );
});

test("builds a valid mono PCM WAV header and joins segments in order", async () => {
  const blob = buildPcmWavBlob([new Int16Array([1, -2]), new Int16Array([3])], 24000);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer);
  assert.equal(blob.type, "audio/wav");
  assert.equal(bytes.length, 50);
  assert.equal(String.fromCharCode(...bytes.slice(0, 4)), "RIFF");
  assert.equal(String.fromCharCode(...bytes.slice(8, 12)), "WAVE");
  assert.equal(view.getUint32(24, true), 24000);
  assert.equal(view.getUint32(40, true), 6);
  assert.deepEqual([...bytes.slice(44)], [1, 0, 254, 255, 3, 0]);
});

test("enforces the full WAV size limit including the 44-byte header", () => {
  assert.throws(() => buildPcmWavBlob([new Int16Array([0])], 24000, 45), RangeError);
  assert.equal(buildPcmWavBlob([new Int16Array([0])], 24000, 46).size, 46);
});

test("rejects malformed audio buffers and PCM segments", () => {
  assert.throws(() => encodeAudioBufferToPcm16(null, 24000), TypeError);
  assert.throws(() => encodeAudioBufferToPcm16(audioBuffer([new Float32Array([0])], 24000), 0), RangeError);
  assert.throws(() => buildPcmWavBlob([], 24000), TypeError);
  assert.throws(() => buildPcmWavBlob([new Uint8Array([0])], 24000), TypeError);
});
