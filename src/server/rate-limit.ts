import { createHmac, randomUUID } from "node:crypto";
import { isIP } from "node:net";
import { z } from "zod";

const limits = z.object({
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().min(1).max(100).default(5),
  DAILY_REQUEST_LIMIT: z.coerce.number().int().min(1).max(10000).default(50),
});
const storage = z.object({
  UPSTASH_REDIS_REST_URL: z
    .string()
    .regex(/^https:\/\/[a-z0-9-]+\.upstash\.io\/?$/),
  UPSTASH_REDIS_REST_TOKEN: z.string().trim().min(1),
  RATE_LIMIT_SECRET: z.string().min(32),
});

const local: number[] = [];
function localWait(minute: number, day: number) {
  const now = Date.now();
  while (local.length && local[0] <= now - 86400000) local.shift();
  const until = Math.max(
    (local.at(-minute) ?? 0) + 60000,
    (local.at(-day) ?? 0) + 86400000,
  );
  if (until > now) return Math.ceil((until - now) / 1000);
  local.push(now);
  return 0;
}

// Both keys share a Redis hash slot. Check both windows before spending either quota.
export const reserveScript = `
local now = tonumber(ARGV[1])
local function wait(key, window, limit)
 redis.call("ZREMRANGEBYSCORE",key,"-inf",now-window)
 local count=redis.call("ZCARD",key)
 if count < limit then return 0 end
 local entry=redis.call("ZRANGE",key,count-limit,count-limit,"WITHSCORES")
 return math.ceil((tonumber(entry[2])+window-now)/1000)
end
local short=wait(KEYS[1],60000,tonumber(ARGV[3]))
local daily=wait(KEYS[2],86400000,tonumber(ARGV[4]))
if short>0 or daily>0 then return math.max(short,daily) end
redis.call("ZADD",KEYS[1],now,ARGV[2])
redis.call("PEXPIRE",KEYS[1],60000)
redis.call("ZADD",KEYS[2],now,ARGV[2])
redis.call("PEXPIRE",KEYS[2],86400000)
return 0
`;

export async function reserveRequest(request: Request) {
  const { RATE_LIMIT_PER_MINUTE: minute, DAILY_REQUEST_LIMIT: day } =
    limits.parse(process.env);
  if (process.env.VERCEL !== "1") {
    if (process.env.NODE_ENV === "production")
      throw new Error("Missing trusted platform");
    return localWait(minute, day);
  }
  const ip = request.headers.get("x-vercel-forwarded-for")?.trim();
  if (!ip || !isIP(ip)) throw new Error("Missing client address");
  const config = storage.parse(process.env);
  const id = createHmac("sha256", config.RATE_LIMIT_SECRET)
    .update(ip)
    .digest("hex");
  const result = await redisCommand([
    "EVAL",
    reserveScript,
    "2",
    "{svodka}:minute:" + id,
    "{svodka}:day",
    String(Date.now()),
    randomUUID(),
    String(minute),
    String(day),
  ]);
  return z.number().int().nonnegative().parse(result);
}

export async function redisCommand(command: string[]): Promise<unknown> {
  const config = storage.parse(process.env);
  const response = await fetch(config.UPSTASH_REDIS_REST_URL, {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(3000),
    headers: {
      Authorization: "Bearer " + config.UPSTASH_REDIS_REST_TOKEN,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
  });
  if (!response.ok) throw new Error("Redis HTTP " + response.status);
  const payload = z
    .strictObject({ result: z.unknown() })
    .parse(await response.json());
  return payload.result;
}
