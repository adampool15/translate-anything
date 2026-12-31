import { onlineEngine } from "../core/engines.js";
import { createTranslator } from "../core/translator.js";
import { readSettings } from "./settings.js";

const translators = new Map(); // one cache per target language

export async function translateTexts(texts) {
  const { target } = await readSettings();
  if (!translators.has(target)) {
    const engine = (text) => onlineEngine(text, target);
    translators.set(target, createTranslator({ engine, maxChars: 1000 }));
  }
  return translators.get(target)(texts);
}
