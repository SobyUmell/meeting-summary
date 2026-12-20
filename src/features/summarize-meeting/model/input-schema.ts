import { z } from "zod";

export const MAX_TRANSCRIPT_LENGTH = 50_000;
// Match textarea.value.length before stripping surrounding whitespace.
export const meetingInputSchema = z.strictObject({
  transcript: z
    .string()
    .max(MAX_TRANSCRIPT_LENGTH, "Сократите текст до 50 000 символов")
    .trim()
    .min(1, "Введите текст встречи"),
});
export type MeetingInput = z.infer<typeof meetingInputSchema>;
