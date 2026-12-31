const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const active = document.querySelector("#active");
const always = document.querySelector("#always");
const send = async (message) => (await chrome.runtime.sendMessage({ ...message, tab })).value;

async function refresh() {
  const state = await send({ type: "state" });
  active.checked = state.active;
  always.checked = state.always;
}

active.addEventListener("change", async () => {
  await send({ type: "setActive", value: active.checked });
});
always.addEventListener("change", async () => {
  await send({ type: "setAlways", value: always.checked });
  await refresh();
});

await refresh();
