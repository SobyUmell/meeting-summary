"use client";
import { useRef } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { formatSummary } from "@/entities/meeting";
import type { MeetingSummary } from "@/entities/meeting/contract";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";

export function CopySummaryButton({ meeting }: { meeting: MeetingSummary }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const text = formatSummary(meeting);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Резюме и задачи скопированы");
    } catch {
      dialog.current?.showModal();
      field.current?.focus();
      field.current?.select();
    }
  }
  return (
    <>
      <Button
        variant="ghost"
        onClick={copy}
        className="text-primary -mr-2 max-sm:text-[13px]"
      >
        <Copy />
        Копировать
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="manual-title"
        className="m-auto w-[min(520px,92%)] rounded-2xl p-6 text-foreground backdrop:bg-black/35"
      >
        <h2 id="manual-title" className="text-xl font-semibold">
          Скопируйте текст вручную
        </h2>
        <p className="my-3 text-sm text-muted-foreground">
          Нет доступа к буферу обмена. Текст выделен. Используйте команду
          «Копировать» на устройстве.
        </p>
        <Textarea
          ref={field}
          aria-label="Резюме и задачи для копирования"
          readOnly
          value={text}
          className="h-[min(38dvh,300px)] text-base"
        />
        <Button className="mt-4" onClick={() => dialog.current?.close()}>
          Закрыть
        </Button>
      </dialog>
    </>
  );
}
