// Turns OCR output into the paragraphs worth translating.
const MIN_CONFIDENCE = 55;
const WITHOUT_SPACES = new Set(["chi_sim", "jpn"]);
const HAS_WORD = /\p{L}{2}|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

function clean(text, language) {
  const line = text.replace(/\s+/g, " ").trim();
  return WITHOUT_SPACES.has(language) ? line.replace(/ /g, "") : line;
}

export function readableParagraphs(blocks, language) {
  return (blocks ?? [])
    .flatMap((block) => block.paragraphs)
    .filter((paragraph) => paragraph.confidence >= MIN_CONFIDENCE)
    .map(({ text, bbox }) => ({
      text: clean(text, language),
      box: { x: bbox.x0, y: bbox.y0, width: bbox.x1 - bbox.x0, height: bbox.y1 - bbox.y0 },
    }))
    .filter((paragraph) => HAS_WORD.test(paragraph.text));
}
