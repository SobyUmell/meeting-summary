import { z } from "zod";
import OpenAI from "openai";
import { aiConfigSchema } from "../src/server/config/env.ts";
import { summarize } from "../src/server/ai/summarize.ts";
import { samples, check } from "./examples.ts";

async function main() {
  const [, , command, mode = "schema"] = process.argv;
  if (command !== "catalog" && command !== "short" && command !== "long")
    throw new Error("ARGS");
  if (mode !== "schema" && mode !== "json" && mode !== "prompt")
    throw new Error("ARGS");
  const env = aiConfigSchema.safeParse(process.env);
  if (!env.success) {
    console.error(
      "Проверь .env.local:",
      env.error.issues.map((i) => i.path.join(".")).join(", "),
    );
    process.exitCode = 1;
    return;
  }
  const { AI_API_KEY, AI_MODEL, AI_BASE_URL, AI_TIMEOUT_MS } = env.data;
  const client = new OpenAI({
    apiKey: AI_API_KEY,
    baseURL: AI_BASE_URL,
    timeout: AI_TIMEOUT_MS,
    maxRetries: 0,
    logLevel: "off",
    fetchOptions: { redirect: "error" },
  });
  if (command === "catalog") {
    const { data } = await client.models.list();
    const ids = data.map((m) => m.id).filter((id) => /deepseek/i.test(id));
    console.log(ids);
    if (!ids.includes(AI_MODEL)) throw new Error("MODEL");
    return;
  }
  const { result, metrics } = await summarize(
    client,
    AI_MODEL,
    samples[command],
    mode,
  );
  const checks = check(result);
  console.log({
    command,
    characters: samples[command].length,
    ...metrics,
    checks,
  });
  // Only print the short synthetic fixture, never arbitrary user input.
  if (command === "short")
    console.log(
      JSON.stringify(result).replaceAll(AI_API_KEY, "[hidden]").slice(0, 900),
    );
  if (!Object.values(checks).every(Boolean)) process.exitCode = 1;
}

main().catch((error) => {
  const messages: Record<string, string> = {
    ARGS: "pnpm probe catalog | pnpm probe short|long [schema|json|prompt]",
    INCOMPLETE: "Ответ пуст, отклонён или оборван.",
    MODEL: "Проверь AI_MODEL по списку доступных моделей.",
  };
  if (error instanceof OpenAI.APIError)
    console.error("BotHub:", error.status ?? error.name);
  else if (error instanceof z.ZodError || error instanceof SyntaxError)
    console.error("Ответ не соответствует JSON-контракту.");
  else console.error(messages[error?.message] ?? "Проверка не завершена.");
  process.exitCode = 1;
});
