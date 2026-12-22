import assert from "node:assert/strict";
import test from "node:test";

import {
  holiday
} from "@/modules/calendar/data/holidays";
import countWorkdays from "@/modules/calendar/utils/countWorkdays";
import monthGrid from "@/modules/calendar/utils/monthGrid";

// 香港天文台公农历对照表：2026、2027 年的春节、端午、中秋及节气。
test("春节、端午、中秋及关键节气与公农历对照表一致", () => {
  for (const [
    year,
    month,
    day,
    lunar,
    festival
  ] of [
      [
        2026,
        2,
        17,
        "正月初一",
        "春节"
      ],
      [
        2026,
        4,
        5,
        "二月十八",
        "清明"
      ],
      [
        2026,
        6,
        19,
        "五月初五",
        "端午节"
      ],
      [
        2026,
        9,
        25,
        "八月十五",
        "中秋节"
      ],
      [
        2026,
        12,
        22,
        "冬月十四",
        "冬至"
      ],
      [
        2027,
        2,
        6,
        "正月初一",
        "春节"
      ],
      [
        2027,
        4,
        5,
        "二月廿九",
        "清明"
      ],
      [
        2027,
        6,
        9,
        "五月初五",
        "端午节"
      ],
      [
        2027,
        9,
        15,
        "八月十五",
        "中秋节"
      ],
      [
        2027,
        12,
        22,
        "冬月廿五",
        "冬至"
      ],
      [
        2025,
        7,
        25,
        "闰六月初一",
        ""
      ]
    ]) {
    const date = monthGrid(year, month).find(item => {
      return !item.outside && item.day === day;
    });

    assert.equal(date.lunarDate, lunar, date.key);

    if (festival) {
      assert.ok(date.festivals.includes(festival), date.key);
    }
  }
});

test("公历星期、跨月日期和世纪闰年与原生 UTC 公历一致", () => {
  const weekdays = "日一二三四五六";

  for (const year of [
    1900,
    1999,
    2000,
    2024,
    2026,
    2027,
    2100
  ]) {
    for (let month = 1; month <= 12; month++) {
      const days = monthGrid(year, month);

      assert.equal(days.length % 7, 0);
      assert.equal(days[0].weekday, "星期一");
      assert.equal(days.at(-1).weekday, "星期日");
      assert.equal(days.filter(day => {
        return !day.outside;
      }).length, new Date(Date.UTC(year, month, 0)).getUTCDate());

      const start = Date.parse(days[0].key);

      for (const [
        index,
        day
      ] of days.entries()) {
        const expected = new Date(start + index * 86_400_000);

        assert.equal(day.key, expected.toISOString().slice(0, 10));
        assert.equal(day.weekday, `星期${weekdays[expected.getUTCDay()]}`);
      }
    }
  }
});

test("历史年份的调休已收录，2001 年残缺数据及未来未发布年份继续估算", () => {
  assert.equal(holiday(2025, 10, 8), "休");
  assert.equal(holiday(2025, 10, 11), "班");
  assert.equal(holiday(2025, 10, 9), "");
  assert.equal(holiday(2002, 1, 1), "休");
  assert.equal(holiday(2001, 12, 29), undefined);
  assert.equal(holiday(2028, 1, 1), undefined);
});

test("2025 至 2027 年每月工作日统计按完整年度调休安排计算", () => {
  const expected = [
    [
      19,
      19,
      21,
      22,
      19,
      20,
      23,
      21,
      23,
      18,
      20,
      23
    ],
    [
      21,
      16,
      22,
      21,
      19,
      21,
      23,
      21,
      22,
      18,
      21,
      23
    ],
    [
      21,
      15,
      23,
      21,
      19,
      21,
      22,
      22,
      22,
      17,
      22,
      23
    ]
  ];

  for (const [
    index,
    months
  ] of expected.entries()) {
    for (const [
      month,
      count
    ] of months.entries()) {
      assert.deepEqual(countWorkdays(monthGrid(2025 + index, month + 1)), {
        count,
        estimated: false
      });
    }
  }
});

test("国务院通知核实的历史补班缺漏及普通工作日标记得到修正", () => {
  assert.equal(holiday(2013, 4, 7), "班");
  assert.equal(holiday(2013, 10, 12), "班");
  assert.equal(holiday(2012, 5, 2), "");
  assert.equal(holiday(2012, 10, 8), "");
});
