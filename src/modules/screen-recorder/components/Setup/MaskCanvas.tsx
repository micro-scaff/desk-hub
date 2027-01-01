/**
 * 在取景器上按有效选区预览实际遮挡，避免覆盖框外的摄像头和水印控件。
 */
import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  RefObject
} from "react";

import {
  getCanvasContext
} from "@/shared/utils/image";

import createMaskPainter from "../../recorder/createMaskPainter";
import type {
  IBox,
  IMask,
  IOptions
} from "../../types";
import styles from "./maskLayer.module.css";

interface IProps {
  image: RefObject<HTMLImageElement | null>;
  size: IOptions["maskSource"];
  region: IBox;
  masks: IMask[];
}

/**
 * 将框选区域按缩略图像素向外取整，使用与录制相同的效果、强度和重叠顺序。
 * @param props 缩略图、原始尺寸、有效选区与拖动中的遮挡。
 * @param props.image 原图的元素引用。
 * @param props.size 完整缩略图的宽高。
 * @param props.region 需要录制的区域。
 * @param props.masks 预览时采用的遮挡矩形。
 * @returns 不接收指针事件的预览画布。
 */
export default function MaskCanvas({
  image, size, region, masks
}: IProps): React.JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null);

  const width = Math.max(1, Math.round((size?.width ?? 900) * region.width));

  const height = Math.max(1, Math.round((size?.height ?? 540) * region.height));

  useLayoutEffect(() => {
    const canvas = ref.current;

    if (!canvas) {
      return;
    }

    const ctx = getCanvasContext(canvas);

    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.beginPath();
    const boxes = masks.map(mask => {
      const x = Math.floor(mask.x * width);

      const y = Math.floor(mask.y * height);

      const w = Math.min(width, Math.ceil((mask.x + mask.width) * width)) - x;

      const h = Math.min(height, Math.ceil((mask.y + mask.height) * height)) - y;

      ctx.rect(x, y, w, h);

      return {
        ...mask,
        x,
        y,
        width: w,
        height: h
      };
    });

    ctx.clip();
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, width, height);

    if (size && image.current?.complete && image.current.naturalWidth) {
      if (masks.some(mask => {
        return mask.effect === "blur" || mask.effect === "mosaic";
      })) {
        ctx.drawImage(image.current, region.x * size.width, region.y * size.height, region.width * size.width, region.height * size.height, 0, 0, width, height);
      }

      createMaskPainter(boxes, width, height)(ctx);
    }

    ctx.restore();
  }, [
    width,
    height,
    size,
    image,
    region,
    masks
  ]);

  return (
    <canvas
      ref={ref}
      className={styles.canvas}
      width={width}
      height={height}
      aria-hidden />
  );
}
