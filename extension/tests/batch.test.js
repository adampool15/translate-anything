import { test } from "node:test";
import assert from "node:assert/strict";
import { makeBatches } from "../src/core/batch.js";

test("groups lines without exceeding the limit", () => {
  assert.deepEqual(makeBatches(["aaaa", "bbbb", "cc"], 9), [["aaaa", "bbbb"], ["cc"]]);
});

test("an oversized text travels alone", () => {
  assert.deepEqual(makeBatches(["x".repeat(20), "a"], 9), [["x".repeat(20)], ["a"]]);
});
