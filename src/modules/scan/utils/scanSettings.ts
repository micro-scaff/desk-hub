import type {
  IScanPage,
  IScanOptions
} from "../types";

/**
 * 按当前裁纸开关生成渲染参数，关闭裁纸时保留用户已调整的角点。
 * @param page 当前页保存的扫描设置。
 * @returns 供预览和导出使用的参数，关闭裁纸时四角为空。
 */
export default function scanSettings(page: IScanPage): IScanOptions {
  return page.crop ? page.options : {
    ...page.options,
    corners: null
  };
}
