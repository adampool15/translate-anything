import { test } from "node:test";
import assert from "node:assert/strict";
import { lookup, singleWord } from "../src/core/dictionary.js";
import { meaningsOf } from "../scripts/dictionary.mjs";

test("only a single English word is looked up", () => {
  assert.equal(singleWord(" Door, "), "door");
  assert.equal(singleWord("the door"), null);
  assert.equal(singleWord("門"), null);
});

test("finds the base form of a word", () => {
  const words = { door: "puerta", lock: "cerradura", carry: "llevar", bake: "hornear" };
  assert.deepEqual(lookup(words, "doors"), { word: "door", meaning: "puerta" });
  assert.equal(lookup(words, "locked").word, "lock");
  assert.equal(lookup(words, "carried").word, "carry");
  assert.equal(lookup(words, "baking").word, "bake");
  assert.equal(lookup(words, "zzz"), null);
  assert.equal(lookup(words, "constructor"), null);
});

test("keeps the Spanish lines of a FreeDict entry", () => {
  const numbered = "door //dɔː// <n>\n1. puerta 2.\nany flap\n 3.\nfigurative\n2. puerta, postigo\nportal\n";
  assert.equal(meaningsOf(numbered), "puerta; puerta, postigo");
  assert.equal(meaningsOf("locked //lɒkt// <adj>\ncerrado con llave\nthat has been locked\n"), "cerrado con llave");
});
