import { isAllowedRequest } from "@/server/request-origin";
import { z } from "zod";
import {
  meetingInputSchema,
  MAX_TRANSCRIPT_LENGTH,
} from "@/features/summarize-meeting/contract";
import { errorStatus, type ApiError } from "@/shared/api/error-schema";
import { generateSummary } from "@/server/ai/client";
import { reserveRequest } from "@/server/rate-limit";

export const runtime = "nodejs";
const maxBytes = MAX_TRANSCRIPT_LENGTH * 6 + 1024; // JSON can encode a UTF-16 unit as six ASCII bytes.
async function readJson(request: Request) {
  if (Number(request.headers.get("content-length")) > maxBytes)
    throw new Error("SIZE");
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0,
    text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        void reader.cancel().catch(() => {});
        throw new Error("SIZE");
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode()) as unknown;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  const id = crypto.randomUUID();
  const headers = new Headers({
    "Cache-Control": "no-store",
    "X-Request-Id": id,
  });
  const fail = (code: ApiError["code"], message: string) =>
    Response.json({ code, message }, { status: errorStatus[code], headers });
  const tooLong = () =>
    fail("INPUT_TOO_LONG", "Сократите расшифровку до 50 000 символов.");
  if (!isAllowedRequest(request))
    return fail(
      "INVALID_INPUT",
      "Не удалось принять запрос. Обновите страницу.",
    );
  let body: unknown;
  try {
    body = await readJson(request);
  } catch (error) {
    if (error instanceof Error && error.message === "SIZE") return tooLong();
    return fail("INVALID_INPUT", "Некорректный формат запроса.");
  }
  const input = meetingInputSchema.safeParse(body);
  if (!input.success) {
    if (input.error.issues.some((i) => i.code === "too_big")) return tooLong();
    return fail("INVALID_INPUT", "Введите текст встречи.");
  }
  if (request.signal.aborted) return fail("TIMEOUT", "Запрос отменён.");
  let wait: number;
  try {
    wait = await reserveRequest(request);
  } catch {
    return fail(
      "PROVIDER_UNAVAILABLE",
      "Не удалось проверить лимит запросов. Попробуйте позже.",
    );
  }
  if (request.signal.aborted) return fail("TIMEOUT", "Запрос отменён.");
  if (wait) {
    headers.set("Retry-After", String(wait));
    return fail("RATE_LIMITED", "Лимит запросов исчерпан. Повторите позже.");
  }
  try {
    const { result, metrics } = await generateSummary(
      input.data.transcript,
      request.signal,
    );
    console.info("summary", {
      id,
      ms: metrics.ms,
      input: metrics.inputTokens,
      output: metrics.outputTokens,
    });
    return Response.json(result, { headers });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "";
    if (request.signal.aborted || reason === "TIMEOUT")
      return fail(
        "TIMEOUT",
        "Обработка заняла слишком много времени. Попробуйте ещё раз.",
      );
    if (
      error instanceof SyntaxError ||
      error instanceof z.ZodError ||
      reason === "INCOMPLETE"
    )
      return fail(
        "INVALID_RESPONSE",
        "Не удалось получить полное резюме. Попробуйте ещё раз.",
      );
    if (reason === "PROVIDER" || reason === "CONFIG")
      return fail(
        "PROVIDER_UNAVAILABLE",
        "Сервис временно недоступен. Попробуйте позже.",
      );
    return fail(
      "INTERNAL_ERROR",
      "Не удалось обработать встречу. Код обращения " + id,
    );
  }
}
