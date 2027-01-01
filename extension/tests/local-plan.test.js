import { test } from "node:test";
import assert from "node:assert/strict";
import { localPlan } from "../src/core/local-plan.js";

test("English goes straight to Spanish", () => {
  assert.deepEqual(localPlan("The door", "es"), ["en-es"]);
});

test("other scripts pivot through English", () => {
  assert.deepEqual(localPlan("扉は閉まっている", "es"), ["ja-en", "en-es"]);
  assert.deepEqual(localPlan("门锁着", "es"), ["zh-en", "en-es"]);
  assert.deepEqual(localPlan("문이 잠겼다", "es"), ["ko-en", "en-es"]);
  assert.deepEqual(localPlan("Дверь заперта", "en"), ["ru-en"]);
});

test("refuses what it cannot do", () => {
  assert.throws(() => localPlan("The door", "fr"), /local/);
  assert.throws(() => localPlan("The door", "en"), /local/);
});
