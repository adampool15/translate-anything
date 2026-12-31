import { buildUrl, parseResponse } from "./core/gtx.js";
import { createTranslator } from "./core/translator.js";

async function engine(text) {
  const response = await fetch(buildUrl(text, "es"), { credentials: "omit" });
  if (!response.ok) throw new Error(`engine status ${response.status}`);
  return parseResponse(await response.json());
}

const translate = createTranslator({ engine });
const siteOf = (tab) => new URL(tab.url).hostname;

async function savedSites() {
  const { sites = [] } = await chrome.storage.local.get("sites");
  return sites;
}

// A tab is translated when its top page asks for it, so iframes follow their parent.
async function isActive(tab) {
  const { [`tab${tab.id}`]: chosen } = await chrome.storage.session.get(`tab${tab.id}`);
  // A choice made for one site must not follow the tab to another one.
  if (chosen?.site === siteOf(tab)) return chosen.active;
  return (await savedSites()).includes(siteOf(tab));
}

async function setActive(tab, active) {
  await chrome.storage.session.set({ [`tab${tab.id}`]: { site: siteOf(tab), active } });
  await chrome.tabs.sendMessage(tab.id, { type: "apply", active }).catch(() => {});
}

async function setAlways(tab, always) {
  const others = (await savedSites()).filter((site) => site !== siteOf(tab));
  await chrome.storage.local.set({ sites: always ? [...others, siteOf(tab)] : others });
  await setActive(tab, always);
}

const handlers = {
  translate: ({ texts }) => translate(texts),
  isActive: (_, sender) => isActive(sender.tab),
  state: async ({ tab }) => ({
    active: await isActive(tab),
    always: (await savedSites()).includes(siteOf(tab)),
  }),
  setActive: ({ tab, value }) => setActive(tab, value),
  setAlways: ({ tab, value }) => setAlways(tab, value),
};

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const handler = handlers[message.type];
  if (!handler) return false;
  Promise.resolve(handler(message, sender)).then(
    (value) => reply({ ok: true, value }),
    (error) => reply({ ok: false, error: error.message }),
  );
  return true;
});
