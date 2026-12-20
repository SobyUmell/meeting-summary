import { meetingSchema } from "@/entities/meeting/contract";
import { apiErrorSchema } from "@/shared/api/error-schema";
import type { MeetingInput } from "../contract";

export class QuotaError extends Error {
  readonly retryAt: number;
  constructor(seconds: number) {
    super("Лимит запросов исчерпан.");
    this.retryAt = Date.now() + seconds * 1000;
  }
}

export async function summarizeMeeting(
  input: MeetingInput,
  signal: AbortSignal,
) {
  const timeout = AbortSignal.timeout(125000);
  let response: Response, body: unknown;
  try {
    response = await fetch("/api/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal: AbortSignal.any([signal, timeout]),
      cache: "no-store",
    });
    body = await response.json().catch(() => null);
  } catch {
    if (signal.aborted)
      throw new Error("Обработка отменена. Текст остался в поле.");
    if (timeout.aborted)
      throw new Error("Истекло время ожидания. Повторите запрос.");
    throw new Error("Проверьте подключение к интернету и повторите запрос.");
  }
  if (signal.aborted)
    throw new Error("Обработка отменена. Текст остался в поле.");
  if (!response.ok) {
    const wait = Number(response.headers.get("Retry-After"));
    if (response.status === 429 && Number.isSafeInteger(wait) && wait > 0)
      throw new QuotaError(wait);
    const error = apiErrorSchema.safeParse(body);
    throw new Error(
      error.success
        ? error.data.message
        : "Сервис временно недоступен. Попробуйте позже.",
    );
  }
  const data = meetingSchema.safeParse(body);
  if (!data.success)
    throw new Error("Не удалось прочитать ответ сервера. Попробуйте ещё раз.");
  return data.data;
}
