/**
 * 生成截图成品并执行所选的输出操作。
 */
import {
  canvasBytes,
  createSurface,
  encodeTemporaryCanvas,
  getCanvasContext
} from "@/shared/utils/image";

import type {
  TOutput
} from "../../types";
import type {
  TAnnotation
} from "../drawing";
import type {
  IRect
} from "../geometry";
import type frameStyle from "./frameStyle";
import compose from "./compose";
import draft from "./draft";

interface IExport {
  canvas: HTMLCanvasElement;
  image?: CanvasImageSource;
  selection: IRect;
  style: typeof frameStyle;
  overlay: boolean;
  marks: TAnnotation[];
  onExtractText?: (image: Blob) => void;
}

/**
 * 从可见的选区画布合成图片，按动作交付给主进程。
 * @param action 输出或关闭备份动作。
 * @param options 当前选区、标注及输出样式。
 * @returns 操作完成后需要展示的提示。
 */
export default async function performOutput(
    action: TOutput,
    options: IExport
): Promise<string> {
  const {
    canvas, image, selection, style, overlay, marks, onExtractText
  } = options;

  const api = window.deskHub;

  if (action === "draft") {
    if (!image) {
      return "";
    }

    const base = createSurface(selection.width, selection.height);

    let png: Uint8Array;

    try {
      getCanvasContext(base).drawImage(image, -selection.x, -selection.y);
      png = await canvasBytes(base);
    } finally {
      base.width = 0;
    }

    await api.output.finish(action, png, draft.pack(marks, selection));

    return "可编辑副本已加入本次历史";
  }

  const current =
    action === "extract"
      ? {
        ...style,
        border: 0,
        shadow: 0,
        margin: 0
      }
      : style;

  const result = compose(canvas, selection, current);

  const bytes = await encodeTemporaryCanvas(result.canvas);

  if (action === "backup") {

    // 关闭仍按取消交付，避免替换主窗编辑内容或改变上次确认的选区。
    if (overlay && await api.output.finish(action, bytes)) {
      api.capture.cancel();
    }

    return "";
  }

  if (overlay) {
    api.capture.remember(selection);
  }

  if (action === "pin") {
    await api.pin.create(bytes, result.bounds);

    return "已钉在桌面，双击关闭";
  }

  if (action === "copy") {
    await api.copyImage(bytes);
  }

  if (!(await api.output.finish(action === "save" ? "saveAs" : action, bytes))) {
    return "";
  }

  if (action === "extract") {
    await onExtractText?.(new Blob([
      new Uint8Array(bytes)
    ], {
      type: "image/png"
    }));

    return "";
  }

  if (overlay) {
    api.capture.finish(bytes);
  }

  return action === "copy" ? "图片已复制" : "图片已保存";
}
