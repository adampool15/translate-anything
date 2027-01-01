// Connects this frame with the background worker.
{
  const TA = (globalThis.TA ??= {});

  async function ask(message) {
    const response = await chrome.runtime.sendMessage(message);
    if (!response?.ok) throw new Error(response?.error ?? "no response");
    return response.value;
  }

  // After an extension reload the old scripts lose `runtime.id` and must be replaced.
  if (document.body && !TA.alive?.()) {
    TA.alive = () => Boolean(chrome.runtime?.id);
    const page = TA.createPage(document, async (texts) => {
      try {
        return await ask({ type: "translate", texts });
      } catch (error) {
        console.warn("Tradúcelo:", error.message); // Never log page text.
        return [];
      }
    });

    const handlers = {
      apply: ({ active }) => (active ? page.start() : (page.stop(), TA.clearOverlay())),
      bubble: (message) => TA.showBubble(message),
      overlay: (message) => TA.showOverlay(message),
      largest: ({ src }) => TA.largestSource(src),
      clear: () => (TA.clearOverlay(), TA.clearBubble()),
    };

    chrome.runtime.onMessage.addListener((message, _, reply) => {
      const value = handlers[message.type]?.(message);
      reply(message.type === "largest" ? value : true);
    });

    ask({ type: "isActive" }).then((active) => active && page.start(), () => {});
  }
}
