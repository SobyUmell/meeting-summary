import type { MeetingSummary } from "../src/entities/meeting/contract.ts";

const release = "Договорились выпустить первую версию в пятницу.";
const tasks = "Аня подготовит макет, Борис проверит форму.";
export const samples = {
  short: release + " " + tasks,
  long: [
    release,
    ...Array.from(
      { length: 240 },
      (_, i) =>
        `Фрагмент ${i + 1}. Обсудили оформление страницы, читаемость текста на телефоне и удобство навигации. Новых решений по этим вопросам нет.`,
    ),
    tasks,
  ].join("\n"),
};

export function check({ summary, tasks }: MeetingSummary) {
  return {
    release:
      /пятниц/iu.test(summary) && /выпус|релиз|выход|выйд/iu.test(summary),
    count: tasks.length === 2,
    anna: tasks.some(
      (t) => /^(аня|анна)$/iu.test(t.assignee ?? "") && /макет/iu.test(t.title),
    ),
    boris: tasks.some(
      (t) => /^борис$/iu.test(t.assignee ?? "") && /форм/iu.test(t.title),
    ),
    deadlines: tasks.every(
      (t) => t.deadline === null && !/пятниц/iu.test(t.title),
    ),
  };
}
