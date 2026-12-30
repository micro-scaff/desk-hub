import {
  useState,
  useRef
} from "react";
import type {
  JSX,
  PointerEvent as ReactPointerEvent
} from "react";

import {
  Check,
  X
} from "lucide-react";

import t from "@/i18";
import clamp from "@/shared/utils/geometry/clamp";
import type {
  IRect,
  IPoint
} from "@/shared/utils/geometry";

import usePinConfirm from "../../hooks/usePinConfirm";
import samplePin from "../../utils/pin/samplePin";
import styles from "./PinSelect.module.css";

interface IProps {
  mode: "crop" | "region" | "pick";
  image: HTMLImageElement;
  cancel: () => void;
  notice: (value: string) => void;
}

/**
 * 将贴图上的指针位置换算为原图像素，用于裁切、局部预览或取色。
 * @param props 选区用途、图片和反馈操作。
 * @param props.mode 本次选区用于裁切、区域显示还是取色。
 * @param props.image 已解码的贴图原图。
 * @param props.cancel 结束当前选择模式。
 * @param props.notice 显示取色结果或选区错误。
 * @returns 覆盖在贴图上的交互选区。
 */
export default function PinSelect({
  mode, image, cancel, notice
}: IProps): JSX.Element {
  const startRef = useRef<IPoint | undefined>(undefined);

  const [
    box,
    setBox
  ] = useState<IRect>();

  const frame = image.getBoundingClientRect();

  const sx = image.naturalWidth / frame.width;

  const sy = image.naturalHeight / frame.height;

  const picking = mode === "pick";

  function point(event: ReactPointerEvent): IPoint {
    return {
      x: clamp(event.clientX - frame.left, 0, frame.width),
      y: clamp(event.clientY - frame.top, 0, frame.height)
    };
  }

  function draw(event: ReactPointerEvent): void {
    const origin = startRef.current;

    if (!origin) {
      return;
    }

    const {
      x, y
    } = point(event);

    const width = Math.abs(x - origin.x);

    const height = Math.abs(y - origin.y);

    setBox({
      x: Math.min(origin.x, x),
      y: Math.min(origin.y, y),
      width,
      height
    });
  }

  const valid = box && box.width * sx >= 1 && box.height * sy >= 1;

  function apply(): void {
    if (!valid || picking) {
      return;
    }

    const x = Math.floor(box.x * sx);

    const y = Math.floor(box.y * sy);

    const rect = {
      x,
      y,
      width: Math.min(image.naturalWidth - x, Math.round(box.width * sx)),
      height: Math.min(image.naturalHeight - y, Math.round(box.height * sy))
    };

    void window.deskHub.pin.
        change({
          kind: mode,
          rect
        }).
        then(cancel).
        catch(() => {
          notice("请重新选择区域。");
        });
  }

  usePinConfirm(apply);

  return (
    <div
      data-control="true"
      className={styles.stage}
      aria-label={t("screenshot:pinSelection")}>
      <div
        className={styles.target}
        style={{
          left: frame.left,
          top: frame.top,
          width: frame.width,
          height: frame.height
        }}
        onPointerDown={event => {
          if (event.button !== 0) {
            return;
          }

          if (picking) {
            const text = samplePin(image, event.clientX, event.clientY);

            if (text) {
              void window.deskHub.pin.
                  add({
                    kind: "color",
                    text
                  }).
                  then(cancel).
                  catch(() => {
                    notice("无法创建颜色卡片。");
                  });
            }

            return;
          }

          startRef.current = point(event);
          event.currentTarget.setPointerCapture(event.pointerId);
          setBox(undefined);
        }}
        onPointerMove={draw}
        onPointerUp={event => {
          draw(event);
          startRef.current = undefined;
        }}
        onLostPointerCapture={() => {
          startRef.current = undefined;
        }}>
        {box && (
          <span
            style={{
              left: box.x,
              top: box.y,
              width: box.width,
              height: box.height
            }} />
        )}
      </div>

      <div className={styles.confirm}>
        {picking ? t("screenshot:clickToPickColor") : (t((mode === "crop") ? "screenshot:dragToCrop" : "screenshot:selectThumbnailRegion"))}

        {!picking && (
          <button
            disabled={!valid}
            onClick={apply}
            title={t("screenshot:confirmEnter")}>
            <Check size={17} />
          </button>
        )}

        <button
          onClick={cancel}
          title={t("screenshot:cancelEsc")}>
          <X size={17} />
        </button>
      </div>
    </div>
  );
}
