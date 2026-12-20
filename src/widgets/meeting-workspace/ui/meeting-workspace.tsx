"use client";
import Image from "next/image";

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
  useEffect(() => {
    if (!c.meeting && !c.error) return;
    const active = document.activeElement;
    if (active === document.body || active?.closest("main form")) {
      output.current?.querySelector("h2")?.focus();
    }
  }, [c.meeting, c.error]);
  const filled = c.pending || c.meeting;
  return (
    <>
      <p className="sr-only" role="status" aria-atomic="true">
        {c.pending
          ? "Обрабатываем встречу…"
          : c.meeting
            ? "Резюме готово. Задач: " + c.meeting.tasks.length
            : c.error
              ? "Ошибка обработки."
              : ""}
      </p>
      <div className="grid min-[851px]:grid-cols-2 border border-[#dddfea] bg-white rounded-2xl sm:rounded-[22px] shadow-[0_10px_34px_#2c275009,0_2px_4px_#2c275005] overflow-hidden">
        <SummarizeForm controller={c} />
        <section
          aria-label="Итоги"
          ref={output}
          className={
            "flex flex-col min-w-0 [overflow-wrap:anywhere] max-[851px]:min-h-[330px] border-t min-[851px]:border-t-0 min-[851px]:border-l bg-results p-4 sm:p-5 min-[851px]:px-[30px] min-[851px]:pt-[25px] min-[851px]:pb-7 " +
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
                  <h2
                    tabIndex={-1}
                    aria-describedby="result-error"
                    className={styles.title}
                  >
                    Не удалось создать резюме
                  </h2>
                  <p id="result-error" className={styles.note}>
                    {c.message}
                  </p>
                  <Button
                    disabled={c.blocked}
                    className="mt-5 h-11 px-5"
                    onClick={() => c.submit()}
                  >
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
    </>
  );
}
