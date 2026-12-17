import {
  canvasBytes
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
  image?: HTMLImageElement;
  selection: IRect;
  style: typeof frameStyle;
  overlay: boolean;
  marks: TAnnotation[];
  onExtractText?: (image: Blob) => void;
}

export default async function performOutput(
    action: TOutput,
    {
      canvas, image, selection, style, overlay, marks, onExtractText
    }: IExport
): Promise<string> {
  const api = window.deskHub;

  if (action === "draft") {
    if (!image) {
      return "";
    }

    const base = document.createElement("canvas");

    base.width = selection.width;
    base.height = selection.height;
    base.getContext("2d")?.drawImage(image, -selection.x, -selection.y);
    await api.output.finish(action, await canvasBytes(base), draft.pack(marks, selection));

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

  const bytes = await canvasBytes(result.canvas);

  result.canvas.width = 0;

  if (overlay) {
    api.capture.remember(selection);
  }

  if (action === "pin") {
    await api.pin.create(bytes, result.bounds);

    return "已钉在桌面，滚轮缩放，双击关闭";
  }

  if (action === "copy") {
    await api.copyImage(bytes);
  } else if (action === "save" && !(await api.saveImage(bytes, "png"))) {
    return "";
  }

  if (!(await api.output.finish(action, bytes))) {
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

  if (action === "send") {
    return "已发送到应用";
  }

  return action === "copy" ? "图片已复制" : "图片已保存";
}
