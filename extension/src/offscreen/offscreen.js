// OCR runs here, on this device: images are never uploaded.
import Tesseract from "../../vendor/tesseract.esm.min.js";
import { readableParagraphs } from "../core/ocr-blocks.js";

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

chrome.runtime.onMessage.addListener((message, _, reply) => {
  if (message.type !== "offscreen:ocr") return false;
  read(message.image, message.language).then(
    (value) => reply({ ok: true, value }),
    (error) => reply({ ok: false, error: String(error.message ?? error) }),
  );
  return true;
});
