export const WAV_HEADER_BYTES = 44;
export const DEFAULT_MAX_WAV_BYTES = 48 * 1024 * 1024;

export function encodeFloat32ToPcm16(samples) {
  if (!samples || typeof samples.length !== "number") throw new TypeError("samples must be array-like");
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i += 1) {
    const value = Math.max(-1, Math.min(1, Number(samples[i]) || 0));
    pcm[i] = value < 0 ? Math.round(value * 32768) : Math.round(value * 32767);
  }
  return pcm;
}

export function buildPcmWavBlob(pcmChunks, sampleRate = 24000, maxBytes = DEFAULT_MAX_WAV_BYTES) {
  if (!Number.isInteger(sampleRate) || sampleRate < 1) throw new RangeError("sampleRate must be a positive integer");
  if (!Array.isArray(pcmChunks)) throw new TypeError("pcmChunks must be an array");
  let sampleCount = 0;
  for (const chunk of pcmChunks) {
    if (!(chunk instanceof Int16Array)) throw new TypeError("every PCM chunk must be Int16Array");
    sampleCount += chunk.length;
    if (!Number.isSafeInteger(sampleCount)) throw new RangeError("sample count exceeds safe integer range");
  }
  const dataBytes = sampleCount * 2;
  const totalBytes = WAV_HEADER_BYTES + dataBytes;
  if (!Number.isSafeInteger(totalBytes) || totalBytes > maxBytes || dataBytes > 0xffffffff - 36) {
    throw new RangeError("Combined WAV exceeds the configured export size limit. Split the project into smaller exports.");
  }
  const header = new ArrayBuffer(WAV_HEADER_BYTES);
  const view = new DataView(header);
  const text = (offset, value) => { for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i)); };
  text(0, "RIFF"); view.setUint32(4, 36 + dataBytes, true); text(8, "WAVE"); text(12, "fmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, dataBytes, true);
  return new Blob([header, ...pcmChunks], { type: "audio/wav" });
}

const encoder = new TextEncoder();
const u16 = n => [n & 255, (n >>> 8) & 255];
const u32 = n => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];

async function crc32Blob(blob) {
  let crc = -1;
  const step = 1024 * 1024;
  for (let offset = 0; offset < blob.size; offset += step) {
    const bytes = new Uint8Array(await blob.slice(offset, Math.min(blob.size, offset + step)).arrayBuffer());
    for (let i = 0; i < bytes.length; i += 1) {
      crc ^= bytes[i];
      for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
  }
  return (crc ^ -1) >>> 0;
}

export async function zipStoreBlobEntries(entries) {
  if (!Array.isArray(entries) || entries.length > 0xffff) throw new RangeError("ZIP entry count exceeds ZIP32 limits");
  const localParts = [], centralParts = [];
  let offset = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const data = entry.data instanceof Blob ? entry.data : new Blob([entry.data]);
    if (name.length > 0xffff || data.size > 0xffffffff) throw new RangeError("ZIP entry exceeds ZIP32 limits");
    const crc = await crc32Blob(data);
    const local = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(data.size), ...u32(data.size), ...u16(name.length), ...u16(0), ...name]);
    localParts.push(local, data);
    const central = new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(data.size), ...u32(data.size), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset), ...name]);
    centralParts.push(central);
    offset += local.length + data.size;
    if (offset > 0xffffffff) throw new RangeError("ZIP archive exceeds ZIP32 limits");
  }
  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(entries.length), ...u16(entries.length), ...u32(centralSize), ...u32(offset), ...u16(0)]);
  return new Blob([...localParts, ...centralParts, end], { type: "application/zip" });
}

export function splitPcmChunksIntoWavBlobs(pcmChunks, sampleRate = 24000, maxBytes = DEFAULT_MAX_WAV_BYTES) {
  if (!Array.isArray(pcmChunks)) throw new TypeError("pcmChunks must be an array");
  if (!Number.isSafeInteger(maxBytes) || maxBytes < WAV_HEADER_BYTES + 2) throw new RangeError("maxBytes must allow a WAV header and at least one sample");
  const maxSamples = Math.floor((maxBytes - WAV_HEADER_BYTES) / 2);
  const parts = [];
  let current = [], currentSamples = 0;
  const flush = () => {
    if (currentSamples) parts.push(buildPcmWavBlob(current, sampleRate, maxBytes));
    current = [];
    currentSamples = 0;
  };
  for (const chunk of pcmChunks) {
    if (!(chunk instanceof Int16Array)) throw new TypeError("every PCM chunk must be Int16Array");
    let offset = 0;
    while (offset < chunk.length) {
      const take = Math.min(maxSamples - currentSamples, chunk.length - offset);
      current.push(chunk.subarray(offset, offset + take));
      currentSamples += take;
      offset += take;
      if (currentSamples === maxSamples) flush();
    }
  }
  flush();
  return parts;
}
