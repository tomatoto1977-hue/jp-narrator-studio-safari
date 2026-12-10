const WAV_HEADER_BYTES = 44;

export function encodeAudioBufferToPcm16(audioBuffer, targetRate, maxSamples = Number.MAX_SAFE_INTEGER) {
  if (!audioBuffer || !Number.isInteger(audioBuffer.numberOfChannels) || audioBuffer.numberOfChannels < 1 ||
      !Number.isInteger(audioBuffer.length) || audioBuffer.length < 1 ||
      !Number.isFinite(audioBuffer.sampleRate) || audioBuffer.sampleRate <= 0) {
    throw new TypeError("audioBuffer must contain valid channel, frame, and sample-rate metadata");
  }
  if (!Number.isInteger(targetRate) || targetRate < 8000 || targetRate > 192000) {
    throw new RangeError("targetRate must be an integer between 8000 and 192000");
  }
  if (!Number.isSafeInteger(maxSamples) || maxSamples < 0) {
    throw new RangeError("maxSamples must be a non-negative safe integer");
  }

  const sourceChannels = [];
  for (let channel = 0; channel < audioBuffer.numberOfChannels; channel += 1) {
    const samples = audioBuffer.getChannelData(channel);
    if (!samples || samples.length !== audioBuffer.length) {
      throw new TypeError("audioBuffer channel data is malformed");
    }
    sourceChannels.push(samples);
  }

  const outputLength = Math.max(1, Math.round(audioBuffer.length * targetRate / audioBuffer.sampleRate));
  if (outputLength > maxSamples) {
    throw new RangeError("generated audio exceeds the configured WAV size limit");
  }

  const output = new Int16Array(outputLength);
  const ratio = audioBuffer.sampleRate / targetRate;
  for (let index = 0; index < outputLength; index += 1) {
    const position = index * ratio;
    const sourceIndex = Math.min(Math.floor(position), audioBuffer.length - 1);
    const nextIndex = Math.min(sourceIndex + 1, audioBuffer.length - 1);
    const fraction = position - sourceIndex;
    let mixed = 0;
    for (const channel of sourceChannels) {
      const first = channel[sourceIndex];
      const second = channel[nextIndex];
      mixed += (first + (second - first) * fraction) / sourceChannels.length;
    }
    const clipped = Math.max(-1, Math.min(1, mixed));
    output[index] = clipped < 0 ? Math.round(clipped * 32768) : Math.round(clipped * 32767);
  }
  return output;
}

export function buildPcmWavBlob(segments, targetRate, maxBytes = 48 * 1024 * 1024) {
  if (!Array.isArray(segments) || segments.length === 0 ||
      segments.some(segment => !(segment instanceof Int16Array))) {
    throw new TypeError("segments must be a non-empty array of Int16Array values");
  }
  if (!Number.isInteger(targetRate) || targetRate < 8000 || targetRate > 192000) {
    throw new RangeError("targetRate must be an integer between 8000 and 192000");
  }
  if (!Number.isSafeInteger(maxBytes) || maxBytes < WAV_HEADER_BYTES) {
    throw new RangeError("maxBytes must be a safe integer of at least 44");
  }

  let totalSamples = 0;
  for (const segment of segments) {
    totalSamples += segment.length;
    if (!Number.isSafeInteger(totalSamples) || WAV_HEADER_BYTES + totalSamples * 2 > maxBytes) {
      throw new RangeError("generated WAV exceeds the configured size limit");
    }
  }

  const header = new ArrayBuffer(WAV_HEADER_BYTES);
  const view = new DataView(header);
  const writeText = (offset, value) => {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(offset + index, value.charCodeAt(index));
    }
  };
  const dataBytes = totalSamples * 2;
  writeText(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, "data");
  view.setUint32(40, dataBytes, true);

  const parts = [header];
  for (const segment of segments) {
    parts.push(new Uint8Array(segment.buffer, segment.byteOffset, segment.byteLength));
  }
  return new Blob(parts, { type: "audio/wav" });
}
