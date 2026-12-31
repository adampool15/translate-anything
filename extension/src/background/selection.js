import { readSettings } from "./settings.js";
import { translateForTab } from "./status.js";
import { ensureInjected } from "./tabs.js";
import { translateTexts } from "./translate.js";

export async function translateSelection(tab, text, frameId = 0) {
  await ensureInjected(tab.id);
  const show = (bubble) =>
    chrome.tabs.sendMessage(tab.id, { type: "bubble", ...bubble }, { frameId });
  const { target } = await readSettings();
  await show({ text, result: "Traduciendo…", target });
  try {
    const [result] = await translateForTab(tab.id, [text], translateTexts);
    await show({ text, result, target });
  } catch (error) {
    await show({ text, result: `No se pudo traducir: ${error.message}`, target });
  }
}
