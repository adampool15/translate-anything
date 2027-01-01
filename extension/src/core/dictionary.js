// Offline English to Spanish dictionary (FreeDict), keyed by lowercase word.
const ENDINGS = [
  [/ies$/, "y"], [/es$/, ""], [/s$/, ""], [/ied$/, "y"], [/ed$/, ""], [/d$/, ""],
  [/ing$/, ""], [/ing$/, "e"], [/([a-z])\1(ed|ing)$/, "$1"],
];

/** The word to look up, or null when the selection is not a single English word. */
export function singleWord(text) {
  const word = text.trim().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "").toLowerCase();
  return /^[a-z]+(['-][a-z]+)*$/.test(word) ? word : null;
}

export function lookup(words, word) {
  const forms = [word, ...ENDINGS.filter(([end]) => end.test(word)).map(([e, to]) => word.replace(e, to))];
  const found = forms.find((form) => Object.hasOwn(words, form));
  return found ? { word: found, meaning: words[found] } : null;
}

/** Text shown next to a translation; empty when there is nothing to add. */
export function describe(words, text) {
  const word = singleWord(text);
  const entry = word && lookup(words, word);
  return entry ? `${entry.word}: ${entry.meaning}` : "";
}
