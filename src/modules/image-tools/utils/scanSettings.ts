import type {
  IScanPage
} from "../types";
import type {
  IScanOptions
} from "../scan";

/** 关闭裁纸后保留已调好的四角，重新开启即可恢复。 */
export default function scanSettings(page: IScanPage): IScanOptions {
  return page.crop ? page.options : {
    ...page.options,
    corners: null
  };
}
