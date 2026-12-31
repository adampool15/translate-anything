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

function httpEngine(name, build, parse) {
  return async (text, target) => {
    const options = { credentials: "omit", signal: AbortSignal.timeout(10000) };
    const response = await fetch(build(text, target), options);
    if (!response.ok) throw new Error(`${name} status ${response.status}`);
    return parse(await response.json());
  };
}

export const onlineEngine = withFallback([
  httpEngine("Google", buildUrl, parseResponse),
  httpEngine("MyMemory", buildMyMemoryUrl, parseMyMemory),
]);
