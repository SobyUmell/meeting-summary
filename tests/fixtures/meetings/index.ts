import type { MeetingSummary } from "@/entities/meeting/contract";
import type { ApiError } from "@/shared/api/error-schema";

export const releaseMeeting = {
  summary: "Выпуск в пятницу.",
  tasks: [
    { title: "Подготовить макет", assignee: "Аня", deadline: null },
    { title: "Проверить форму", assignee: "Борис", deadline: null },
  ],
} satisfies MeetingSummary;

export const noTasks = {
  summary: "Обсудили показатели за месяц.",
  tasks: [],
} satisfies MeetingSummary;
export const unassigned = {
  summary: "Решили обновить инструкцию.",
  tasks: [
    { title: "Обновить инструкцию", assignee: null, deadline: "до среды" },
  ],
} satisfies MeetingSummary;
export const unavailable = {
  code: "PROVIDER_UNAVAILABLE",
  message: "Сервис временно недоступен. Попробуйте ещё раз.",
} satisfies ApiError;
export const malformedJson = '{"summary":"Итог","tasks":[';
export const refusal = { content: null, refusal: "Запрос отклонён" };
