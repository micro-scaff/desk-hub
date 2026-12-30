import i18next from "i18next";

/**
 * 根据当前应用语言显示以星期一为首日的星期名称。
 * @param index 从星期一开始的日期序号，零表示星期一。
 * @returns 当前语言的星期简称。
 */
export default function formatWeekday(index: number): string {
  return new Intl.DateTimeFormat(i18next.language === "en-US" ? "en-US" : "zh-CN", {
    weekday: "short",
    timeZone: "UTC"
  }).format(new Date(Date.UTC(2024, 0, 1 + index)));
}
