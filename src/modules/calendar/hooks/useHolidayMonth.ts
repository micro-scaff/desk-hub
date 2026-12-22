import {
  useEffect,
  useState
} from "react";

import holidayRefresh from "../data/holidayRefresh";
import type IHolidayMonth from "../types/IHolidayMonth";

interface ILoaded {
  year: number;
  month: number;
  data: IHolidayMonth;
}

/**
 * 先展示本地库，再读取缓存和在线数据；切月时丢弃旧月份的异步结果。
 * @param year 公历年份。
 * @param month 公历月份。
 * @param active 页面是否激活。
 * @returns 对应月份的在线数据。
 */
export default function useHolidayMonth(year: number, month: number, active: boolean): IHolidayMonth | undefined {
  const [
    loaded,
    setLoaded
  ] = useState<ILoaded>();

  useEffect(() => {
    if (!active) {
      return;
    }

    let disposed = false;

    let refreshing = false;

    async function load(online: boolean): Promise<void> {
      try {
        const data = await window.deskHub.calendarHolidays(year, month, online);

        if (!disposed) {
          setLoaded({
            year,
            month,
            data
          });
        }
      } catch {

        // 主进程不可用时保留本地历法数据，网络异常已由主进程日志处理。
      }
    }

    const cached = load(false);

    function refresh(): void {
      void cached.then(() => {
        if (!(!disposed && !refreshing)) {
          return;
        }

        refreshing = true;

        return load(true).finally(() => {
          refreshing = false;
        });
      });
    }

    const timer = window.setTimeout(refresh, 400);

    const interval = window.setInterval(refresh, holidayRefresh.retry);

    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);

    return () => {
      disposed = true;
      window.clearTimeout(timer);
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [
    year,
    month,
    active
  ]);

  return loaded?.year === year && loaded.month === month ? loaded.data : undefined;
}
