import { OCR_SOURCES } from "../core/languages.js";
import { askOffscreen } from "./offscreen.js";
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

async function bestVersion(tab, src, frameId) {
  const largest = await chrome.tabs.sendMessage(tab.id, { type: "largest", src }, { frameId });
  return toDataUrl(largest || src).catch(() => toDataUrl(src));
}

// Our own boxes must not be read again as part of the page.
async function captureScreen(tab) {
  await chrome.tabs.sendMessage(tab.id, { type: "clear" }).catch(() => {});
  await new Promise((resolve) => setTimeout(resolve, 150));
  return chrome.tabs.captureVisibleTab(tab.windowId);
}

async function readText(image) {
  const { ocrSource } = await readSettings();
  const read = await askOffscreen({ type: "offscreen:ocr", image, language: ocrSource });
  return { ...read, language: OCR_SOURCES[ocrSource] };
}

/** `src` empty means the visible part of the tab, which covers canvas games. */
export async function translateImage(tab, src, frameId = 0) {
  await ensureInjected(tab.id);
  const show = (overlay) =>
    chrome.tabs.sendMessage(tab.id, { type: "overlay", src, ...overlay }, { frameId });
  try {
    const image = src ? await bestVersion(tab, src, frameId) : await captureScreen(tab);
    await show({ notice: "Leyendo la imagen…" });
    const { width, paragraphs, language } = await readText(image);
    if (!paragraphs.length) {
      const hint = "Si está en otro idioma, cámbialo en «Texto en imágenes» del panel.";
      return await show({ notice: `No encontré texto en ${language.toLowerCase()}. ${hint}` });
    }
    const texts = paragraphs.map((paragraph) => paragraph.text);
    const results = await translateForTab(tab.id, texts, translateTexts);
    const boxes = paragraphs.map(({ box }, index) => ({ ...box, text: results[index] }));
    await show({ width, boxes });
  } catch (error) {
    await addStatus(tab.id, { error: error.message });
    await show({ notice: `No se pudo traducir la imagen: ${error.message}` });
  }
}
