declare module "lunar-javascript" {

  /**
   * 月历使用的公历日期，支持读取星期、节日及对应农历信息。
   */
  interface ISolarDay {

    /**
     * 读取日期所在的公历年。
     * @returns 公历年份。
     */
    getYear(): number;

    /**
     * 读取公历月份，用于识别月历中的跨月日期。
     * @returns 从 1 开始的月份编号。
     */
    getMonth(): number;

    /**
     * 读取月历单元格中显示的日号。
     * @returns 当月的第几天。
     */
    getDay(): number;

    /**
     * 确定日期在一周中的位置。
     * @returns 从周日的 0 到周六的 6。
     */
    getWeek(): number;

    /**
     * 读取日期对应的中文星期名称。
     * @returns 不含“星期”前缀的中文星期文字。
     */
    getWeekInChinese(): string;

    /**
     * 查询当天对应的公历节日。
     * @returns 公历节日名称列表。
     */
    getFestivals(): string[];

    /**
     * 将当前公历日转换为对应的农历日。
     * @returns 提供农历年月日、节气及节日查询的对象。
     */
    getLunar(): {

      /**
       * 获取月历中显示的农历月份。
       * @returns 不含“月”后缀的中文月份。
       */
      getMonthInChinese(): string;

      /**
       * 获取当前农历日的中文写法。
       * @returns 如“初一”的农历日期。
       */
      getDayInChinese(): string;

      /**
       * 按干支纪年表示当前农历年。
       * @returns 天干与地支组成的年份名称。
       */
      getYearInGanZhi(): string;

      /**
       * 查询当前农历年的生肖。
       * @returns 中文生肖名称。
       */
      getYearShengXiao(): string;

      /**
       * 查询当天对应的农历节日。
       * @returns 农历节日名称列表。
       */
      getFestivals(): string[];

      /**
       * 查询当天是否逢节气。
       * @returns 节气名称，当天没有节气时返回空字符串。
       */
      getJieQi(): string;
    };

    /**
     * 按天移动当前公历日期。
     * @param days 移动天数，负数表示向前回溯。
     * @returns 移动后的日期。
     */
    next(days: number): ISolarDay;

    /**
     * 按月移动当前公历日期。
     * @param months 月份偏移，负数表示向前回溯。
     * @returns 对应月份的公历日期。
     */
    nextMonth(months: number): ISolarDay;

    /**
     * 生成可与日程存档对照的日期键。
     * @returns YYYY-MM-DD 格式的日期。
     */
    toYmd(): string;
  }

  /**
   * 从本地公历年月日创建历法对象的入口。
   */
  export const Solar: {

    /**
     * 按指定年月日构造公历日期。
     * @param year 公历年份。
     * @param month 月份，范围为 1 至 12。
     * @param day 当月日期。
     * @returns 可查询农历和星期的日期对象。
     */
    fromYmd(year: number, month: number, day: number): ISolarDay;
  };

  /**
   * 查询本地历法库收录的节假日和补班安排。
   */
  export const HolidayUtil: {

    /**
     * 查询指定日期的放假或补班记录。
     * @param year 公历年份。
     * @param month 月份，范围为 1 至 12。
     * @param day 当月日期。
     * @returns 当天的调休记录，未收录时返回 null。
     */
    getHoliday(year: number, month: number, day: number): {

      /**
       * 区分放假和补班记录。
       * @returns 是否需要上班。
       */
      isWork(): boolean;
    } | null;

    /**
     * 查询全年放假和补班记录，供日历判断本地安排是否完整。
     * @param year 要查询的公历年份。
     * @returns 带节日名称和工作日标记的记录列表。
     */
    getHolidays(year: number): {

      /**
       * 判断该条年度安排是否为补班。
       * @returns 补班时为真，放假时为假。
       */
      isWork(): boolean;

      /**
       * 读取用于判断年度安排完整性的节日名称。
       * @returns 公告中的节日名称。
       */
      getName(): string;
    }[];
  };

  /**
   * 计算公历月份长度，供月视图补齐首尾日期。
   */
  export const SolarUtil: {

    /**
     * 计算指定月份的实际天数。
     * @param year 用于区分平年和闰年的公历年份。
     * @param month 月份，范围为 1 至 12。
     * @returns 当月天数。
     */
    getDaysOfMonth(year: number, month: number): number;
  };
}
