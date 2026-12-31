import { test } from "node:test";
import assert from "node:assert/strict";
import { buildUrl, parseResponse } from "../src/core/gtx.js";

test("builds an encoded request", () => {
  const url = new URL(buildUrl("a & b\nc", "es"));
  assert.equal(url.hostname, "translate.googleapis.com");
  assert.equal(url.searchParams.get("q"), "a & b\nc");
  assert.equal(url.searchParams.get("tl"), "es");
});

test("joins the translated segments", () => {
  const body = [[["Hola\n", "Hi\n"], ["Adiós", "Bye"]], null, "en"];
  assert.equal(parseResponse(body), "Hola\nAdiós");
});

test("rejects an unexpected shape", () => {
  assert.throws(() => parseResponse({ error: true }));
});
