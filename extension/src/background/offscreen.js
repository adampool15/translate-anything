// The offscreen document runs what a service worker cannot: OCR and the local model.
let creating = null;

async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  creating ??= chrome.offscreen
    .createDocument({
      url: "src/offscreen/offscreen.html",
      reasons: ["WORKERS"],
      justification: "Read images and translate on this device",
    })
    .finally(() => (creating = null));
  await creating;
}

export async function askOffscreen(message) {
  await ensureOffscreen();
  const response = await chrome.runtime.sendMessage(message);
  if (!response?.ok) throw new Error(response?.error ?? "the local engine did not answer");
  return response.value;
}
