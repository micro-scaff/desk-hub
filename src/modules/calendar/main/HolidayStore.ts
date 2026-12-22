import {
  mkdir,
  readFile,
  rename,
  writeFile
} from "node:fs/promises";
import {
  join
} from "node:path";

import holidayRefresh from "../data/holidayRefresh";
import type IHolidayPlan from "../types/IHolidayPlan";
import parseHolidayPlan from "./parseHolidayPlan";
import requestHoliday from "./requestHoliday";
import calendarLog from "./calendarLog";
import fetchHolidayPlan from "./fetchHolidayPlan";

interface ICached {
  plan: IHolidayPlan | null;
  checked: number;
}

interface IAttempt {
  checked: number;
  duration: number;
}

/**
 * 缓存经过验证的年度公告，按年合并并限制重试频率。
 * @param root 用户数据目录。
 * @param request 数据下载函数，用于生产网络请求和隔离测试。
 * @returns 年度数据读取及更新方法。
 */
export default function HolidayStore(root: string, request = requestHoliday): {
  read: (year: number) => Promise<IHolidayPlan | null>;
  refresh: (year: number) => Promise<IHolidayPlan | null>;
} {
  const directory = join(root, "resources", "calendar");

  const loaded = new Map<number, Promise<ICached>>();

  const pending = new Map<number, Promise<IHolidayPlan | null>>();

  const attempts = new Map<number, IAttempt>();

  async function load(year: number): Promise<ICached> {
    try {
      const value: unknown = JSON.parse(await readFile(join(directory, `${year}.json`), "utf8"));

      if (value && typeof value === "object" && "data" in value && "checked" in value && typeof value.checked === "number" && Number.isFinite(value.checked) && value.checked >= 0) {
        const plan = parseHolidayPlan(value.data, year);

        if (plan) {
          return {
            plan,
            checked: value.checked
          };
        }
      }

      await calendarLog(root, `${year} 年节假日缓存校验失败，使用本地历法库`);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        await calendarLog(root, `${year} 年节假日缓存读取失败，使用本地历法库`);
      }
    }

    return {
      plan: null,
      checked: 0
    };
  }

  function cached(year: number): Promise<ICached> {
    let entry = loaded.get(year);

    if (!entry) {
      entry = load(year);
      loaded.set(year, entry);
    }

    return entry;
  }

  async function update(year: number): Promise<IHolidayPlan | null> {
    const previous = await cached(year);

    const attempt = attempts.get(year);

    if ((previous.plan && holidayRefresh.fresh(previous.checked, holidayRefresh.normal)) || (attempt && holidayRefresh.fresh(attempt.checked, attempt.duration))) {
      return previous.plan;
    }

    attempts.set(year, {
      checked: Date.now(),
      duration: holidayRefresh.normal
    });

    try {
      const result = await fetchHolidayPlan(root, year, request);

      if (!result) {
        return previous.plan;
      }

      const {
        data, plan
      } = result;

      const checked = Date.now();

      loaded.set(year, Promise.resolve({
        plan,
        checked
      }));

      try {
        const file = join(directory, `${year}.json`);

        await mkdir(directory, {
          recursive: true
        });
        await writeFile(`${file}.tmp`, JSON.stringify({
          data,
          checked
        }), "utf8");
        await rename(`${file}.tmp`, file);
      } catch (error) {
        await calendarLog(root, `${year} 年节假日缓存写入失败：${String(error)}`);
      }

      return plan;
    } catch (error) {
      attempts.set(year, {
        checked: Date.now(),
        duration: holidayRefresh.retry
      });
      await calendarLog(root, `${year} 年节假日更新失败，使用本地数据：${String(error)}`);

      return previous.plan;
    }
  }

  return {
    async read(year) {
      const entry = await cached(year);

      return entry.plan;
    },
    refresh(year) {
      let task = pending.get(year);

      if (!task) {
        task = update(year).finally(() => {
          pending.delete(year);
        });
        pending.set(year, task);
      }

      return task;
    }
  };
}
