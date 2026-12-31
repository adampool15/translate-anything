// Connects the page translator of this frame with the background worker.
(() => {
  async function ask(message) {
    const response = await chrome.runtime.sendMessage(message);
    if (!response?.ok) throw new Error(response?.error ?? "no response");
    return response.value;
  }

  if (!document.body) return;
  const page = Nomas.createPage(document, async (texts) => {
    try {
      return await ask({ type: "translate", texts });
    } catch (error) {
      console.warn("Nomás:", error.message); // Never log page text.
      return [];
    }
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "apply") message.active ? page.start() : page.stop();
  });

  ask({ type: "isActive" }).then((active) => active && page.start(), () => {});
})();
