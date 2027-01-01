/**
 * 录屏隐私遮挡的样式选择、纯色取色和效果强度调节。
 */
import {
  ColorField,
  Segments,
  Slider
} from "@/shared/components";
import {
  isHex
} from "@/theme/defaults";

import type {
  IMask
} from "../../types";
import message from "../../utils/message";
import styles from "./maskStyle.module.css";

type TStyle = Pick<IMask, "effect" | "color" | "strength">;

/**
 * 编辑当前遮挡样式，切换效果时保留该区域之前选择的颜色和强度。
 * @param props 当前遮挡样式及更新方法。
 * @param props.value 当前样式，未指定时显示不透明黑色。
 * @param props.change 只提交本次更改的样式字段。
 * @returns 遮挡效果选择和对应的调节控件。
 */
export default function MaskStyle({
  value, change
}: {
  value: TStyle;
  change: (patch: TStyle) => void;
}): React.JSX.Element {
  const {
    effect = "solid", strength = 5
  } = value;

  const color = value.color && isHex(value.color) ? value.color : "#000000";

  return (
    <div className={styles.style}>
      <Segments
        label={message("maskStyle")}
        value={effect}
        options={[
          {
            value: "solid",
            label: message("maskSolid")
          },
          {
            value: "mosaic",
            label: message("maskMosaic")
          },
          {
            value: "blur",
            label: message("maskBlur")
          }
        ]}
        onChange={next => {
          change({
            effect: next
          });
        }} />

      {effect === "solid" ? (
        <div className={styles.row}>
          <span>
            {message("maskColor")}
          </span>

          <code>
            {color.toUpperCase()}
          </code>

          <ColorField
            label={message("maskColor")}
            value={color}
            onChange={next => {
              change({
                color: next
              });
            }} />
        </div>
      ) : (
        <>
          <div className={styles.row}>
            <span>
              {message("maskStrength")}
            </span>

            <Slider
              min={1}
              max={10}
              step={1}
              aria-label={message("maskStrength")}
              value={strength}
              onChange={event => {
                change({
                  strength: event.currentTarget.valueAsNumber
                });
              }} />

            <span className={styles.value}>
              {strength}
            </span>
          </div>

          <small className={styles.caution}>
            {message("maskCaution")}
          </small>
        </>
      )}
    </div>
  );
}
