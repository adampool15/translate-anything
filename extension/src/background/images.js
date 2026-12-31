import { readSettings } from "./settings.js";
import { addStatus, translateForTab } from "./status.js";
import { ensureInjected } from "./tabs.js";
import { translateTexts } from "./translate.js";

async function toDataUrl(url) {
  if (url.startsWith("data:")) return url;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`image status ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  for (let at = 0; at < bytes.length; at += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  }
  return `data:${response.headers.get("content-type")};base64,${btoa(binary)}`;
}

let creating = null;

// Our own boxes must not be read again as part of the page.
async function captureScreen(tab) {
  await chrome.tabs.sendMessage(tab.id, { type: "clear" }).catch(() => {});
  await new Promise((resolve) => setTimeout(resolve, 150));
  return chrome.tabs.captureVisibleTab(tab.windowId);
}

async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  creating ??= chrome.offscreen
    .createDocument({
      url: "src/offscreen/offscreen.html",
      reasons: ["WORKERS"],
      justification: "Read text inside images on this device",
    })
    .finally(() => (creating = null));
  await creating;
}

async function readText(image) {
  await ensureOffscreen();
  const { ocrSource } = await readSettings();
  const message = { type: "offscreen:ocr", image, language: ocrSource };
  const response = await chrome.runtime.sendMessage(message);
  if (!response?.ok) throw new Error(response?.error ?? "OCR did not answer");
  return response.value;
}

/** `src` empty means the visible part of the tab, which covers canvas games. */
export async function translateImage(tab, src, frameId = 0) {
  await ensureInjected(tab.id);
  const show = (overlay) =>
    chrome.tabs.sendMessage(tab.id, { type: "overlay", src, ...overlay }, { frameId });
  try {
    const image = src ? await toDataUrl(src) : await captureScreen(tab);
    await show({ notice: "Leyendo la imagen…" });
    const { width, paragraphs } = await readText(image);
    if (!paragraphs.length) return await show({ notice: "No encontré texto en la imagen." });
    const texts = paragraphs.map((paragraph) => paragraph.text);
    const results = await translateForTab(tab.id, texts, translateTexts);
    const boxes = paragraphs.map(({ box }, index) => ({ ...box, text: results[index] }));
    await show({ width, boxes });
  } catch (error) {
    await addStatus(tab.id, { error: error.message });
    await show({ notice: `No se pudo traducir la imagen: ${error.message}` });
  }
}
