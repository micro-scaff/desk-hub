import assert from "node:assert/strict";
import test from "node:test";

import countWorkdays from "@/modules/calendar/utils/countWorkdays";
import monthGrid from "@/modules/calendar/utils/monthGrid";

test("工作日统计扣除法定假期并计入周末补班，忽略跨月日期", () => {
  assert.deepEqual(countWorkdays(monthGrid(2026, 2)), {
    count: 16,
    estimated: false
  });
  assert.deepEqual(countWorkdays(monthGrid(2026, 10)), {
    count: 18,
    estimated: false
  });
});

test("未收录调休安排的月份使用普通工作日估算，支持闰年", () => {
  assert.deepEqual(countWorkdays(monthGrid(2028, 2)), {
    count: 21,
    estimated: true
  });
});
