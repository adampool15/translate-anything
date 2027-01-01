import { test } from "node:test";
import assert from "node:assert/strict";
import { readableLines, toParagraphs } from "../src/core/ocr-blocks.js";

const word = (text, x0, confidence = 90) => ({
  text,
  confidence,
  bbox: { x0, y0: 0, x1: x0 + 20, y1: 10 },
});
const blocks = (...words) => [{ paragraphs: [{ lines: [{ words }] }] }];
const texts = (items) => items.map(({ text }) => text);
const line = (text, x, y, height = 10, width = 100) => ({
  text,
  height,
  box: { x, y, width, height },
});

test("drops unreadable words and shrinks the box to what is left", () => {
  const found = readableLines(blocks(word("the", 0), word("code", 25), word("‘“", 50, 12)));
  assert.deepEqual(found, [
    { text: "the code", confidence: 90, height: 10, box: { x: 0, y: 0, width: 45, height: 10 } },
  ]);
});

test("splits a line that crosses two columns", () => {
  assert.deepEqual(texts(readableLines(blocks(word("Light", 0), word("Noise", 200)))), [
    "Light",
    "Noise",
  ]);
});

test("a doubtful pair of letters is noise, a clear one is text", () => {
  assert.deepEqual(readableLines(blocks(word("od", 0, 70))), []);
  assert.deepEqual(texts(readableLines(blocks(word("NO", 0, 95)))), ["NO"]);
});

test("accepts an image with no text", () => {
  assert.deepEqual(readableLines(null), []);
  assert.deepEqual(readableLines(blocks(word("x", 0, 3))), []);
});

test("joins close lines of the same column", () => {
  const lines = [line("one", 0, 0), line("other", 200, 0), line("two", 0, 16), line("more", 200, 16)];
  assert.deepEqual(toParagraphs(lines, "eng"), [
    { text: "one two", box: { x: 0, y: 0, width: 100, height: 26 } },
    { text: "other more", box: { x: 200, y: 0, width: 100, height: 26 } },
  ]);
});

test("keeps headings and distant lines apart", () => {
  const lines = [line("Title", 0, 0, 30), line("body", 0, 36), line("footer", 0, 90)];
  assert.deepEqual(texts(toParagraphs(lines, "eng")), ["Title", "body", "footer"]);
});

test("joins Chinese and Japanese without spaces", () => {
  const lines = [line("开 始", 0, 0), line("游 戏", 0, 14)];
  assert.deepEqual(texts(toParagraphs(lines, "chi_sim")), ["开始游戏"]);
});

test("drops textures read as loose letters and digits", () => {
  const lines = [line("3 i 3 2 A 3 fous J 4 3 4 a", 0, 0), line("| ~ .", 0, 60), line("318 comments", 0, 99)];
  assert.deepEqual(texts(toParagraphs(lines, "eng")), ["318 comments"]);
});

test("ignores the edge of a balloon read as a tall mark", () => {
  const edge = { text: ")", confidence: 90, bbox: { x0: 45, y0: -5, x1: 50, y1: 60 } };
  assert.deepEqual(readableLines(blocks(word("SWEAR", 0), word("NEVER", 22), edge))[0].box, {
    x: 0, y: 0, width: 42, height: 10,
  });
});
