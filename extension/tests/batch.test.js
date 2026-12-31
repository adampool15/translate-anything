import { test } from "node:test";
import assert from "node:assert/strict";
import { makeBatches, splitLong } from "../src/core/batch.js";

test("groups lines without exceeding the limit", () => {
  assert.deepEqual(makeBatches(["aaaa", "bbbb", "cc"], 9), [["aaaa", "bbbb"], ["cc"]]);
});

test("an oversized text travels alone", () => {
  assert.deepEqual(makeBatches(["x".repeat(20), "a"], 9), [["x".repeat(20)], ["a"]]);
});

test("splits a very long text at sentence ends", () => {
  assert.deepEqual(splitLong("One two. Three four. Five.", 12), ["One two.", "Three four.", "Five."]);
});

test("cuts a sentence longer than the limit", () => {
  assert.deepEqual(splitLong("abcdefgh", 3), ["abc", "def", "gh"]);
});
