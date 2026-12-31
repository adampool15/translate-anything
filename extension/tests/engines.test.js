import { test } from "node:test";
import assert from "node:assert/strict";
import { withFallback } from "../src/core/engines.js";
import { parseMyMemory, buildMyMemoryUrl } from "../src/core/mymemory.js";

test("uses the next engine when one fails", async () => {
  const engine = withFallback([
    async () => Promise.reject(new Error("first down")),
    async (text, target) => `${target}:${text}`,
  ]);
  assert.equal(await engine("a", "es"), "es:a");
});

test("reports every failure when no engine works", async () => {
  const engine = withFallback([
    async () => Promise.reject(new Error("uno")),
    async () => Promise.reject(new Error("dos")),
  ]);
  await assert.rejects(engine("a", "es"), /uno; dos/);
});

test("MyMemory request detects the source language", () => {
  const url = new URL(buildMyMemoryUrl("Hi", "pt"));
  assert.equal(url.searchParams.get("langpair"), "autodetect|pt");
});

test("MyMemory quota errors are not shown as translations", () => {
  const body = { responseStatus: 429, responseData: { translatedText: "QUOTA" } };
  assert.throws(() => parseMyMemory(body), /429/);
});

test("MyMemory rejects texts over its limit", () => {
  assert.throws(() => buildMyMemoryUrl("ñ".repeat(251), "es"), /long/);
});
