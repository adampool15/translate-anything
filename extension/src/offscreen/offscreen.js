// OCR and the local model run here: images are never uploaded.
import { createReader } from "../core/ocr.js";
import { configureLocalModel, translateLocally } from "../core/local-model.js";

const read = createReader(chrome.runtime.getURL("vendor/"));

configureLocalModel({
  wasmPaths: chrome.runtime.getURL("vendor/ort/"),
  progress: (percent) => chrome.runtime.sendMessage({ type: "modelProgress", percent }),
});

const handlers = {
  "offscreen:ocr": ({ image, language }) => read(image, language),
  "offscreen:translate": ({ text, target }) => translateLocally(text, target),
};

chrome.runtime.onMessage.addListener((message, _, reply) => {
  const handler = handlers[message.type];
  if (!handler) return false;
  handler(message).then(
    (value) => reply({ ok: true, value }),
    (error) => reply({ ok: false, error: String(error.message ?? error) }),
  );
  return true;
});
