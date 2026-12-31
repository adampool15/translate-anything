// OCR and the local model run here: images are never uploaded.
import Tesseract from "../../vendor/tesseract.esm.min.js";
import { readableParagraphs } from "../core/ocr-blocks.js";
import { configureLocalModel, translateLocally } from "../core/local-model.js";

const url = (path) => chrome.runtime.getURL(`vendor/${path}`);
const workers = new Map();

function workerFor(language) {
  if (!workers.has(language)) {
    const created = Tesseract.createWorker(language, 1, {
      workerPath: url("worker.min.js"),
      corePath: url("core"),
      langPath: url("lang"),
      workerBlobURL: false,
    });
    workers.set(language, created);
    created.catch(() => workers.delete(language));
  }
  return workers.get(language);
}

async function read(image, language) {
  const bitmap = await createImageBitmap(await (await fetch(image)).blob());
  const worker = await workerFor(language);
  const { data } = await worker.recognize(image, {}, { blocks: true });
  return { width: bitmap.width, paragraphs: readableParagraphs(data.blocks, language) };
}

configureLocalModel({
  wasmPaths: chrome.runtime.getURL("vendor/ort/"),
  progress: (percent) => chrome.runtime.sendMessage({ type: "modelProgress", percent }),
});

const handlers = {
  "offscreen:ocr": ({ image, language }) => read(image, language),
  "offscreen:translate": ({ text }) => translateLocally(text),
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
