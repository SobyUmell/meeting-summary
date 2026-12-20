import { describe, expect, it } from "vitest";
import {
  meetingInputSchema,
  MAX_TRANSCRIPT_LENGTH,
} from "@/features/summarize-meeting/contract";
import { meetingSchema } from "@/entities/meeting/contract";
import { apiErrorSchema, errorStatus } from "@/shared/api/error-schema";
import {
  releaseMeeting,
  noTasks,
  unassigned,
  unavailable,
} from "../fixtures/meetings";

describe("Текст встречи", () => {
  it.each([
    "",
    "  \n\t ",
    null,
    12,
    undefined,
    "а".repeat(MAX_TRANSCRIPT_LENGTH + 1),
  ])("отклоняет неверный ввод %#", (transcript) => {
    expect(meetingInputSchema.safeParse({ transcript }).success).toBe(false);
  });
  it("принимает ровно 50 000 символов", () => {
    const transcript = "я".repeat(50000);
    expect(meetingInputSchema.parse({ transcript })).toEqual({ transcript });
  });
  it("удаляет пробелы по краям, сохраняя абзацы", () => {
    expect(
      meetingInputSchema.parse({ transcript: "  А\nБ  " }).transcript,
    ).toBe("А\nБ");
  });
});
describe("Резюме", () => {
  it.each([releaseMeeting, noTasks, unassigned])(
    "принимает пример %#",
    (value) => {
      expect(meetingSchema.parse(value)).toEqual(value);
    },
  );
  const task = releaseMeeting.tasks[0];
  it.each([
    { summary: "Итог" },
    { summary: " ", tasks: [] },
    { tasks: [] },
    { ...releaseMeeting, tasks: null },
    ...[
      { title: " " },
      { assignee: "" },
      { deadline: " " },
      { deadline: undefined },
      { assignee: undefined },
      { title: null },
      { extra: true },
    ].map((fields) => ({ ...releaseMeeting, tasks: [{ ...task, ...fields }] })),
  ])("отклоняет неполный или некорректный результат %#", (value) => {
    expect(meetingSchema.safeParse(value).success).toBe(false);
  });
});
describe("Ошибки API", () => {
  it("связывает отказ сервиса с HTTP 503", () => {
    expect(errorStatus[apiErrorSchema.parse(unavailable).code]).toBe(503);
  });
  it.each([
    { code: "UNKNOWN" },
    { message: " " },
    { stack: "внутренняя ошибка" },
  ])("отклоняет некорректную ошибку %#", (fields) => {
    expect(
      apiErrorSchema.safeParse({ ...unavailable, ...fields }).success,
    ).toBe(false);
  });
});
