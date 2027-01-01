// Translation on this device. Each model is downloaded once and then works offline.
import { env, pipeline } from "../../vendor/transformers.min.js";
import { localPlan } from "./local-plan.js";

env.allowLocalModels = false;
env.backends.onnx.wasm.numThreads = 1; // extension pages are not cross-origin isolated

const loaded = new Map(); // one pipeline per language pair
let queue = Promise.resolve(); // one inference at a time

let onProgress = () => {};

/** `wasmPaths` is where the runtime files live; `progress` receives 1..99, then 0 when done. */
export function configureLocalModel({ wasmPaths, progress }) {
  env.backends.onnx.wasm.wasmPaths = wasmPaths;
  onProgress = progress;
}

function report(event) {
  if (event.status !== "progress_total") return;
  const percent = Math.round(event.progress);
  onProgress(percent < 100 ? percent : 0);
}

function load(pair) {
  if (!loaded.has(pair)) {
    const options = { dtype: "q8", progress_callback: report };
    const model = pipeline("translation", `Xenova/opus-mt-${pair}`, options);
    loaded.set(pair, model);
    model.catch(() => loaded.delete(pair));
  }
  return loaded.get(pair);
}

/** Keeps the lines of the request: the model translates sentence by sentence. */
export function translateLocally(text, target) {
  const pairs = localPlan(text, target);
  const result = queue.then(async () => {
    let lines = text.split("\n");
    for (const pair of pairs) {
      const translate = await load(pair);
      lines = (await translate(lines)).map((line) => line.translation_text);
    }
    return lines.join("\n");
  });
  queue = result.catch(() => {});
  return result;
}
