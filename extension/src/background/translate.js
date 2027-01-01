import { onlineEngine, withFallback } from "../core/engines.js";
import { createTranslator } from "../core/translator.js";
import { askOffscreen } from "./offscreen.js";
import { readSettings } from "./settings.js";

const translators = new Map(); // one cache per engine choice and target language

async function localEngine(text, target) {
  return askOffscreen({ type: "offscreen:translate", text, target });
}

const ENGINE_BY_CHOICE = {
  auto: withFallback([onlineEngine, localEngine]),
  local: localEngine,
};

export async function translateTexts(texts) {
  const { target, engine } = await readSettings();
  const key = `${engine}:${target}`;
  if (!translators.has(key)) {
    const translate = (text) => ENGINE_BY_CHOICE[engine](text, target);
    translators.set(key, createTranslator({ engine: translate, maxChars: 1000 }));
  }
  return translators.get(key)(texts);
}
