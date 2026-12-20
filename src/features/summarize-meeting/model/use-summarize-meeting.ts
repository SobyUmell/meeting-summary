"use client";
import { useRetryDelay, formatWait } from "./retry";
import { useRef, useEffect, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { meetingInputSchema, type MeetingInput } from "../contract";
import { QuotaError, summarizeMeeting } from "../api/summarize-meeting";
const example =
  "Ира: Давайте выпустим первую версию в пятницу. Успеваем?\n\nАня: Да, я подготовлю макет главной страницы.\n\nБорис: Тогда я проверю форму регистрации и напишу, если будут ошибки.\n\nИра: Договорились. А я до четверга соберу обратную связь от тестировщиков.";
export function useSummarizeMeeting() {
  const form = useForm<MeetingInput>({
    resolver: zodResolver(meetingInputSchema),
    defaultValues: { transcript: "" },
  });
  const transcript = useWatch({ control: form.control, name: "transcript" });
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const delay = useRetryDelay();
  const mutation = useMutation({
    mutationFn: ({
      input,
      signal,
    }: {
      input: MeetingInput;
      signal: AbortSignal;
    }) => summarizeMeeting(input, signal),
    onError(error) {
      if (error instanceof QuotaError) delay.start(error);
    },
    retry: false,
    networkMode: "always",
  });
  function insert() {
    if (
      transcript &&
      transcript !== example &&
      !window.confirm("Заменить введённый текст примером?")
    )
      return;
    form.reset({ transcript: example });
    if (!delay.remaining) mutation.reset();
    form.setFocus("transcript");
  }
  async function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (controller.current || delay.remaining > 0) return;
    const active = new AbortController();
    controller.current = active;
    try {
      await form.handleSubmit(async (input) => {
        await mutation
          .mutateAsync({ input, signal: active.signal })
          .catch(() => undefined);
      })();
    } finally {
      controller.current = null;
    }
  }
  return {
    ready: form.formState.isReady,
    field: form.register("transcript", {
      onChange: () => {
        if (!mutation.isIdle && !delay.remaining) mutation.reset();
      },
    }),
    length: transcript.length,
    validation: form.formState.errors.transcript?.message,
    cancel: () => controller.current?.abort(),
    insert,
    submit,
    pending: mutation.isPending,
    meeting: mutation.data,
    blocked: delay.remaining > 0,
    error: mutation.error,
    message:
      mutation.error instanceof QuotaError
        ? delay.remaining
          ? "Лимит запросов исчерпан. Повторите через " +
            formatWait(delay.remaining) +
            "."
          : "Теперь можно повторить запрос."
        : mutation.error?.message,
  };
}
export type SummaryController = ReturnType<typeof useSummarizeMeeting>;
