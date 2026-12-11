const SENTENCE_END = new Set(["。", "！", "？", "!", "?", ".", "．", "\n"]);
const SOFT_END = new Set(["、", ",", "；", ";", "：", ":"]);

export function splitNarrationText(text, { maxChars = 160 } = {}) {
  if (typeof text !== "string") throw new TypeError("text must be a string");
  if (!Number.isInteger(maxChars) || maxChars < 32 || maxChars > 2000) {
    throw new RangeError("maxChars must be an integer between 32 and 2000");
  }
  if (!text.length) return [];

  const chars = Array.from(text);
  const chunks = [];
  let start = 0;
  while (start < chars.length) {
    const hardEnd = Math.min(start + maxChars, chars.length);
    if (hardEnd === chars.length) {
      chunks.push(chars.slice(start, hardEnd).join(""));
      break;
    }

    const minEnd = start + Math.floor(maxChars * 0.55);
    let cut = -1;
    for (let i = hardEnd - 1; i >= minEnd; i -= 1) {
      if (SENTENCE_END.has(chars[i])) { cut = i + 1; break; }
    }
    if (cut < 0) {
      for (let i = hardEnd - 1; i >= minEnd; i -= 1) {
        if (SOFT_END.has(chars[i])) { cut = i + 1; break; }
      }
    }
    if (cut < 0) {
      // Keep space-delimited words intact for English and other languages.
      // The whitespace remains in the preceding chunk, so joining chunks
      // reproduces the source text byte-for-byte.
      for (let i = hardEnd - 1; i >= minEnd; i -= 1) {
        if (/\\s/u.test(chars[i])) { cut = i + 1; break; }
      }
    }
    if (cut < 0) cut = hardEnd;
    chunks.push(chars.slice(start, cut).join(""));
    start = cut;
  }
  return chunks;
}
