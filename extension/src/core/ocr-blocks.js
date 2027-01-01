// Turns OCR output into lines, and lines into the paragraphs worth translating.
const MIN_CONFIDENCE = 55;
// All three are measured in line heights.
const COLUMN_GAP = 1.5;
const PARAGRAPH_GAP = 1.2;
const HEADING_RATIO = 1.6;
// Two letters alone are usually noise, unless they were read very clearly ("OK", "NO").
const SHORT_CONFIDENCE = 85;
const WITHOUT_SPACES = new Set(["chi_sim", "jpn"]);
const WORDS = /\p{L}{2,}|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu;
const LONG_WORD = /\p{L}{3}|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

const toBox = ({ x0, y0, x1, y1 }) => ({ x: x0, y: y0, width: x1 - x0, height: y1 - y0 });

function around(boxes) {
  const x = Math.min(...boxes.map((box) => box.x));
  const y = Math.min(...boxes.map((box) => box.y));
  const right = Math.max(...boxes.map((box) => box.x + box.width));
  const bottom = Math.max(...boxes.map((box) => box.y + box.height));
  return { x, y, width: right - x, height: bottom - y };
}

// Text from neighbouring columns often comes as one line with a wide gap in the middle.
function splitColumns(words) {
  const gap = COLUMN_GAP * Math.max(...words.map(({ box }) => box.height));
  const columns = [];
  for (const word of words.sort((a, b) => a.box.x - b.box.x)) {
    const last = columns.at(-1)?.at(-1)?.box;
    if (last && word.box.x - (last.x + last.width) <= gap) columns.at(-1).push(word);
    else columns.push([word]);
  }
  return columns;
}

// The median ignores the word whose box swallowed part of the background.
const medianHeight = (words) =>
  words.map(({ box }) => box.height).sort((a, b) => a - b)[words.length >> 1];

// The edge of a balloon or a frame is read as a mark much taller than the letters.
function withoutEdges(words) {
  const tallest = HEADING_RATIO * medianHeight(words);
  return words.filter(({ text, box }) => /[\p{L}\p{N}]/u.test(text) || box.height <= tallest);
}

const toLine = (words) => ({
  text: words.map(({ text }) => text).join(" "),
  confidence: words.reduce((sum, word) => sum + word.confidence, 0) / words.length,
  height: medianHeight(words),
  box: around(words.map(({ box }) => box)),
});

/** A photo behind the letters adds loose marks, so each word is judged on its own. */
export function readableLines(blocks) {
  return (blocks ?? [])
    .flatMap((block) => block.paragraphs)
    .flatMap((paragraph) => paragraph.lines)
    .map(({ words }) => words.filter((word) => word.confidence >= MIN_CONFIDENCE))
    .filter((words) => words.length)
    .map((words) => words.map((word) => ({ ...word, box: toBox(word.bbox) })))
    .flatMap(splitColumns)
    .map(withoutEdges)
    .map(toLine)
    .filter(({ text, confidence }) => confidence >= SHORT_CONFIDENCE || LONG_WORD.test(text));
}

function follows(previous, next) {
  const [above, below] = [previous.box, next.box];
  const height = Math.max(previous.height, next.height);
  const gap = below.y - (above.y + above.height);
  const shared =
    Math.min(above.x + above.width, below.x + below.width) - Math.max(above.x, below.x);
  return (
    Math.abs(gap) <= PARAGRAPH_GAP * height &&
    below.y > above.y + above.height / 2 &&
    height <= HEADING_RATIO * Math.min(previous.height, next.height) &&
    shared >= Math.min(above.width, below.width) / 2
  );
}

// Textures are often read as loose letters and digits; real text is mostly words.
function isText(text) {
  const inWords = (text.match(WORDS) ?? []).join("").length;
  return inWords > 0 && inWords >= text.replace(/ /g, "").length / 2;
}

/** `lines` must go from top to bottom. */
export function toParagraphs(lines, language) {
  const groups = [];
  for (const line of lines) {
    const group = groups.find((lines) => follows(lines.at(-1), line));
    if (group) group.push(line);
    else groups.push([line]);
  }
  const separator = WITHOUT_SPACES.has(language) ? "" : " ";
  return groups
    .map((group) => ({
      text: group.map(({ text }) => text.replace(/\s+/g, separator).trim()).join(separator),
      box: around(group.map(({ box }) => box)),
    }))
    .filter(({ text }) => isText(text));
}
