import i18next from "i18next";

/** 根据当前应用语言显示以星期一为首日的星期名称。 */
export default function formatWeekday(index: number): string {
  return new Intl.DateTimeFormat(i18next.language === "en-US" ? "en-US" : "zh-CN", {
    weekday: "short",
    timeZone: "UTC"
  }).format(new Date(Date.UTC(2024, 0, 1 + index)));
}
