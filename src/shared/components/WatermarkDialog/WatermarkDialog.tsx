import {
  useId,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import type {
  JSX,
  RefObject
} from "react";

import t from "@/i18";

import useWatermarkSource from "../../hooks/useWatermarkSource";
import type {
  IWatermark
} from "../../utils/watermark";
import type {
  IRect
} from "../../utils/geometry";
import WatermarkPreview from "../WatermarkPreview/WatermarkPreview";
import WatermarkSliders from "../WatermarkSliders/WatermarkSliders";
import WatermarkSource from "../WatermarkSource/WatermarkSource";
import styles from "./WatermarkDialog.module.css";

interface IDialogProps {
  active: boolean;
  initial?: IWatermark;
  canvas: RefObject<HTMLCanvasElement | null>;
  bounds: IRect;
  onClose: (mark?: IWatermark) => void;
}

/**
 * 在选区内预览和调整水印，确认后向调用方提交草稿。
 * @param props 水印对话框配置。
 * @param props.active 所属工具是否处于前台。
 * @param props.canvas 包含现有标注的画布引用。
 * @param props.bounds 添加水印的选区范围。
 * @param props.initial 编辑已有水印时的初始值。
 * @param props.onClose 关闭时接收可选水印结果的回调。
 * @returns 水印编辑对话框。
 */
export default function WatermarkDialog({
  active, canvas, bounds, initial, onClose
}: IDialogProps): JSX.Element {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const titleId = useId();

  const source = useWatermarkSource(initial);

  const [
    values,
    setValues
  ] = useState({
    size: initial ? Math.round(initial.size * 100) : 35,
    opacity: initial ? Math.round(initial.opacity * 100) : 65,
    angle: initial?.angle ?? 0
  });

  const [
    position,
    setPosition
  ] = useState(initial?.position ?? {
    x: 0.5,
    y: 0.5
  });

  const [
    tiled,
    setTiled
  ] = useState(initial?.tiled ?? false);

  const draft: IWatermark = {
    position,
    tiled,
    content: source.content,
    color: source.color,
    angle: values.angle,
    size: values.size / 100,
    opacity: values.opacity / 100
  };

  const prompt = t((source.imageMode) ? "common:selectDropOrPasteImages" : "common:enterWatermarkTextToPreview");

  const hint = t((tiled) ? "common:tileWatermarkWithinTheCurrentSelectionOnly" : "common:clickOrDragOnPreviewToPositionArrow");

  // 托盘可以直接切换页面，隐藏截图页时暂时关闭弹窗并保留草稿。
  useLayoutEffect(() => {
    const element = dialogRef.current;

    if (!active || !element) {
      return;
    }

    element.showModal();

    return () => {
      return element.close();
    };
  }, [
    active
  ]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={() => {
        return onClose();
      }}
      onDragOver={event => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onDrop={event => {
        event.preventDefault();
        event.stopPropagation();
        const file = event.dataTransfer.files.item(0);

        if (file) {
          void source.load(file);
        }
      }}
      onPaste={event => {
        const file = event.clipboardData.files.item(0);

        if (file?.type.startsWith("image/")) {
          event.preventDefault();
          event.stopPropagation();
          void source.load(file);
        }
      }}>
      <h2 id={titleId}>
        {t("common:addWatermark")}
      </h2>

      <form onSubmit={event => {
        event.preventDefault();

        if (draft.content) {
          onClose(draft);
        }
      }}>
        <div className={styles.body}>
          <WatermarkPreview
            canvas={canvas}
            bounds={bounds}
            draft={draft}
            move={setPosition} />

          <div className={styles.controls}>
            <WatermarkSource {...source} />

            <WatermarkSliders
              values={values}
              setValues={setValues} />

            <label className={styles.tile}>
              <input
                type="checkbox"
                checked={tiled}
                onChange={event => {
                  return setTiled(event.target.checked);
                }} />

              <span>
                {t("common:tileWatermark")}
              </span>
            </label>
          </div>
        </div>

        <footer>
          <p>
            {draft.content ? hint : prompt}
          </p>

          <button
            type="button"
            className="btn"
            onClick={() => {
              return onClose();
            }}>
            {t("common:cancel")}
          </button>

          <button
            type="submit"
            disabled={!draft.content}
            className="btn primary">
            {t("common:applyWatermark")}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
