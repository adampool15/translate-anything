import { readSettings, siteOf, writeSettings } from "./settings.js";

const contentFiles = () => chrome.runtime.getManifest().content_scripts[0].js;

async function ping(tabId) {
  try {
    return await chrome.tabs.sendMessage(tabId, { type: "ping" }, { frameId: 0 });
  } catch {
    return false;
  }
}

/** Tabs opened before installing or reloading the extension have no scripts yet. */
export async function ensureInjected(tabId) {
  if (await ping(tabId)) return;
  const target = { tabId, allFrames: true };
  await chrome.scripting.executeScript({ target, files: contentFiles() });
}

// A tab is translated when its top page asks for it, so iframes follow their parent.
export async function isActive(tab) {
  const key = `tab${tab.id}`;
  const { [key]: chosen } = await chrome.storage.session.get(key);
  // A choice made for one site must not follow the tab to another one.
  if (chosen?.site === siteOf(tab)) return chosen.active;
  return (await readSettings()).sites.includes(siteOf(tab));
}

export async function setActive(tab, active) {
  await chrome.storage.session.set({ [`tab${tab.id}`]: { site: siteOf(tab), active } });
  await ensureInjected(tab.id);
  await chrome.tabs.sendMessage(tab.id, { type: "apply", active }).catch(() => {});
}

export async function setAlways(tab, always) {
  const { sites } = await readSettings();
  const others = sites.filter((site) => site !== siteOf(tab));
  await writeSettings({ sites: always ? [...others, siteOf(tab)] : others });
  await setActive(tab, always);
}
