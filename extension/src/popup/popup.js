import { applyTheme } from "../core/theme.js";
import { ENGINES, OCR_SOURCES, TARGETS, THEMES } from "../core/languages.js";

const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const $ = (id) => document.querySelector(`#${id}`);

function fail(message) {
  $("status").textContent = message;
  $("status").classList.add("error");
}

async function send(message) {
  const response = await chrome.runtime.sendMessage({ ...message, tab });
  if (!response?.ok) throw new Error(response?.error ?? "sin respuesta");
  return response.value;
}

async function refresh() {
  const state = await send({ type: "state" });
  for (const id of ["active", "always"]) $(id).checked = state[id];
  for (const id of ["target", "ocrSource", "engine", "theme"]) $(id).value = state[id];
  applyTheme(state.theme);
  $("status").classList.toggle("error", Boolean(state.error));
  const { model } = await chrome.storage.session.get("model");
  $("status").textContent = model
    ? `Descargando el modelo local: ${model} %`
    : state.error
      ? `Error: ${state.error}`
      : `Textos traducidos: ${state.count}`;
}

const run = (action) => action().catch((error) => fail(`Error: ${error.message}`));

for (const [id, options] of [
  ["target", TARGETS], ["ocrSource", OCR_SOURCES], ["engine", ENGINES], ["theme", THEMES],
]) {
  $(id).append(...Object.entries(options).map(([value, label]) => new Option(label, value)));
  $(id).addEventListener("change", () =>
    run(async () => {
      await send({ type: "setOption", name: id, value: $(id).value });
      if (id === "theme") applyTheme($(id).value);
    }),
  );
}
for (const [id, type] of [["active", "setActive"], ["always", "setAlways"]]) {
  $(id).addEventListener("change", () =>
    run(async () => {
      await send({ type, value: $(id).checked });
      await refresh();
    }),
  );
}
$("screen").addEventListener("click", () =>
  run(async () => {
    await send({ type: "translateScreen" });
    window.close();
  }),
);

if (/^https?:|^file:/.test(tab.url ?? "")) {
  run(refresh);
  setInterval(() => run(refresh), 1000);
} else {
  fail("El navegador no permite traducir esta página interna.");
}
