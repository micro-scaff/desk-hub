import {
  useMemo
} from "react";
import type {
  ReactElement
} from "react";

import {
  Stamp
} from "lucide-react";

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
      <h2>统一水印</h2>
      <p>水印位置和大小随图片比例调整，点击文件名可切换预览。</p>

      <button
        className="btn"
        disabled={!canvas}
        onClick={open}>
        <Stamp />
        {mark ? "编辑水印" : "设置水印"}
      </button>

      {mark && (
        <p>
          {`${typeof mark.content === "string" ? "文字" : "图片"} · ${mark.tiled ? "平铺" : "单枚"} · 不透明度 ${Math.round(mark.opacity * 100)}%`}
        </p>
      )}

      <p>每批最多 100 张，多图按序编号并打包为 ZIP，PNG 总量上限 120 MB。</p>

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
