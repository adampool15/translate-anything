/** Groups texts so that each group, joined by newlines, fits in one request. */
export function makeBatches(texts, maxChars) {
  const batches = [];
  let size = Infinity;
  for (const text of texts) {
    if (size + 1 + text.length > maxChars) {
      batches.push([text]);
      size = text.length;
    } else {
      batches.at(-1).push(text);
      size += 1 + text.length;
    }
  }
  return batches;
}

/** Breaks a text that does not fit in one request, preferably at sentence ends. */
export function splitLong(text, maxChars) {
  const pieces = [];
  let rest = text;
  while (rest.length > maxChars) {
    const head = rest.slice(0, maxChars + 1);
    const sentence = Math.max(...[". ", "! ", "? ", "。"].map((mark) => head.lastIndexOf(mark)));
    const space = head.lastIndexOf(" ");
    const cut = sentence > 0 ? sentence + 1 : space > 0 ? space : maxChars;
    pieces.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  return rest ? [...pieces, rest] : pieces;
}
