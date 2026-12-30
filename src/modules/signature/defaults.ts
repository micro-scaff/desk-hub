import type {
  IFilters
} from "./types";

/**
 * 首次提取或恢复默认设置时采用的阈值、原色笔迹和自动裁边选项。
 */
const defaults: IFilters = {
  threshold: 185,
  ink: "",
  trim: true
};

export default defaults;
