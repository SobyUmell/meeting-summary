import "server-only";
import OpenAI from "openai";
import { aiConfigSchema } from "../config/env";
import { summarize } from "./summarize";

export async function generateSummary(transcript: string, signal: AbortSignal) {
  const config = aiConfigSchema.safeParse(process.env);
  if (!config.success) throw new Error("CONFIG");
  const { AI_API_KEY, AI_BASE_URL, AI_TIMEOUT_MS, AI_MODEL } = config.data;
  const client = new OpenAI({
    apiKey: AI_API_KEY,
    baseURL: AI_BASE_URL,
    timeout: AI_TIMEOUT_MS,
    maxRetries: 0,
    logLevel: "off",
    fetchOptions: { redirect: "error", cache: "no-store" },
  });
  const timeout = AbortSignal.timeout(AI_TIMEOUT_MS);
  try {
    return await summarize(
      client,
      AI_MODEL,
      transcript,
      "schema",
      AbortSignal.any([signal, timeout]),
    );
  } catch (error) {
    if (
      timeout.aborted ||
      error instanceof OpenAI.APIConnectionTimeoutError ||
      (error instanceof OpenAI.APIError &&
        [408, 504].includes(error.status ?? 0))
    )
      throw new Error("TIMEOUT");
    if (error instanceof OpenAI.APIError) throw new Error("PROVIDER");
    throw error;
  }
}
