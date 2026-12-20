import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { it, expect } from "vitest";

it("Шаблон окружения не содержит ключей и адреса базы", () => {
  const template = parseEnv(readFileSync(".env.example", "utf8"));
  for (const name of [
    "AI_API_KEY",
    "UPSTASH_REDIS_REST_TOKEN",
    "UPSTASH_REDIS_REST_URL",
    "RATE_LIMIT_SECRET",
  ]) {
    // Only report the variable name, never its value.
    expect(
      template[name] === "",
      name + " должен оставаться пустым в .env.example",
    ).toBe(true);
  }
});
