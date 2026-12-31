// The app reuses the extension's language list and local model instead of copying them by hand.
// Run `npm ci && npm run vendor` in extension/ first.
import { cp, mkdir } from "node:fs/promises";

const extension = new URL("../../../extension/", import.meta.url);
const ui = new URL("../ui/", import.meta.url);

await mkdir(new URL("src/core/", ui), { recursive: true });
for (const file of ["languages.js", "local-support.js", "local-model.js"]) {
  await cp(new URL(`src/core/${file}`, extension), new URL(`src/core/${file}`, ui));
}
for (const path of ["vendor/ort", "vendor/transformers.min.js"]) {
  await cp(new URL(path, extension), new URL(path, ui), { recursive: true });
}
