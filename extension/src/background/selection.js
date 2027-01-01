import { describe } from "../core/dictionary.js";
import { readSettings } from "./settings.js";
import { translateForTab } from "./status.js";
import { ensureInjected } from "./tabs.js";
import { translateTexts } from "./translate.js";

let words = null;

// The dictionary ships with the extension, so it answers even when every engine fails.
async function meaningsOf(text, target) {
  if (target !== "es") return "";
  words ??= fetch(chrome.runtime.getURL("vendor/dict/en-es.json")).then((file) => file.json());
  return describe(await words, text);
}

export async function translateSelection(tab, text, frameId = 0) {
  await ensureInjected(tab.id);
  const show = (bubble) =>
    chrome.tabs.sendMessage(tab.id, { type: "bubble", ...bubble }, { frameId });
  const { target } = await readSettings();
  const meanings = await meaningsOf(text, target).catch(() => "");
  await show({ text, result: "Traduciendo…", target, meanings });
  try {
    const [result] = await translateForTab(tab.id, [text], translateTexts);
    await show({ text, result, target, meanings });
  } catch (error) {
    await show({ text, result: `No se pudo traducir: ${error.message}`, target, meanings });
  }
}
