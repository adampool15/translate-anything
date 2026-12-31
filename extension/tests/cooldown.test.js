import { test } from "node:test";
import assert from "node:assert/strict";
import { withCooldown } from "../src/core/engines.js";

test("stops calling a service that rate limits us", async () => {
  let calls = 0;
  let now = 0;
  const limited = async () => {
    calls += 1;
    throw new Error("Google status 429");
  };
  const engine = withCooldown(limited, { ms: 1000, clock: () => now });

  await assert.rejects(engine("a", "es"), /429/);
  await assert.rejects(engine("a", "es"), /paused/);
  assert.equal(calls, 1);

  now = 1001;
  await assert.rejects(engine("a", "es"), /429/);
  assert.equal(calls, 2);
});

test("other failures do not pause the service", async () => {
  let calls = 0;
  const engine = withCooldown(async () => {
    calls += 1;
    throw new Error("offline");
  });
  await assert.rejects(engine("a", "es"));
  await assert.rejects(engine("a", "es"));
  assert.equal(calls, 2);
});
