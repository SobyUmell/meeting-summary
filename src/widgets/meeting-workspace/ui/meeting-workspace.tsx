"use client";
import Image from "next/image";
import { LockKeyhole } from "lucide-react";
import { useEffect, useRef } from "react";
import {
  SummarizeForm,
  useSummarizeMeeting,
} from "@/features/summarize-meeting";
import { Button } from "@/shared/ui/button";
import { MeetingResult } from "./meeting-result";
import styles from "./workspace.module.css";

export function MeetingWorkspace() {
  const c = useSummarizeMeeting();
  const output = useRef<HTMLElement>(null);
  useEffect(() => {
    if (c.pending && window.matchMedia("(max-width:850px)").matches)
      output.current?.scrollIntoView({ block: "nearest" });
  }, [c.pending]);
  const filled = c.pending || c.meeting;
  return (
    <>
      <div className="grid min-[851px]:grid-cols-2 min-[851px]:min-h-[clamp(446px,55vh,620px)] border border-[#dddfea] bg-white rounded-2xl sm:rounded-[22px] shadow-[0_10px_34px_#2c275009,0_2px_4px_#2c275005] overflow-hidden">
        <SummarizeForm controller={c} />
        <section
          aria-label="Итоги"
          ref={output}
          aria-live="polite"
          aria-atomic="true"
          className={
            "flex flex-col min-w-0 [overflow-wrap:anywhere] max-[851px]:min-h-[330px] border-t min-[851px]:border-t-0 min-[851px]:border-l bg-[#fafaff] p-4 sm:p-5 min-[851px]:px-[30px] min-[851px]:pt-[25px] min-[851px]:pb-7 " +
            (!filled && !c.error ? styles.empty : "")
          }
        >
          {filled ? (
            <>
              <MeetingResult meeting={c.meeting} />
              {c.pending && (
                <Button
                  variant="outline"
                  className="self-start mt-6"
                  onClick={c.cancel}
                >
                  Отменить
                </Button>
              )}
            </>
          ) : (
            <div className="m-auto text-center pt-3 pb-7">
              {c.error ? (
                <>
                  <h2 className={styles.title}>Не удалось создать резюме</h2>
                  <p className={styles.note}>{c.error.message}</p>
                  <Button className="mt-5 h-11 px-5" onClick={() => c.submit()}>
                    Повторить
                  </Button>
                </>
              ) : (
                <>
                  <Image
                    src="/notes.svg"
                    unoptimized
                    width={226}
                    height={153}
                    alt=""
                    className="mx-auto max-[851px]:w-[165px]"
                  />
                  <h2 className={styles.title}>Здесь появятся итоги</h2>
                  <p className={styles.note}>
                    Соберём решения, задачи, имена ответственных и сроки из
                    разговора.
                  </p>
                </>
              )}
            </div>
          )}
        </section>
      </div>
      <div className="flex flex-wrap gap-4 justify-between items-center mt-5 text-muted-foreground text-[13px]">
        <p className="flex items-start gap-2">
          <LockKeyhole className="size-[17px] shrink-0" />
          При отправке текст передаётся DeepSeek через BotHub. Удалите
          конфиденциальные данные перед обработкой.
        </p>
      </div>
    </>
  );
}
