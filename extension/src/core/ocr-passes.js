// One brightness threshold for the whole image loses letters drawn over photos,
// so the image is read several times, each one isolating a kind of letter.
const TARGET_WIDTH = 1600;
const MAX_SCALE = 4;
const MAX_PIXELS = 16_000_000;
const MAX_OVERLAP = 0.3;

export function scaleFor(width, height) {
  const wanted = Math.min(MAX_SCALE, TARGET_WIDTH / width);
  return Math.max(1, Math.min(wanted, Math.sqrt(MAX_PIXELS / (width * height))));
}

function repaint(data, shade) {
  for (let at = 0; at < data.length; at += 4) {
    data[at] = data[at + 1] = data[at + 2] = shade(data[at], data[at + 1], data[at + 2]);
  }
}

/** Each pass leaves black letters on white. The soft edge keeps the letter shapes. */
export const PASSES = {
  original: null,
  light: (data) => repaint(data, (r, g, b) => (215 - Math.min(r, g, b)) * 5),
  dark: (data) => repaint(data, (r, g, b) => (Math.max(r, g, b) - 50) * 5),
};

function overlap(a, b) {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  if (width <= 0 || height <= 0) return 0;
  return (width * height) / Math.min(a.width * a.height, b.width * b.height);
}

const quality = ({ text, confidence }) => text.length * confidence;

/** Joins the lines of every pass, keeping the best reading of each place. */
export function mergePasses(passes) {
  const kept = [];
  for (const candidate of passes.flat().sort((a, b) => quality(b) - quality(a))) {
    if (kept.every(({ box }) => overlap(box, candidate.box) <= MAX_OVERLAP)) kept.push(candidate);
  }
  return kept.sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x);
}
