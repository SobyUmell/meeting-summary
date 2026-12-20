import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { reserveScript, redisCommand } from "../src/server/rate-limit.ts";

async function probe() {
  const prefix = "{svodka-probe-" + randomUUID() + "}";
  const keys = [prefix + ":minute", prefix + ":day"];
  const now = Date.now();
  const reserve = (offset: number) =>
    redisCommand([
      "EVAL",
      reserveScript,
      "2",
      ...keys,
      String(now + offset),
      randomUUID(),
      "5",
      "50",
    ]);
  assert.equal(await redisCommand(["PING"]), "PONG");
  console.log("PING OK");
  try {
    const first = await Promise.allSettled(
      Array.from({ length: 6 }, () => reserve(0)),
    );
    const allowed = first.filter(
      (item) => item.status === "fulfilled" && item.value === 0,
    );
    assert.equal(allowed.length, 5);
    assert.equal(
      first.filter((item) => item.status === "fulfilled" && item.value === 60)
        .length,
      1,
    );
    console.log("Minute: 5 allowed, 1 blocked");
    for (const [index, max] of [60000, 86400000].entries()) {
      const ttl = await redisCommand(["PTTL", keys[index]]);
      assert(typeof ttl === "number" && ttl > 0 && ttl <= max);
      console.log("TTL ms", ttl);
    }
    for (let i = 5; i < 50; i++)
      assert.equal(await reserve(Math.floor(i / 5) * 60000), 0);
    // The simulated 10th minute clears all minute entries before the day limit rejects the call.
    assert.equal(await reserve(600000), 85800);
    assert.equal(await redisCommand(["ZCARD", keys[0]]), 0);
    assert.equal(await redisCommand(["ZCARD", keys[1]]), 50);
    console.log("Day: 50 allowed, 51st blocked");
    assert.equal(await reserve(86400000), 0);
    console.log("Rolling window reset OK");
  } finally {
    await redisCommand(["DEL", ...keys]);
    assert.equal(await redisCommand(["EXISTS", ...keys]), 0);
    console.log("Temporary keys removed");
  }
}
probe().catch((error) => {
  console.error(
    "Redis probe failed",
    error?.cause?.code ?? error?.name,
    error?.message?.startsWith("Redis HTTP") ? error.message : "",
  );
  process.exitCode = 1;
});
