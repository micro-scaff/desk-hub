declare module 'lunar-javascript' {
  interface SolarDay {
    getYear(): number
    getMonth(): number
    getDay(): number
    getWeek(): number
    getWeekInChinese(): string
    getFestivals(): string[]
    getLunar(): {
      getMonthInChinese(): string
      getDayInChinese(): string
      getYearInGanZhi(): string
      getYearShengXiao(): string
      getFestivals(): string[]
      getJieQi(): string
    }
    next(days: number): SolarDay
    nextMonth(months: number): SolarDay
    toYmd(): string
  }

  export const Solar: { fromYmd(year: number, month: number, day: number): SolarDay }
  export const SolarUtil: { getDaysOfMonth(year: number, month: number): number }
}
