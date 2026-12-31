import { test } from "node:test";
import assert from "node:assert/strict";
import { createTranslator } from "../src/core/translator.js";

const upper = () => {
  const calls = [];
  const engine = async (text) => (calls.push(text), text.toUpperCase());
  return { calls, engine };
};

test("translates in one request and keeps order", async () => {
  const { calls, engine } = upper();
  const translate = createTranslator({ engine });
  assert.deepEqual(await translate(["a", "b"]), ["A", "B"]);
  assert.deepEqual(calls, ["a\nb"]);
});

test("never asks twice for the same text, even concurrently", async () => {
  const { calls, engine } = upper();
  const translate = createTranslator({ engine });
  await Promise.all([translate(["a", "a"]), translate(["a"])]);
  await translate(["a"]);
  assert.deepEqual(calls, ["a"]);
});

test("asks one by one when the engine merges lines", async () => {
  const engine = async (text) => text.replace("\n", " ");
  const translate = createTranslator({ engine });
  assert.deepEqual(await translate(["a", "b"]), ["a", "b"]);
});

test("a failure is retried next time", async () => {
  let fail = true;
  const engine = async (text) => {
    if (fail) throw new Error("down");
    return text.toUpperCase();
  };
  const translate = createTranslator({ engine });
  await assert.rejects(translate(["a"]));
  fail = false;
  assert.deepEqual(await translate(["a"]), ["A"]);
});

test("spaces out requests", async () => {
  const waits = [];
  let now = 0;
  const translate = createTranslator({
    engine: async (text) => text,
    maxChars: 1,
    intervalMs: 100,
    clock: () => now,
    sleep: async (ms) => waits.push(ms),
  });
  await translate(["a", "b", "c"]);
  assert.deepEqual(waits, [100, 200]);
});

test("a long text is translated in pieces and rejoined", async () => {
  const { calls, engine } = upper();
  const translate = createTranslator({ engine, maxChars: 10, intervalMs: 0 });
  assert.deepEqual(await translate(["ab cd. ef gh."]), ["AB CD. EF GH."]);
  assert.ok(calls.every((call) => call.length <= 10));
});
