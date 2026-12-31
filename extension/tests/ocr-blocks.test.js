import { test } from "node:test";
import assert from "node:assert/strict";
import { readableParagraphs } from "../src/core/ocr-blocks.js";

const paragraph = (text, confidence) => ({
  text,
  confidence,
  bbox: { x0: 1, y0: 2, x1: 30, y1: 12 },
});

test("keeps confident paragraphs as single lines", () => {
  const blocks = [{ paragraphs: [paragraph("Start\nthe game\n", 90)] }];
  assert.deepEqual(readableParagraphs(blocks, "eng"), [
    { text: "Start the game", box: { x: 1, y: 2, width: 29, height: 10 } },
  ]);
});

test("drops noise and low confidence", () => {
  const blocks = [{ paragraphs: [paragraph("| ~ .", 95), paragraph("Hello", 20)] }];
  assert.deepEqual(readableParagraphs(blocks, "eng"), []);
});

test("joins Chinese and Japanese without spaces", () => {
  const blocks = [{ paragraphs: [paragraph("开 始\n游 戏", 90)] }];
  assert.equal(readableParagraphs(blocks, "chi_sim")[0].text, "开始游戏");
});

test("accepts an image with no text", () => {
  assert.deepEqual(readableParagraphs(null, "eng"), []);
});
