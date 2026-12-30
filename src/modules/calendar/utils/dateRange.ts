/**
 * 月份导航、日程表单和存档校验共用同一日期范围，包含首尾两天。
 */
const dateRange = {
  min: "1900-01-01",
  max: "2100-12-31"
} as const;

export default dateRange;
