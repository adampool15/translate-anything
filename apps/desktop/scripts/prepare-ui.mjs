// The app reuses the extension's core modules instead of copying them by hand.
// Run `npm ci && npm run vendor` in extension/ first.
import { cp, mkdir, rm } from "node:fs/promises";

const extension = new URL("../../../extension/", import.meta.url);
const ui = new URL("../ui/", import.meta.url);
const shared = [
  "dictionary.js", "languages.js", "local-model.js", "local-plan.js",
  "ocr-blocks.js", "ocr-passes.js", "ocr.js", "theme.css", "theme.js",
];

await rm(new URL("src/", ui), { recursive: true, force: true });
await mkdir(new URL("src/core/", ui), { recursive: true });
for (const file of shared) {
  await cp(new URL(`src/core/${file}`, extension), new URL(`src/core/${file}`, ui));
}
await cp(new URL("vendor", extension), new URL("vendor", ui), { recursive: true, force: true });
