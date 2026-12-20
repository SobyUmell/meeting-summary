"use client";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { formatSummary } from "@/entities/meeting";
import type { MeetingSummary } from "@/entities/meeting/contract";
import { Button } from "@/shared/ui/button";

export function CopySummaryButton({
  meeting,
  onDenied,
}: {
  meeting: MeetingSummary;
  onDenied: () => void;
}) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(formatSummary(meeting));
      toast.success("Резюме и задачи скопированы");
    } catch {
      onDenied();
      toast.error("Нет доступа к буферу. Скопируйте выделенный текст вручную.");
    }
  }
  return (
    <Button
      variant="ghost"
      onClick={copy}
      className="text-primary -mr-2 max-sm:text-[13px]"
    >
      <Copy />
      Копировать
    </Button>
  );
}
