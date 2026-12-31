// The bundled model only translates English to Spanish.
const OTHER_SCRIPTS =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Cyrillic}]/u;

export function checkLocalSupport(text, target) {
  if (target !== "es") throw new Error("the local model only translates into Spanish");
  if (OTHER_SCRIPTS.test(text)) throw new Error("the local model only translates from English");
}
