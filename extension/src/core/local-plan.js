// Which local models turn a text into the target language. Non-English goes through English.
const SCRIPTS = [
  [/[\p{Script=Hiragana}\p{Script=Katakana}]/u, "ja-en"], // before Han: Japanese mixes both
  [/\p{Script=Han}/u, "zh-en"],
  [/\p{Script=Hangul}/u, "ko-en"],
  [/\p{Script=Cyrillic}/u, "ru-en"],
];

export function localPlan(text, target) {
  const toEnglish = SCRIPTS.find(([script]) => script.test(text))?.[1];
  const plan = toEnglish ? [toEnglish] : [];
  if (target === "es") return [...plan, "en-es"];
  if (target === "en" && toEnglish) return plan;
  throw new Error("the local models only translate into Spanish or English");
}
