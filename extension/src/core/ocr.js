// Reads the text inside an image, on this device.
import Tesseract from "../../vendor/tesseract.esm.min.js";
import { readableLines, toParagraphs } from "./ocr-blocks.js";
import { PASSES, mergePasses, scaleFor } from "./ocr-passes.js";

async function open(image) {
  const bitmap = await createImageBitmap(await (await fetch(image)).blob());
  const scale = scaleFor(bitmap.width, bitmap.height);
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  return { canvas, context, original: context.getImageData(0, 0, width, height) };
}

function prepare({ canvas, context, original }, pass) {
  const copy = new ImageData(original.data.slice(), original.width, original.height);
  pass?.(copy.data);
  context.putImageData(copy, 0, 0);
  return canvas.convertToBlob();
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
    const opened = await open(image);
    const worker = await workerFor(language);
    const found = [];
    for (const pass of Object.values(PASSES)) {
      const { data } = await worker.recognize(await prepare(opened, pass), {}, { blocks: true });
      found.push(readableLines(data.blocks));
    }
    return { width: opened.canvas.width, paragraphs: toParagraphs(mergePasses(found), language) };
  };
}
