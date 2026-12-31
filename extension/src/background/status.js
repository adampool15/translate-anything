// What happened in each tab, so that a failure is never silent.
const keyOf = (tabId) => `status${tabId}`;

export async function readStatus(tabId) {
  const stored = await chrome.storage.session.get(keyOf(tabId));
  return stored[keyOf(tabId)] ?? { count: 0, error: "" };
}

let queue = Promise.resolve(); // serialises read-modify-write

export function addStatus(tabId, { count = 0, error = "" }) {
  queue = queue.then(async () => {
    const status = await readStatus(tabId);
    const next = { count: status.count + count, error };
    await chrome.storage.session.set({ [keyOf(tabId)]: next });
    await chrome.action.setBadgeText({ tabId, text: error ? "!" : "" });
  });
  return queue;
}

export async function translateForTab(tabId, texts, translate) {
  try {
    const results = await translate(texts);
    await addStatus(tabId, { count: results.length });
    return results;
  } catch (error) {
    await addStatus(tabId, { error: error.message });
    throw error;
  }
}
