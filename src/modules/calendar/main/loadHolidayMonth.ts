import type IHolidayPlan from "../types/IHolidayPlan";
import type IHolidayMonth from "../types/IHolidayMonth";
import hasLocalHolidayYear from "../data/hasLocalHolidayYear";
import holidayRefresh from "../data/holidayRefresh";
import chinaToday from "../utils/chinaToday";
import HolidayStore from "./HolidayStore";
import ReferenceStore from "./ReferenceStore";
import compareHoliday from "./compareHoliday";
import requestHoliday from "./requestHoliday";

/**
 * 组合年度数据、缓存与月度参考，浏览当前、未来及本地缺失的历史年份时检查更新。
 * @param root 用户数据目录。
 * @param request 网络请求方法。
 * @returns 月历节假日数据读取函数。
 */
export default function loadHolidayMonth(root: string, request = requestHoliday): (year: number, month: number, online: boolean) => Promise<IHolidayMonth> {
  const annual = HolidayStore(root, request);

  const reference = ReferenceStore(root, request);

  const compared = new Map<string, { checked: number;
signature: string; }>();

  return async (year, month, online) => {
    const currentYear = Number(chinaToday().slice(0, 4));

    function needsRefresh(value: number): boolean {
      return online && (value >= currentYear || (value >= 2007 && !hasLocalHolidayYear(value)));
    }

    const refresh = needsRefresh(year) || (month === 1 && needsRefresh(year - 1)) || (month === 12 && needsRefresh(year + 1));

    // 年度通知有可能包含前一年 12 月或后一年的 1 月。
    const years = [
      year - 1,
      year,
      year + 1
    ].filter(value => {
      return value >= 1900 && value <= 2100;
    });

    const referenceResult = refresh ? reference(year, month) : Promise.resolve(undefined);

    const data = await Promise.all(years.map(value => {
      const update = needsRefresh(value) && (value === year || (month === 12 && value === year + 1) || (month === 1 && value === year - 1));

      return update ? annual.refresh(value) : annual.read(value);
    }));

    const plans = data.filter((entry): entry is IHolidayPlan => {
      return entry !== null;
    });

    const result: IHolidayMonth = {
      plans
    };

    if (refresh) {
      result.reference = await referenceResult;
      const key = `${year}-${month}`;

      const signature = JSON.stringify(result);

      const previous = compared.get(key);

      // 离线后任何一个来源恢复时立即重新核验，避免被上次不完整的比对节流。
      if (previous?.signature !== signature || !holidayRefresh.fresh(previous.checked, holidayRefresh.normal)) {
        compared.set(key, {
          checked: Date.now(),
          signature
        });
        await compareHoliday(root, year, month, result);
      }
    }

    return result;
  };
}
