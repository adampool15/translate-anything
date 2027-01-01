// Reads the text inside an image, on this device.
import Tesseract from "../../vendor/tesseract.esm.min.js";
import { readableParagraphs } from "./ocr-blocks.js";

const SMALL_WIDTH = 1200; // below this, letters are often too small to be recognised

async function enlarge(image) {
  const bitmap = await createImageBitmap(await (await fetch(image)).blob());
  const scale = bitmap.width < SMALL_WIDTH ? 2 : 1;
  const canvas = new OffscreenCanvas(bitmap.width * scale, bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return { width: canvas.width, blob: await canvas.convertToBlob() };
}

/** `vendor` is the URL of the folder that holds the Tesseract files. */
export function createReader(vendor) {
  const workers = new Map();
  function workerFor(language) {
    if (!workers.has(language)) {
      const created = Tesseract.createWorker(language, 1, {
        workerPath: `${vendor}worker.min.js`,
        corePath: `${vendor}core`,
        langPath: `${vendor}lang`,
        workerBlobURL: false,
      });
      workers.set(language, created);
      created.catch(() => workers.delete(language));
    }
    return workers.get(language);
  }

  /** Box positions are relative to the returned width. */
  return async (image, language) => {
    const { width, blob } = await enlarge(image);
    const worker = await workerFor(language);
    const { data } = await worker.recognize(blob, {}, { blocks: true });
    return { width, paragraphs: readableParagraphs(data.blocks, language) };
  };
}
