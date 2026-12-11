export const MAX_COMBINED_WAV_BYTES = 48 * 1024 * 1024;
export const WAV_HEADER_BYTES = 44;

export function pcmWavByteLength(sampleCount) {
  if (!Number.isSafeInteger(sampleCount) || sampleCount < 0) {
    throw new RangeError("sampleCount must be a non-negative safe integer");
  }
  const bytes = WAV_HEADER_BYTES + sampleCount * 2;
  if (!Number.isSafeInteger(bytes)) {
    throw new RangeError("PCM WAV size exceeds the safe integer range");
  }
  return bytes;
}

export function assertPcmWavSize(sampleCount, maxBytes = MAX_COMBINED_WAV_BYTES) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < WAV_HEADER_BYTES) {
    throw new RangeError("maxBytes must be a safe integer of at least 44");
  }
  const bytes = pcmWavByteLength(sampleCount);
  if (bytes > maxBytes) {
    throw new RangeError("Combined WAV exceeds the 48 MiB iPhone export safety limit. Split the project into smaller exports.");
  }
  return bytes;
}
