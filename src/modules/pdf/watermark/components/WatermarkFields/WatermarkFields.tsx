import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Stamp
} from "lucide-react";

import t from "@/i18";
import {
  WatermarkDialog
} from "@/shared/components";
import type {
  usePdfPreview
} from "@/shared/pdf/hooks";
import type {
  IWatermark
} from "@/shared/utils/watermark";

interface IFieldsProps {
  active: boolean;
  busy: boolean;
  preview: ReturnType<typeof usePdfPreview>;
  mark?: IWatermark;
  onChange: (mark: IWatermark) => void;
}

/**
 * 文档多用浅色纸张，初始采用灰色斜排水印以免遮住正文。
 */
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

/**
 * 使用当前预览页的底图设置水印。
 * @param props 预览状态和水印编辑回调。
 * @returns 水印编辑入口和弹窗。
 */
export default function WatermarkFields(props: IFieldsProps): JSX.Element {
  const {
    active, busy, preview, mark, onChange
  } = props;

  const [
    editing,
    setEditing
  ] = useState(false);

  const {
    canvas, sourceRef
  } = preview;

  return (
    <>
      <button
        disabled={!canvas || busy}
        className="btn"
        onClick={() => {
          return setEditing(true);
        }}>
        <Stamp />
        {t((mark) ? "pdf:editWatermark" : "pdf:setWatermark")}
      </button>

      {editing && canvas && (
        <WatermarkDialog
          active={active}
          initial={mark ?? initial}
          canvas={sourceRef}
          bounds={{
            x: 0,
            y: 0,
            width: canvas.width,
            height: canvas.height
          }}
          onClose={value => {
            if (value) {
              onChange(value);
            }

            setEditing(false);
          }} />
      )}
    </>
  );
}
