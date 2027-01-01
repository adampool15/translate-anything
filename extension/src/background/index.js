import { ENGINES, OCR_SOURCES, TARGETS, THEMES } from "../core/languages.js";
import { sendToApp } from "./app-link.js";
import { translateImage } from "./images.js";
import { translateSelection } from "./selection.js";
import { readSettings, siteOf, writeSettings } from "./settings.js";
import { readStatus, translateForTab } from "./status.js";
import { ensureInjected, isActive, setActive, setAlways } from "./tabs.js";
import { translateTexts } from "./translate.js";

const OPTIONS = { target: TARGETS, ocrSource: OCR_SOURCES, engine: ENGINES, theme: THEMES };
// Content scripts live inside web pages, so they only get to ask for translations.
const FOR_PAGES = new Set(["translate", "isActive"]);

const handlers = {
  modelProgress: ({ percent }) => chrome.storage.session.set({ model: percent }),
  translate: ({ texts }, sender) => translateForTab(sender.tab.id, texts, translateTexts),
  isActive: (_, sender) => isActive(sender.tab),
  state: async ({ tab }) => {
    const settings = await readSettings();
    return {
      ...settings,
      ...(await readStatus(tab.id)),
      active: await isActive(tab),
      always: settings.sites.includes(siteOf(tab)),
    };
  },
  setActive: ({ tab, value }) => setActive(tab, value),
  setAlways: ({ tab, value }) => setAlways(tab, value),
  setOption: ({ name, value }) => {
    if (!Object.hasOwn(OPTIONS[name] ?? {}, value)) throw new Error("unknown option");
    return writeSettings({ [name]: value });
  },
  translateScreen: ({ tab }) => void translateImage(tab, ""),
};

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const handler = handlers[message.type];
  const fromExtension = sender.url?.startsWith(chrome.runtime.getURL(""));
  if (!handler || !(fromExtension || FOR_PAGES.has(message.type))) return false;
  Promise.resolve(handler(message, sender)).then(
    (value) => reply({ ok: true, value }),
    (error) => reply({ ok: false, error: error.message }),
  );
  return true;
});

const MENUS = [
  { id: "selection", title: "Traducir selección", contexts: ["selection"] },
  { id: "app", title: "Enviar a la aplicación", contexts: ["selection"] },
  { id: "image", title: "Traducir imagen", contexts: ["image"] },
  { id: "screen", title: "Traducir lo que se ve (imágenes y juegos)", contexts: ["page", "frame"] },
];

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.contextMenus.removeAll();
  MENUS.forEach((menu) => chrome.contextMenus.create(menu));
  // Makes already open tabs work without reloading them.
  for (const tab of await chrome.tabs.query({})) {
    ensureInjected(tab.id).catch(() => {}); // browser pages cannot be scripted
  }
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const actions = {
    selection: () => translateSelection(tab, info.selectionText, info.frameId),
    app: () => sendToApp(tab, info.selectionText, info.frameId),
    image: () => translateImage(tab, info.srcUrl, info.frameId),
    screen: () => translateImage(tab, ""),
  };
  actions[info.menuItemId]?.().catch((error) => console.warn(error.message));
});

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === "translate-screen") translateImage(tab, "");
});
