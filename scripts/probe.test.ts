import { test } from "vitest";
import assert from "node:assert/strict";
import OpenAI from "openai";
import { summarize } from "../src/server/ai/summarize.ts";
import { check, samples } from "./examples.ts";

import {
  releaseMeeting as good,
  malformedJson,
  refusal,
} from "../tests/fixtures/meetings";

function mock(content: string | typeof refusal, reason = "stop", status = 200) {
  const calls: RequestInit[] = [];
  const client = new OpenAI({
    apiKey: "test",
    maxRetries: 0,
    fetch: async (_, init) => {
      calls.push(init!);
      return Response.json(
        {
          choices: [
            {
              finish_reason: reason,
              message: typeof content === "string" ? { content } : content,
            },
          ],
          usage: { prompt_tokens: 80, completion_tokens: 42 },
        },
        { status },
      );
    },
  });
  return { client, calls };
}

for (const mode of ["schema", "json", "prompt"] as const) {
  test("Формат " + mode, async () => {
    const { client, calls } = mock(JSON.stringify(good));
    const { result, metrics } = await summarize(
      client,
      "test",
      samples.short,
      mode,
    );
    assert.deepEqual(result, good);
    assert.ok(Object.values(check(result)).every(Boolean));
    assert.equal(metrics.inputTokens, 80);
    assert.equal(calls.length, 1);
    const body = JSON.parse(String(calls[0].body));
    assert.equal(
      body.response_format?.type,
      { schema: "json_schema", json: "json_object", prompt: undefined }[mode],
    );
    assert.equal(body.messages[1].content, samples.short);
  });
}
test("Пятница у задачи нарушает условие", () => {
  assert.equal(
    check({
      ...good,
      tasks: good.tasks.map((t) => ({ ...t, deadline: "в пятницу" })),
    }).deadlines,
    false,
  );
});
for (const content of [
  malformedJson,
  "{}",
  '{"summary":"Итог","tasks":[{"title":"  "}]}',
]) {
  test("Отклоняет неверный ответ " + content, async () => {
    await assert.rejects(
      summarize(mock(content).client, "test", samples.long, "schema"),
    );
  });
}
test("Оборванный ответ", async () => {
  await assert.rejects(
    summarize(
      mock(JSON.stringify(good), "length").client,
      "test",
      samples.long,
      "json",
    ),
    /INCOMPLETE/,
  );
});
test("При HTTP 503 нет повторов", async () => {
  const { client, calls } = mock("", "stop", 503);
  await assert.rejects(summarize(client, "test", samples.short, "prompt"), {
    status: 503,
  });
  assert.equal(calls.length, 1);
});
test("Отказ провайдера", async () => {
  await assert.rejects(
    summarize(mock(refusal).client, "test", samples.short, "schema"),
    /INCOMPLETE/,
  );
});
