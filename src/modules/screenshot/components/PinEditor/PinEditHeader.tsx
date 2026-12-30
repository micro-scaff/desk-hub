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

import t from "@/i18";

import type usePinEditor from "../../hooks/usePinEditor";
import styles from "./PinEditor.module.css";

/**
 * 为贴图标注提供旋转、复制、保存和退出操作。
 * @param props 编辑命令入口。
 * @param props.perform 执行用户选择的编辑动作。
 * @returns 标注窗口顶部的操作栏。
 */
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

      <strong>
        {t("screenshot:pinAnnotation")}
      </strong>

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
            title={action === "left" || action === "right" ? t("screenshot:applyAnnotationsAnd", {
              value1: String(title)
            }) : title}
            onClick={() => {
              void perform(action);
            }}>
            <Icon />
          </button>
        );
      })}

      <button
        title={t("screenshot:cancelAnnotation")}
        onClick={() => {
          void perform("cancel");
        }}>
        {t("screenshot:cancel")}
      </button>

      <button
        className={styles.done}
        title={t("screenshot:applyAnnotationsToPin")}
        onClick={() => {
          void perform("apply");
        }}>
        <Check aria-hidden />
        {t("screenshot:done")}
      </button>
    </header>
  );
}
