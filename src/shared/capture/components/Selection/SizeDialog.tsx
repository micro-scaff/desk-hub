import {
  use,
  useLayoutEffect,
  useRef
} from "react";

import t from "@/i18";
import {
  Select
} from "@/shared/components";

import anchors from "./anchors";
import type IProps from "./IProps";
import CaptureContext from "../Overlay/CaptureContext";
import useDimensions from "./useDimensions";
import NumberField from "./NumberField";
import styles from "./SizeDialog.module.css";

const modes = [
  "自由",
  "原比例",
  "1∶1",
  "4∶3",
  "16∶9",
  "自定义"
];

/**
 * 编辑选区尺寸、宽高比例和固定锚点。
 * @param props 当前选区、图像边界、缩放比例及确认和关闭回调。
 * @returns 选区尺寸编辑对话框。
 */
export default function SizeDialog(props: IProps): React.JSX.Element {
  const {
    ratio, setRatio
  } = use(CaptureContext);

  const ref = useRef<HTMLDialogElement>(null);

  const {
    edits, edit, target, lock
  } = useDimensions({
    ...props,
    ratio
  });

  useLayoutEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-label={t("common:adjustSelection")}
      onClose={props.close}>
      <form onSubmit={event => {
        event.preventDefault();

        if (target) {
          setRatio?.(lock);
          props.select(target);
          ref.current?.close();
        }
      }}>
        <h2>
          {t("common:adjustSelection")}
        </h2>

        <div>
          <label>
            <span>
              {t("common:width")}
            </span>

            <NumberField
              label={t("common:selectionWidth")}
              value={edits.w}
              dip={props.dip}
              field="w"
              set={edit} />
          </label>

          <label>
            <span>
              {t("common:height")}
            </span>

            <NumberField
              label={t("common:selectionHeight")}
              value={edits.h}
              dip={props.dip}
              field="h"
              set={edit} />
          </label>

          {props.dip ? "DIP" : "px"}
        </div>

        <label>
          <span>
            {t("common:fixedAnchor")}
          </span>

          <Select
            label={t("common:fixedAnchor")}
            value={edits.anchor}
            options={anchors.map((label, value) => {
              return {
                label,
                value
              };
            })}
            onChange={value => {
              return edit({
                anchor: Number(value)
              });
            }} />
        </label>

        <label>
          <span>
            {t("common:aspectRatio")}
          </span>

          <Select
            label={t("common:aspectRatio")}
            value={edits.mode}
            options={(ratio ? [
              "保留比例",
              ...modes
            ] : modes).map(value => {
              return {
                value,
                label: value === "保留比例" ? t("common:keepLockedRatio") : value
              };
            })}
            onChange={mode => {
              return edit({
                mode
              });
            }} />
        </label>

        {edits.mode === "自定义" && (
          <div>
            <NumberField
              label={t("common:ratioWidth")}
              value={edits.a}
              field="a"
              set={edit} />

            <span>∶</span>

            <NumberField
              label={t("common:ratioHeight")}
              value={edits.b}
              field="b"
              set={edit} />
          </div>
        )}

        {target ? (
          <p>
            {t("common:resultPx", {
              value1: String(target.width),
              value2: String(target.height)
            })}
          </p>
        ) : (
          <p role="alert">
            {t("common:invalidSizeOrOutOfScreenBoundsAdjust")}
          </p>
        )}

        <footer>
          <button
            type="button"
            className="btn"
            onClick={() => {
              return ref.current?.close();
            }}>
            {t("common:cancel")}
          </button>

          <button
            type="submit"
            className="btn primary"
            disabled={!target}>
            {t("common:apply")}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
