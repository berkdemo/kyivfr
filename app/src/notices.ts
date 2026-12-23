/** Notification texts, shared by the app and the push Worker (worker/push.js). */
import type { Lang } from "./types";

const T = {
  off: ["Outage planned at", "Відключення за графіком о", "Planlı kesinti:"],
  on: ["Power due back at", "Світло має з'явитися о", "Elektriğin gelmesi bekleniyor:"],
  changed: ["Schedule changed. Next outage at", "Графік змінено. Наступне відключення о", "Takvim değişti. Sonraki kesinti:"],
  updated: [
    "Schedule changed. Open the app to see it.",
    "Графік змінено. Перегляньте його в застосунку.",
    "Takvim değişti. Görmek için uygulamayı aç.",
  ],
  cleared: [
    "Schedule changed. No more outages planned today.",
    "Графік змінено. Сьогодні більше відключень не заплановано.",
    "Takvim değişti. Bugün için başka planlı kesinti yok.",
  ],
  emergency: [
    "Emergency outages have started. The planned schedule does not apply.",
    "Почалися аварійні відключення. Плановий графік не діє.",
    "Acil kesintiler başladı. Planlı takvim geçerli değil.",
  ],
  over: [
    "Emergency outages are over. The planned schedule applies again.",
    "Аварійні відключення скасовано. Знову діє плановий графік.",
    "Acil kesintiler bitti. Planlı takvim yeniden geçerli.",
  ],
} satisfies Record<string, [string, string, string]>;

export type Notice = keyof typeof T;
export const noticeText = (lang: Lang, notice: Notice, time?: string) =>
  T[notice][lang === "uk" ? 1 : lang === "tr" ? 2 : 0] + (time ? " " + time : "");
