import { z } from "zod";

const text = z.string().trim().min(1);
export const meetingSchema = z.strictObject({
  summary: text,
  tasks: z.array(
    z.strictObject({
      title: text,
      assignee: text.nullable(),
      deadline: text.nullable(),
    }),
  ),
});
export type MeetingSummary = z.infer<typeof meetingSchema>;
