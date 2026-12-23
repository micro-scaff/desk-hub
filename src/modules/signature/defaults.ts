import type {
  IFilters
} from "./types";

/** 默认保留笔迹原色，裁去空白。 */
const defaults: IFilters = {
  threshold: 185,
  ink: "",
  trim: true
};

export default defaults;
