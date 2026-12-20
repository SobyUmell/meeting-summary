import { Sparkles } from "lucide-react";
import { CopySummaryButton } from "@/features/copy-summary";
import { TaskList } from "@/entities/meeting";
import type { MeetingSummary } from "@/entities/meeting/contract";
import { Skeleton } from "@/shared/ui/skeleton";

export function MeetingResult({ meeting }: { meeting?: MeetingSummary }) {
  return (
    <>
      <div className="flex justify-between items-center min-h-[38px] flex-wrap">
        <h2
          tabIndex={-1}
          className="flex items-center gap-2.5 text-lg sm:text-[21px] tracking-tight font-[640]"
        >
          <Sparkles className="text-primary max-sm:hidden" size={22} />
          Резюме встречи
        </h2>
        {meeting && <CopySummaryButton meeting={meeting} />}
      </div>
      {meeting ? (
        <div>
          <p className="mt-4 mb-6 leading-[1.7]">{meeting.summary}</p>
          <TaskList tasks={meeting.tasks} />
        </div>
      ) : (
        <div className="mt-7 text-muted-foreground">
          Обрабатываем встречу…
          <Skeleton className="mt-4 h-4" />
          <Skeleton className="mt-4 h-4 w-3/4" />
          <Skeleton className="mt-12 h-4" />
          <Skeleton className="mt-4 h-4 w-3/4" />
        </div>
      )}
    </>
  );
}
