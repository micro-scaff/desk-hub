import type {
  JSX,
  RefObject
} from "react";

import {
  WatermarkDialog
} from "@/shared/components";
import type {
  IWatermark
} from "@/shared/utils/watermark";

interface IFieldsProps {
  active: boolean;
  canvas: RefObject<HTMLCanvasElement | null>;
  width: number;
  height: number;
  mark?: IWatermark;
  close: (mark?: IWatermark) => void;
}

/** 文档多用浅色纸张，初始采用灰色斜排水印以免遮住正文。 */
const initial: IWatermark = {
  content: "",
  position: {
    x: 0.5,
    y: 0.5
  },
  color: "#606075",
  size: 0.26,
  opacity: 0.3,
  angle: -30,
  tiled: true
};

export default function WatermarkFields({
  active, canvas, width, height, mark, close
}: IFieldsProps): JSX.Element {
  return (
    <WatermarkDialog
      active={active}
      initial={mark ?? initial}
      canvas={canvas}
      bounds={{
        x: 0,
        y: 0,
        width,
        height
      }}
      onClose={close} />
  );
}
