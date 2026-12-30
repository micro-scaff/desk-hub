import type {
  Region
} from "sharp";

/**
 * 按文字框的高宽比统一判断裁剪和阅读方向。
 * @param box 检测得到的单个文字区域。
 * @returns 高度超过宽度两倍时按竖排处理。
 */
export default function isVertical(box: Region): boolean {
  return box.height > box.width * 2;
}
