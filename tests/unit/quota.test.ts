import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { reserveRequest } from "@/server/rate-limit";
import { isAllowedRequest } from "@/server/request-origin";
const ip = "192.0.2.5";
function request(address = ip) {
  return new Request("https://demo.vercel.app/api/summarize", {
    method: "POST",
    headers: {
      "X-Vercel-Forwarded-For": address,
      "X-Forwarded-For": "203.0.113.1",
      origin: "https://demo.vercel.app",
      "content-type": "application/json",
    },
    body: "sensitive-transcript",
  });
}
const fetchMock = vi.fn();
beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("VERCEL_URL", "demo.vercel.app");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://sample.upstash.io");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test");
  vi.stubEnv("RATE_LIMIT_SECRET", "x".repeat(32));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  fetchMock.mockReset();
});
it("Локальная квота действует в скользящем окне", async () => {
  vi.stubEnv("VERCEL", "");
  vi.useFakeTimers();
  const start = Date.now();
  for (let m = 0; m < 10; m++) {
    vi.setSystemTime(start + m * 60000);
    for (let i = 0; i < 5; i++) expect(await reserveRequest(request())).toBe(0);
    vi.setSystemTime(start + m * 60000 + 1000);
    if (m < 9) expect(await reserveRequest(request())).toBe(59);
  }
  vi.setSystemTime(start + 600000);
  expect(await reserveRequest(request())).toBe(85800);
  vi.setSystemTime(start + 86400000);
  expect(await reserveRequest(request())).toBe(0);
});
it("Общий IP получает один ключ, разные IP разделяют суточную квоту", async () => {
  fetchMock.mockImplementation(() => Response.json({ result: 0 }));
  for (const address of [ip, ip, "192.0.2.6"])
    await reserveRequest(request(address));
  const bodies = fetchMock.mock.calls.map(([, options]) =>
    JSON.parse(options.body),
  );
  expect(bodies[0][3]).toBe(bodies[1][3]);
  expect(bodies[2][3]).not.toBe(bodies[0][3]);
  expect(bodies[0][4]).toBe(bodies[2][4]);
  expect(bodies[0][6]).not.toBe(bodies[1][6]);
  for (const value of [ip, "203.0.113.1", "sensitive-transcript"])
    expect(JSON.stringify(bodies)).not.toContain(value);
});
it("Нет подстановки произвольного IP или локальной квоты", async () => {
  await expect(reserveRequest(request(""))).rejects.toThrow();
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  await expect(reserveRequest(request())).rejects.toThrow();
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("NODE_ENV", "production");
  await expect(reserveRequest(request())).rejects.toThrow();
  expect(fetchMock).not.toHaveBeenCalled();
});
it("Отклоняет ошибку Redis и некорректный ответ", async () => {
  fetchMock
    .mockResolvedValueOnce(Response.json({ error: "failure" }))
    .mockResolvedValueOnce(new Response("", { status: 500 }))
    .mockResolvedValueOnce(Response.json({ result: 33 }));
  await expect(reserveRequest(request())).rejects.toThrow();
  await expect(reserveRequest(request())).rejects.toThrow();
  expect(await reserveRequest(request())).toBe(33);
});
it("Только разрешённый Origin и JSON", () => {
  const r = request();
  expect(isAllowedRequest(r)).toBe(true);
  for (const [key, value] of [
    ["content-type", "text/plain"],
    ["origin", "https://example.org"],
    ["sec-fetch-site", "cross-site"],
  ]) {
    const other = request();
    other.headers.set(key, value);
    expect(isAllowedRequest(other)).toBe(false);
  }
  r.headers.delete("origin");
  expect(isAllowedRequest(r)).toBe(false);
});
