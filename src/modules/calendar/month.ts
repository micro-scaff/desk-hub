import {
  Solar,
  SolarUtil
} from "lunar-javascript";
import type {
  ISolarDay
} from "lunar-javascript";

// 国务院办公厅年度通知。日期以 MMDD 编码，区间包含首尾两天。
interface IHolidayPlan {
  breaks: [number, number][];
  workdays: number[];
}

const plans: Partial<Record<number, IHolidayPlan>> = {

  // 国办发明电〔2025〕7号
  2026: {
    breaks: [
      [
        101,
        103
      ],
      [
        215,
        223
      ],
      [
        404,
        406
      ],
      [
        501,
        505
      ],
      [
        619,
        621
      ],
      [
        925,
        927
      ],
      [
        1001,
        1007
      ]
    ],
    workdays: [
      104,
      214,
      228,
      509,
      920,
      1010
    ]
  },

  // 国办发明电〔2026〕10号
  2027: {
    breaks: [
      [
        101,
        103
      ],
      [
        205,
        213
      ],
      [
        403,
        405
      ],
      [
        501,
        505
      ],
      [
        609,
        609
      ],
      [
        915,
        915
      ],
      [
        1001,
        1007
      ]
    ],
    workdays: [
      131,
      214,
      508,
      926,
      1009
    ]
  }
};

function holiday(year: number, month: number, day: number): "班" | "休" | "" | undefined {
  const plan = plans[year];

  if (!plan) {
    return undefined;
  }

  const code = month * 100 + day;

  if (plan.workdays.includes(code)) {
    return "班";
  }

  if (plan.breaks.some(([
    start,
    end
  ]) => {
    return start <= code && code <= end;
  })) {
    return "休";
  }

  return "";
}

interface ICalendarDay {
  key: string;
  day: number;
  weekday: string;
  outside: boolean;
  status: ReturnType<typeof holiday>;
  lunarYear: string;
  lunarDate: string;
  festivals: string;
  label: string;
}

export const minDate = "1900-01-01";
export const maxDate = "2100-12-31";

export function chinaToday(): string {
  return new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Shanghai"
  });
}

export function solarDate(key: string): ISolarDay {
  const [
    year,
    month,
    day
  ] = key.split("-").map(Number);

  return Solar.fromYmd(year, month, day);
}

export function monthGrid(year: number, month: number): ICalendarDay[] {
  const first = Solar.fromYmd(year, month, 1);

  const leading = (first.getWeek() + 6) % 7;

  const count = Math.ceil((leading + SolarUtil.getDaysOfMonth(year, month)) / 7) * 7;

  return Array.from({
    length: count
  }, (_value, index) => {
    const date = first.next(index - leading);

    const lunar = date.getLunar();

    const lunarMonth = `${lunar.getMonthInChinese()}月`;

    const lunarDay = lunar.getDayInChinese();

    const holidays = [
      ...lunar.getFestivals(),
      lunar.getJieQi(),
      ...date.getFestivals()
    ].filter(Boolean);

    const key = date.toYmd();

    return {
      key,
      day: date.getDay(),
      weekday: `星期${date.getWeekInChinese()}`,
      outside: date.getMonth() !== month,
      status: holiday(date.getYear(), date.getMonth(), date.getDay()),
      lunarYear: `${lunar.getYearInGanZhi()}${lunar.getYearShengXiao()}年`,
      lunarDate: lunarMonth + lunarDay,
      festivals: holidays.join(" · "),
      label: holidays[0] || (lunarDay === "初一" ? lunarMonth : lunarDay)
    };
  });
}
