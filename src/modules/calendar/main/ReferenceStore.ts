import holidayRefresh from "../data/holidayRefresh";
import type IHolidayMonth from "../types/IHolidayMonth";
import parseHolidayReference from "./parseHolidayReference";
import requestHoliday from "./requestHoliday";
import calendarLog from "./calendarLog";

interface IReference {
  checked: number;
  duration: number;
  result: Promise<IHolidayMonth["reference"]>;
}

/**
 * 按月获取万年历网页参考标记，失败时仅写日志，不阻塞本地日历。
 * @param root 应用数据目录。
 * @param request 网络请求方法。
 * @returns 月度参考数据读取函数。
 */
export default function ReferenceStore(root: string, request = requestHoliday): (year: number, month: number) => Promise<IHolidayMonth["reference"]> {
  const cache = new Map<string, IReference>();

  async function load(year: number, month: number, key: string): Promise<IHolidayMonth["reference"]> {
    try {
      const body = await request(`https://wannianrili.bmcx.com/ajax/?q=${key}&v=22121303`);

      const data = body && parseHolidayReference(body, year, month);

      if (data) {
        return data;
      }

      await calendarLog(root, `${key} 万年历参考数据未返回完整月份`);
    } catch (error) {
      await calendarLog(root, `${key} 万年历请求失败，使用本地数据：${String(error)}`);
    }
  }

  return (year, month) => {
    const key = `${year}-${String(month).padStart(2, "0")}`;

    const cached = cache.get(key);

    if (cached && holidayRefresh.fresh(cached.checked, cached.duration)) {
      return cached.result;
    }

    const entry: IReference = {
      checked: Date.now(),
      duration: holidayRefresh.normal,
      result: load(year, month, key).then(data => {
        entry.checked = Date.now();
        entry.duration = data ? holidayRefresh.normal : holidayRefresh.retry;

        return data;
      })
    };

    cache.set(key, entry);

    return entry.result;
  };
}
