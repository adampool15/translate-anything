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
