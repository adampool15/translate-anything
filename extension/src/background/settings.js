const DEFAULTS = { sites: [], target: "es", ocrSource: "eng" };

export const siteOf = (tab) => new URL(tab.url).hostname;

export const readSettings = () => chrome.storage.local.get(DEFAULTS);
export const writeSettings = (changes) => chrome.storage.local.set(changes);
