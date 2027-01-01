// Copies the OCR engine and language data next to the extension: MV3 forbids remote code.
import { cp, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { buildDictionary } from "./dictionary.mjs";
import { OCR_SOURCES } from "../src/core/languages.js";

const at = (path) => new URL(`../${path}`, import.meta.url);
await rm(at("vendor"), { recursive: true, force: true });
await mkdir(at("vendor/core"), { recursive: true });
await mkdir(at("vendor/lang"), { recursive: true });

for (const file of ["tesseract.esm.min.js", "worker.min.js"]) {
  await cp(at(`node_modules/tesseract.js/dist/${file}`), at(`vendor/${file}`));
}
for (const variant of ["", "-simd", "-relaxedsimd"]) {
  const file = `tesseract-core${variant}-lstm.wasm.js`;
  await cp(at(`node_modules/tesseract.js-core/${file}`), at(`vendor/core/${file}`));
}
await mkdir(at("vendor/ort"), { recursive: true });
await cp(
  at("node_modules/@huggingface/transformers/dist/transformers.min.js"),
  at("vendor/transformers.min.js"),
);
for (const extension of ["mjs", "wasm"]) {
  const file = `ort-wasm-simd-threaded.asyncify.${extension}`;
  await cp(at(`node_modules/onnxruntime-web/dist/${file}`), at(`vendor/ort/${file}`));
}
for (const language of Object.keys(OCR_SOURCES)) {
  const file = `${language}.traineddata.gz`;
  const source = at(`node_modules/@tesseract.js-data/${language}/4.0.0_best_int/${file}`);
  await cp(source, at(`vendor/lang/${file}`));
}
await mkdir(at("vendor/dict"), { recursive: true });
await buildDictionary(fileURLToPath(at("vendor/dict/en-es.json")));
