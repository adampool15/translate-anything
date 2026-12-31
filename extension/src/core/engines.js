import { buildUrl, parseResponse } from "./gtx.js";
import { buildMyMemoryUrl, parseMyMemory } from "./mymemory.js";

/** Tries each engine `(text, target) => Promise<string>` in order. */
export function withFallback(engines) {
  return async (text, target) => {
    const failures = [];
    for (const engine of engines) {
      try {
        return await engine(text, target);
      } catch (error) {
        failures.push(error.message);
      }
    }
    throw new Error(failures.join("; "));
  };
}

/** Once a service answers 429, insisting only makes the block longer. */
export function withCooldown(engine, { ms = 10 * 60_000, clock = Date.now } = {}) {
  let resumeAt = 0;
  return async (text, target) => {
    if (clock() < resumeAt) throw new Error("paused after a 429");
    try {
      return await engine(text, target);
    } catch (error) {
      if (error.message.includes("429")) resumeAt = clock() + ms;
      throw error;
    }
  };
}

function httpEngine(name, build, parse) {
  return async (text, target) => {
    const options = { credentials: "omit", signal: AbortSignal.timeout(10000) };
    const response = await fetch(build(text, target), options);
    if (!response.ok) throw new Error(`${name} status ${response.status}`);
    return parse(await response.json());
  };
}

export const onlineEngine = withFallback([
  withCooldown(httpEngine("Google", buildUrl, parseResponse)),
  withCooldown(httpEngine("MyMemory", buildMyMemoryUrl, parseMyMemory)),
]);
