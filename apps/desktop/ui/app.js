import { readScreen } from "./screen.js";
import { describe } from "./src/core/dictionary.js";
import { ENGINES, OCR_SOURCES, TARGETS, THEMES } from "./src/core/languages.js";
import { configureLocalModel, translateLocally } from "./src/core/local-model.js";
import { applyTheme } from "./src/core/theme.js";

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

const CHOICES = { target: TARGETS, engine: ENGINES, ocrSource: OCR_SOURCES, theme: THEMES };
for (const [id, options] of Object.entries(CHOICES)) {
  $(id).append(...Object.entries(options).map(([value, label]) => new Option(label, value)));
  $(id).value = localStorage.getItem(id) ?? $(id).value;
  $(id).addEventListener("change", () => {
    localStorage.setItem(id, $(id).value);
    applyTheme($("theme").value);
  });
}
applyTheme($("theme").value);

async function onThisDevice(text, target) {
  return { result: await translateLocally(text, target), from: "Traducido en tu equipo" };
}

async function translateText(text, target = $("target").value) {
  if ($("engine").value === "local") return onThisDevice(text, target);
  try {
    return { result: await invoke("translate", { text, target }), from: "Traducido en línea" };
  } catch (online) {
    return onThisDevice(text, target).catch(() => {
      throw new Error(online);
    });
  }
}

let words = null;

async function meanings(text) {
  if ($("target").value !== "es") return "";
  words ??= fetch("vendor/dict/en-es.json").then((file) => file.json());
  return describe(await words, text);
}

let latest = 0;

async function run() {
  const text = $("source").value.trim();
  if (!text) return;
  const turn = ++latest;
  say("Traduciendo…");
  $("meanings").textContent = await meanings(text).catch(() => "");
  try {
    const { result, from } = await translateText(text);
    if (turn !== latest) return; // a newer request replaced this one
    $("result").textContent = result;
    say(from);
  } catch (error) {
    if (turn === latest) say(error.message, true);
  }
}

function take(text) {
  $("source").value = text;
  document.body.classList.remove("reading");
  $("screen").hidden = true;
  run();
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
  take(payload);
});
listen("screen", ({ payload }) => {
  if (!payload) return say("No pude capturar la pantalla.", true);
  readScreen(payload, $("ocrSource").value, translateText, say).catch((error) =>
    say(error.message, true),
  );
});
invoke("pending_text").then((text) => text && take(text));
