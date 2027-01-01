// Hands a selection to the desktop app through Chrome native messaging.
import { ensureInjected } from "./tabs.js";

const HOST = "io.github.adampool15.translateanything";

export async function sendToApp(tab, text, frameId = 0) {
  try {
    await chrome.runtime.sendNativeMessage(HOST, { text });
  } catch {
    await ensureInjected(tab.id);
    const result = "No encontré la aplicación. Instálala y ábrela una vez.";
    await chrome.tabs.sendMessage(tab.id, { type: "bubble", text, result }, { frameId });
  }
}
