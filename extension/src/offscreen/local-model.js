// Translation on this device. The model is downloaded once and then works offline.
import { env, pipeline } from "../../vendor/transformers.min.js";

const MODEL = "Xenova/opus-mt-en-es";

env.allowLocalModels = false;
env.backends.onnx.wasm.wasmPaths = chrome.runtime.getURL("vendor/ort/");
env.backends.onnx.wasm.numThreads = 1; // extension pages are not cross-origin isolated

let loading = null;
let queue = Promise.resolve(); // one inference at a time

function report(progress) {
  if (progress.status !== "progress_total") return;
  const percent = Math.round(progress.progress);
  chrome.runtime.sendMessage({ type: "modelProgress", percent: percent < 100 ? percent : 0 });
}

function load() {
  loading ??= pipeline("translation", MODEL, { dtype: "q8", progress_callback: report }).catch(
    (error) => {
      loading = null;
      throw error;
    },
  );
  return loading;
}

/** Keeps the lines of the request: the model translates sentence by sentence. */
export function translateLocally(text) {
  const result = queue.then(async () => {
    const translate = await load();
    const output = await translate(text.split("\n"));
    return output.map((line) => line.translation_text).join("\n");
  });
  queue = result.catch(() => {});
  return result;
}
