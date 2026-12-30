import sharp from "sharp";
import type {
  Region
} from "sharp";

import type IRawImage from "./IRawImage";
import isVertical from "./isVertical";

/**
 * 按原图坐标裁剪文字框，将竖排文字转成横向文字行。
 * @param image 检测文字时使用的整页像素。
 * @param box 待识别文字在图中的像素范围。
 * @param reversed 是否按相反方向旋转文字行。
 * @returns 高度为 48 像素、可直接送入识别模型的原始图像。
 */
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
