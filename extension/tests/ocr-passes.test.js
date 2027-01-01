import { test } from "node:test";
import assert from "node:assert/strict";
import { PASSES, mergePasses, scaleFor } from "../src/core/ocr-passes.js";

const found = (text, confidence, x, y, width = 100, height = 20) => ({
  text,
  confidence,
  box: { x, y, width, height },
});
const pixels = (...colors) => new Uint8ClampedArray(colors.flatMap((c) => [...c, 255]));
const reds = (data) => [...data].filter((_, index) => index % 4 === 0);

test("the light pass turns white letters black and everything else white", () => {
  const data = pixels([255, 255, 255], [120, 90, 60], [255, 210, 40]);
  PASSES.light(data);
  assert.deepEqual(reds(data), [0, 255, 255]);
});

test("the dark pass keeps only dark letters", () => {
  const data = pixels([0, 0, 0], [120, 90, 60], [255, 255, 255]);
  PASSES.dark(data);
  assert.deepEqual(reds(data), [0, 255, 255]);
});

test("joins what each pass found, from top to bottom", () => {
  const merged = mergePasses([[found("below", 90, 0, 50)], [found("above", 90, 0, 0)]]);
  assert.deepEqual(merged.map((p) => p.text), ["above", "below"]);
});

test("keeps the best reading when two passes read the same place", () => {
  const merged = mergePasses([[found("He1lo", 60, 0, 0)], [found("Hello", 95, 2, 1)]]);
  assert.deepEqual(merged.map((p) => p.text), ["Hello"]);
});

test("a fragment does not replace the whole line", () => {
  const whole = found("a long sentence that was read well", 85, 0, 0, 400, 60);
  assert.deepEqual(mergePasses([[found("long", 99, 10, 10, 40, 20)], [whole]]), [whole]);
});

test("enlarges small images without making tall ones huge", () => {
  assert.equal(scaleFor(320, 300), 4);
  assert.equal(scaleFor(640, 800), 2.5);
  assert.equal(scaleFor(1920, 1080), 1);
  assert.ok(scaleFor(640, 20000) < 1.2);
});
