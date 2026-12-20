import { AlignLeft, ClipboardList, Sparkles, LockKeyhole } from "lucide-react";
import { MAX_TRANSCRIPT_LENGTH } from "../contract";
import type { SummaryController } from "../model/use-summarize-meeting";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";

export function SummarizeForm({
  controller: c,
}: {
  controller: SummaryController;
}) {
  return (
    <form
      method="post"
      className="flex flex-col min-w-0 self-start min-[851px]:min-h-[clamp(470px,55vh,620px)] p-4 sm:p-5 min-[851px]:px-[30px] min-[851px]:pt-[25px] min-[851px]:pb-7"
      onSubmit={c.submit}
      noValidate
    >
      <noscript>
        <p>
          Для безопасной отправки текста включите JavaScript и перезагрузите
          страницу.
        </p>
      </noscript>
      <div className="flex items-center justify-between min-h-[38px] flex-wrap">
        <h2>
          <label
            htmlFor="transcript"
            className="flex items-center gap-2.5 text-lg sm:text-[21px] tracking-tight font-[640]"
          >
            <AlignLeft className="text-primary max-sm:hidden" size={22} />
            Расшифровка
          </label>
        </h2>
        <Button
          type="button"
          disabled={!c.ready || c.pending}
          variant="ghost"
          className="text-primary -mr-2 max-sm:text-[13px] max-sm:px-1"
          onClick={c.insert}
        >
          <ClipboardList />
          Вставить пример
        </Button>
      </div>
      <Textarea
        id="transcript"
        {...c.field}
        placeholder="Вставьте сюда текст разговора…"
        aria-invalid={Boolean(c.validation)}
        disabled={!c.ready}
        aria-describedby="validation privacy count"
        readOnly={c.pending}
        className="mt-3 sm:mt-[18px] flex-1 min-h-[225px] resize-none rounded-[13px] shadow-none bg-paper p-3 sm:p-[17px] text-base leading-[1.72] aria-invalid:border-destructive placeholder:text-muted-foreground"
      />
      <p
        id="validation"
        role="alert"
        className="text-sm text-destructive mt-2 empty:hidden"
      >
        {c.validation}
      </p>
      <p
        className="mt-3 flex items-start gap-2 text-[13px] leading-5 text-muted-foreground"
        id="privacy"
      >
        <LockKeyhole aria-hidden className="mt-0.5 size-4 shrink-0" />
        Текст получит DeepSeek через BotHub. Удалите конфиденциальные данные до
        отправки.
      </p>
      <div className="mt-4 flex justify-between items-center flex-wrap gap-2">
        <span
          id="count"
          className="text-xs sm:text-[13px] tabular-nums text-muted-foreground"
        >
          {c.length.toLocaleString("ru")} /{" "}
          {MAX_TRANSCRIPT_LENGTH.toLocaleString("ru")}
        </span>
        <Button
          type="submit"
          disabled={!c.ready || c.pending || c.blocked}
          className="h-12 px-4 sm:px-[22px] rounded-[11px] sm:text-[15px] shadow-sm hover:bg-primary-hover"
        >
          <Sparkles />
          {c.pending ? "Обработка…" : "Создать резюме"}
        </Button>
      </div>
    </form>
  );
}
