import type {
  Region
} from "sharp";

/** 裁剪方向与整页阅读顺序共用同一判断标准。 */
export default function isVertical(box: Region): boolean {
  return box.height > box.width * 2;
}
