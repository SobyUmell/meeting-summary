import { noOpenTasks } from "../lib/format-summary";
import { CalendarDays, CircleCheckBig } from "lucide-react";
import type { MeetingSummary } from "../contract";
const avatarColors = [
  "bg-avatar-violet text-avatar-violet-ink",
  "bg-avatar-mint text-avatar-mint-ink",
  "bg-avatar-peach text-avatar-peach-ink",
];
function avatarColor(name: string) {
  let hash = 0;
  for (const char of name.trim().normalize().toLowerCase())
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return avatarColors[hash % avatarColors.length];
}
export function TaskList({ tasks }: Pick<MeetingSummary, "tasks">) {
  return (
    <>
      <h3 className="border-t pt-5 pb-2 flex items-center gap-2 font-semibold text-xl tracking-tight">
        Задачи{" "}
        <span className="bg-secondary text-secondary-foreground px-2 rounded-md text-[13px]">
          {tasks.length}
        </span>
      </h3>
      {tasks.length === 0 ? (
        <p>{noOpenTasks}</p>
      ) : (
        <ul className="divide-y">
          {tasks.map(({ title, assignee, deadline }, i) => (
            <li className="flex gap-3 py-3.5" key={i}>
              <CircleCheckBig
                className="shrink-0 size-[18px] mt-[3px] text-primary"
                aria-hidden
              />
              <div className="min-w-0 font-medium">
                {title}
                {(assignee || deadline) && (
                  <div className="flex flex-wrap gap-3 items-center mt-2 text-[13px] text-task-meta font-normal">
                    {assignee && (
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        <b
                          aria-hidden
                          className={
                            "rounded-full shrink-0 size-6 text-center leading-6 " +
                            avatarColor(assignee)
                          }
                        >
                          {Array.from(assignee)[0]}
                        </b>
                        {assignee}
                      </span>
                    )}
                    {deadline && (
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        <CalendarDays
                          size={15}
                          className="shrink-0"
                          aria-hidden
                        />
                        {deadline}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
