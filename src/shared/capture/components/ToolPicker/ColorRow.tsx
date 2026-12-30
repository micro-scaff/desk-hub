import type {
  JSX
} from "react";
import {
  useRef
} from "react";

import t from "@/i18";

import type {
  IToolPickerProps
} from "../../types";
import hexAlpha from "../../utils/palette/hexAlpha";
import WheelButton from "./WheelButton";
import styles from "./InkPanel.module.css";

interface IProps extends Pick<IToolPickerProps, "prefs" | "savePrefs" | "change" | "ink"> {
  all?: boolean;
}

/**
 * 拖动与键盘排序走相同逻辑，颜色的 Alpha 也会随色块一起移动。
 * @param props 调色板及当前画笔。
 * @param props.prefs 已保存的色板偏好。
 * @param props.savePrefs 保存色板顺序的回调。
 * @param props.change 修改当前画笔颜色的回调。
 * @param props.ink 当前颜色和透明度。
 * @param props.all 是否显示全部色块。
 * @returns 支持选择与排序的色块行。
 */
export default function ColorRow({
  prefs, savePrefs, change, ink, all
}: IProps): JSX.Element {
  const dragRef = useRef(-1);

  const {
    colors
  } = prefs;

  const current = ink.color + hexAlpha(ink.opacity);

  function select(color: string): void {
    change({
      color: color.slice(0, 7),
      opacity: Number.parseInt(color.slice(7), 16) / 255
    });
  }

  function move(from: number, to: number): void {
    if (from < 0 || from === to || to < 0 || to >= colors.length) {
      return;
    }

    const next = [
      ...colors
    ];

    next.splice(to, 0, ...next.splice(from, 1));
    savePrefs({
      colors: next
    });
  }

  return (
    <div
      className={styles.colors}
      data-all={all}>
      {colors.slice(0, all ? colors.length : 6).map((color, i) => {
        const label = `${color.slice(0, 7)} · ${Math.round(Number.parseInt(color.slice(7), 16) / 2.55)}%`;

        return (
          <WheelButton
            key={color}
            aria-label={label}
            title={t("common:scrollToAdjustOpacityArrowKeysToReorder", {
              value1: label
            })}
            aria-pressed={current === color}
            style={{
              backgroundColor: color
            }}
            draggable
            onDragStart={e => {
              dragRef.current = i;
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={e => {
              return e.preventDefault();
            }}
            onDragEnd={() => {
              dragRef.current = -1;
            }}
            onDrop={e => {
              e.preventDefault();
              e.stopPropagation();
              move(dragRef.current, i);
              dragRef.current = -1;
            }}
            onKeyDown={e => {
              if (!(e.key === "ArrowLeft" || e.key === "ArrowRight")) {
                return;
              }

              e.preventDefault();
              move(i, i + (e.key === "ArrowRight" ? 1 : -1));
            }}
            onStep={step => {
              const updated = color.slice(0, 7) + hexAlpha(Number.parseInt(color.slice(7), 16) / 255 + step * 0.05);

              savePrefs({
                colors: colors.map((value, index) => {
                  return index === i ? updated : value;
                })
              });
              select(updated);
            }}
            onClick={() => {
              return select(color);
            }} />
        );
      })}
    </div>
  );
}
