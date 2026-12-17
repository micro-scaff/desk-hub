import type {
  JSX
} from "react";

import {
  Check,
  Copy,
  Download,
  GripVertical,
  RotateCcw,
  RotateCw
} from "lucide-react";

import type usePinEditor from "../../hooks/usePinEditor";
import styles from "./PinEditor.module.css";

export default function PinEditHeader({
  perform
}: Pick<ReturnType<typeof usePinEditor>, "perform">): JSX.Element {
  const actions = [
    [
      "left",
      "左转 90°",
      RotateCcw
    ],
    [
      "right",
      "右转 90°",
      RotateCw
    ],
    [
      "copy",
      "复制图片",
      Copy
    ],
    [
      "save",
      "另存为",
      Download
    ]
  ] as const;

  return (
    <header className={styles.header}>
      <GripVertical aria-hidden />
      <strong>贴图标注</strong>

      {actions.map(([
        action,
        title,
        icon
      ]) => {
        const Icon = icon;

        return (
          <button
            key={action}
            aria-label={title}
            title={action === "left" || action === "right" ? `应用标注并${title}` : title}
            onClick={() => {
              void perform(action);
            }}>
            <Icon />
          </button>
        );
      })}

      <button
        title="取消本次标注"
        onClick={() => {
          void perform("cancel");
        }}>
        取消
      </button>

      <button
        className={styles.done}
        title="将标注应用到贴图"
        onClick={() => {
          void perform("apply");
        }}>
        <Check aria-hidden />
        完成
      </button>
    </header>
  );
}
