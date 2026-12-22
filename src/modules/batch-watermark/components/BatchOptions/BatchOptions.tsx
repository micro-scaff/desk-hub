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

/** 只在编辑期间向弹窗传入原图，避免在已带水印的预览上重复落印。 */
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
