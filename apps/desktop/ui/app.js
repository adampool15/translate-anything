import { ENGINES, TARGETS } from "./src/core/languages.js";
import { configureLocalModel, translateLocally } from "./src/core/local-model.js";
import { checkLocalSupport } from "./src/core/local-support.js";

const $ = (id) => document.getElementById(id);
const { invoke } = window.__TAURI__.core;
const { listen } = window.__TAURI__.event;

function say(message, isError = false) {
  $("status").textContent = message;
  $("status").classList.toggle("error", isError);
}

configureLocalModel({
  wasmPaths: new URL("vendor/ort/", location.href).href,
  progress: (percent) => say(percent ? `Descargando el modelo local: ${percent} %` : "Traduciendo…"),
});

for (const [id, options] of [["target", TARGETS], ["engine", ENGINES]]) {
  $(id).append(...Object.entries(options).map(([value, label]) => new Option(label, value)));
  $(id).value = localStorage.getItem(id) ?? $(id).value;
  $(id).addEventListener("change", () => localStorage.setItem(id, $(id).value));
}

async function onThisDevice(text, target) {
  checkLocalSupport(text, target);
  return { result: await translateLocally(text), from: "Traducido en tu equipo" };
}

async function translateText(text, target) {
  if ($("engine").value === "local") return onThisDevice(text, target);
  try {
    return { result: await invoke("translate", { text, target }), from: "Traducido en línea" };
  } catch (online) {
    return onThisDevice(text, target).catch(() => {
      throw new Error(online);
    });
  }
}

let latest = 0;

async function run() {
  const text = $("source").value.trim();
  if (!text) return;
  const turn = ++latest;
  say("Traduciendo…");
  try {
    const { result, from } = await translateText(text, $("target").value);
    if (turn !== latest) return; // a newer request replaced this one
    $("result").textContent = result;
    say(from);
  } catch (error) {
    if (turn === latest) say(error.message, true);
  }
}

$("translate").addEventListener("click", run);
$("source").addEventListener("keydown", (event) => {
  if (event.key === "Enter" && event.ctrlKey) run();
});
$("copy").addEventListener("click", () => navigator.clipboard.writeText($("result").textContent));
$("speak").addEventListener("click", () => {
  speechSynthesis.cancel();
  const speech = new SpeechSynthesisUtterance($("result").textContent);
  speech.lang = $("target").value;
  speechSynthesis.speak(speech);
});

listen("selection", ({ payload }) => {
  if (!payload) return say("No había texto seleccionado.", true);
  $("source").value = payload;
  run();
});
