import { makeBatches, splitLong } from "./batch.js";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Cache, single-flight and rate limit around an engine `(text) => Promise<string>`. */
export function createTranslator({
  engine,
  maxChars = 1500,
  intervalMs = 150,
  cacheSize = 5000,
  clock = Date.now,
  sleep = wait,
}) {
  const results = new Map(); // text -> Promise, so concurrent callers share it
  let nextSlot = 0;

  async function call(text) {
    const now = clock();
    const start = Math.max(now, nextSlot);
    nextSlot = start + intervalMs;
    if (start > now) await sleep(start - now);
    return engine(text);
  }

  async function translateBatch(batch) {
    if (batch[0].length > maxChars) {
      const pieces = await Promise.all(splitLong(batch[0], maxChars).map(call));
      return [pieces.join(" ")];
    }
    const lines = (await call(batch.join("\n"))).split("\n");
    if (lines.length === batch.length) return lines;
    return Promise.all(batch.map(call));
  }

  function remember(batch) {
    const pending = translateBatch(batch);
    batch.forEach((text, index) => {
      const result = pending.then((lines) => lines[index]);
      results.set(text, result);
      result.catch(() => results.delete(text));
    });
  }

  function trim() {
    for (const key of results.keys()) {
      if (results.size <= cacheSize) return;
      results.delete(key);
    }
  }

  return async function translate(texts) {
    const missing = [...new Set(texts)].filter((text) => !results.has(text));
    makeBatches(missing, maxChars).forEach(remember);
    const wanted = texts.map((text) => results.get(text));
    trim();
    return Promise.all(wanted);
  };
}
