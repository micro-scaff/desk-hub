import {
  useMemo
} from "react";
import type {
  ReactElement
} from "react";

import {
  Stamp
} from "lucide-react";

import t from "@/i18";
import {
  WatermarkDialog
} from "@/shared/components";
import type {
  IWatermark
} from "@/shared/utils/watermark";

interface IProps {
  active: boolean;
  canvas?: HTMLCanvasElement;
  mark?: IWatermark;
  editing: boolean;
  open: () => void;
  close: (mark?: IWatermark) => void;
}

/**
 * 在原图上编辑水印，避免把已有预览中的水印重复绘制到导出图片。
 * @param props 批量水印编辑器的状态与回调。
 * @param props.active 当前工具是否位于前台。
 * @param props.canvas 当前图片的预览画布，编辑时使用未加水印的原图。
 * @param props.mark 当前批次共用的水印设置。
 * @param props.editing 是否已进入编辑模式。
 * @param props.open 打开水印编辑器。
 * @param props.close 结束编辑，确认时接收新的水印设置。
 * @returns 水印设置入口、样式摘要及编辑弹窗。
 */
export default function BatchOptions({
  active, canvas, mark, editing, open, close
}: IProps): ReactElement {
  const source = useMemo(() => {
    return {
      current: canvas ?? null
    };
  }, [
    canvas
  ]);

  return (
    <>
      <p>
        {t("batch-watermark:watermarkPositionAndSizeScaleWithTheImage")}
      </p>

      <button
        className="btn"
        disabled={!canvas}
        onClick={open}>
        <Stamp />
        {t((mark) ? "batch-watermark:editWatermark" : "batch-watermark:setWatermark")}
      </button>

      {mark && (
        <p>
          {t("batch-watermark:opacity", {
            value1: (typeof mark.content === "string" ? "文字" : "图片"),
            value2: (mark.tiled ? "平铺" : "单枚"),
            value3: String(Math.round(mark.opacity * 100))
          })}
        </p>
      )}

      <p>
        {t("batch-watermark:upTo100ImagesPerBatchNumberedImages")}
      </p>

      {editing && canvas && (
        <WatermarkDialog
          canvas={source}
          active={active}
          initial={mark}
          bounds={{
            x: 0,
            y: 0,
            width: canvas.width,
            height: canvas.height
          }}
          onClose={close} />
      )}
    </>
  );
}
