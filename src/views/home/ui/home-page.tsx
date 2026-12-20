import { MeetingWorkspace } from "@/widgets/meeting-workspace";
import { Help } from "./help";
export function HomePage() {
  return (
    <>
      <header className="bg-white border-b">
        <div className="mx-auto w-[91%] max-w-[1140px] flex items-center justify-between h-[62px] sm:h-[74px]">
          <div className="flex items-center gap-2 text-[21px] sm:text-2xl tracking-[-.045em] font-[760]">
            <svg width="35" height="35" viewBox="0 0 36 36" aria-hidden="true">
              <path fill="#6046da" d="M2 12Q2 3 12 3H33L24 13H14Q7 13 2 19Z" />
              <path fill="#977ffb" d="m2 22 9-7h23l-9 7Z" />
              <path fill="#6046da" d="M34 19v4q0 9-10 9H3l9-8h11q6 0 11-5Z" />
            </svg>
            Сводка
          </div>
          <Help />
        </div>
      </header>
      <main className="w-[91%] max-w-[1140px] mx-auto pt-[clamp(28px,5.6vh,68px)] pb-8">
        <h1 className="text-[clamp(34px,4vw,46px)] leading-[1.16] tracking-[-.052em] font-[670]">
          Итоги встречи
        </h1>
        <p className="mt-2.5 mb-6 sm:mb-[30px] text-muted-foreground text-[15px] sm:text-[17px]">
          Вставьте расшифровку, чтобы получить краткое резюме и список задач.
        </p>
        <MeetingWorkspace />
      </main>
    </>
  );
}
