import sharp from "sharp";
import type {
  Region
} from "sharp";

import type IRawImage from "./IRawImage";
import isVertical from "./isVertical";

// 识别模型接收高为 48 像素的横向文字行，竖框旋转后也应保持这个高度。
export default async function cropText(image: IRawImage, box: Region, reversed = false): Promise<IRawImage> {
  const vertical = isVertical(box);

  const ratio = vertical ? box.height / box.width : box.width / box.height;

  const textWidth = Math.max(16, Math.min(1920, Math.round(48 * ratio)));

  // Sharp 会把缩放前的旋转提前到裁剪之前。先按原坐标裁剪、缩放，再旋转竖框，避免截错区域或越界。
  const crop = sharp(image.data, {
    raw: image.info
  }).extract(box).resize(vertical ? 48 : textWidth, vertical ? textWidth : 48, {
    fit: "fill"
  });

  if (vertical) {
    crop.rotate(reversed ? 90 : 270);
  } else if (reversed) {
    crop.rotate(180);
  }

  return crop.raw().toBuffer({
    resolveWithObject: true
  });
}
