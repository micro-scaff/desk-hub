import {
  getCanvasContext
} from "@/shared/utils/image";

import type {
  IRect
} from "../geometry";

/** 从已合成标注的画布按原图尺寸裁剪，复制、保存和文字识别共用同一份结果。 */
export default function cropImage(canvas: HTMLCanvasElement, selection: IRect): Promise<Blob> {
  const {
    x, y, width, height
  } = selection;

  const output = document.createElement("canvas");

  output.width = width;
  output.height = height;
  getCanvasContext(output).drawImage(canvas, x, y, width, height, 0, 0, width, height);

  return new Promise((resolve, reject) => {
    output.toBlob(blob => {
      return (blob ? resolve(blob) : reject(new Error("无法导出图片，请缩小选区。")));
    }, "image/png");
  });
}
