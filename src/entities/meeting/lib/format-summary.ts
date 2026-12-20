import type { MeetingSummary } from "../contract";
export function formatSummary({ summary, tasks }: MeetingSummary) {
  const list = tasks
    .map(
      ({ title, assignee, deadline }) =>
        "- " + [title, assignee, deadline].filter(Boolean).join(" — "),
    )
    .join("\n");
  return (
    "Резюме встречи\n" +
    summary +
    "\n\nЗадачи\n" +
    (list || "На встрече задач не обсуждали.")
  );
}
