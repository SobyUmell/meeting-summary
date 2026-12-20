"use client";
import { CircleHelp } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/shared/ui/button";
export function Help() {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button
        variant="ghost"
        className="-mr-2 text-muted-foreground max-sm:text-[13px]"
        onClick={() => ref.current?.showModal()}
      >
        <CircleHelp />
        Как это работает?
      </Button>
      <dialog
        ref={ref}
        aria-labelledby="help-title"
        className="m-auto w-[min(420px,90%)] p-7 rounded-2xl text-foreground backdrop:bg-[#17163655]"
      >
        <h2 id="help-title" className="text-xl font-semibold">
          Как это работает?
        </h2>
        <p className="my-5">
          Вставьте текст встречи или выберите «Вставить пример». Нажмите
          «Создать резюме», чтобы отправить текст модели DeepSeek V4 Pro через
          BotHub. Проверьте поручения и сроки по расшифровке перед копированием.
          ИИ может ошибаться.
        </p>
        <form method="dialog">
          <Button size="lg">Понятно</Button>
        </form>
      </dialog>
    </>
  );
}
