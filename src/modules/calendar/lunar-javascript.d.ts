declare module "lunar-javascript" {
  interface ISolarDay {
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getWeek(): number;
    getWeekInChinese(): string;
    getFestivals(): string[];
    getLunar(): {
      getMonthInChinese(): string;
      getDayInChinese(): string;
      getYearInGanZhi(): string;
      getYearShengXiao(): string;
      getFestivals(): string[];
      getJieQi(): string;
    };
    next(days: number): ISolarDay;
    nextMonth(months: number): ISolarDay;
    toYmd(): string;
  }

  export const Solar: { fromYmd(year: number, month: number, day: number): ISolarDay };
  export const SolarUtil: { getDaysOfMonth(year: number, month: number): number };
}
