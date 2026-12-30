import type {
  PDFPage
} from "pdf-lib";

import type {
  IRect
} from "@/shared/utils/geometry";

function normalize({
  x, y, width, height
}: IRect): IRect {
  return {
    x: Math.min(x, x + width),
    y: Math.min(y, y + height),
    width: Math.abs(width),
    height: Math.abs(height)
  };
}

/**
 * 按 PDF.js 预览规则取裁剪框与纸张的交集，无有效交集时使用整张纸。
 * @param page 待添加水印的 PDF 页面
 * @returns 应用页面旋转前的可见区域，使用 PDF 坐标
 */
export default function visiblePageBox(page: PDFPage): IRect {
  const media = normalize(page.getMediaBox());

  const crop = normalize(page.getCropBox());

  const x = Math.max(media.x, crop.x);

  const y = Math.max(media.y, crop.y);

  const width = Math.min(media.x + media.width, crop.x + crop.width) - x;

  const height = Math.min(media.y + media.height, crop.y + crop.height) - y;

  return width > 0 && height > 0 ? {
    x,
    y,
    width,
    height
  } : media;
}
