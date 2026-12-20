import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/summarize/route";
import { generateSummary } from "@/server/ai/client";
import { reserveRequest } from "@/server/rate-limit";
import { releaseMeeting } from "../fixtures/meetings";
vi.mock("@/server/ai/client", () => ({ generateSummary: vi.fn() }));
vi.mock("@/server/rate-limit", () => ({ reserveRequest: vi.fn() }));
const call = vi.mocked(generateSummary);
const quota = vi.mocked(reserveRequest);
function post(body: string, origin = "http://localhost", signal?: AbortSignal) {
  return POST(
    new Request("http://localhost/api/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json", origin },
      body,
      signal,
    }),
  );
}
const valid = JSON.stringify({ transcript: "  встреча  " });
beforeEach(() => {
  vi.resetAllMocks();
  quota.mockResolvedValue(0);
});
it.each([
  ["{", 400],
  ['{"transcript":"   "}', 400],
  [JSON.stringify({ transcript: "я".repeat(50001) }), 413],
  [" ".repeat(302000), 413],
] as const)("Некорректный ввод %#", async (body, status) => {
  expect((await post(body)).status).toBe(status);
  expect(quota).not.toHaveBeenCalled();
  expect(call).not.toHaveBeenCalled();
});
it("Чужой источник и отмена до генерации", async () => {
  expect((await post(valid, "https://external.test")).status).toBe(400);
  await post(valid, undefined, AbortSignal.abort());
  expect(call).not.toHaveBeenCalled();
});
it("Один вызов без кеширования", async () => {
  call.mockResolvedValue({
    result: releaseMeeting,
    metrics: {
      mode: "schema",
      model: "test",
      ms: 1,
      inputTokens: 1,
      outputTokens: 1,
    },
  });
  const response = await post(valid);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual(releaseMeeting);
  expect(call).toHaveBeenCalledTimes(1);
  expect(call.mock.calls[0][0]).toBe("встреча");
});
it("Квота блокирует вызов", async () => {
  quota.mockResolvedValue(37);
  const response = await post(valid);
  expect(response.status).toBe(429);
  expect(response.headers.get("Retry-After")).toBe("37");
  expect(call).not.toHaveBeenCalled();
});
it.each([
  [new SyntaxError("private"), 502],
  [new Error("INCOMPLETE"), 502],
  [new Error("TIMEOUT"), 504],
  [new Error("PROVIDER"), 503],
  [new Error("private"), 500],
] as const)("Безопасная ошибка %#", async (error, status) => {
  call.mockRejectedValue(error);
  const response = await post(valid);
  expect(response.status).toBe(status);
  expect(await response.text()).not.toContain("private");
  expect(call).toHaveBeenCalledTimes(1);
});
it("Ошибка лимитера не открывает платный доступ", async () => {
  quota.mockRejectedValue(new Error("private"));
  const response = await post(valid);
  expect(response.status).toBe(503);
  expect(await response.text()).not.toContain("private");
  expect(call).not.toHaveBeenCalled();
});
