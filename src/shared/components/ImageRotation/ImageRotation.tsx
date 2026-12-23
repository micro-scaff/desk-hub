import {
  RotateCcw,
  RotateCw
} from "lucide-react";

import t from "@/i18";

import styles from "./ImageRotation.module.css";

interface IProps {
  onRotate: (step: number) => void;
  disabled?: boolean;
  label?: string;
  turns?: number;
}

/**
 * 列表使用紧凑图标，单图预览使用带文字和复位的工具栏。
 * @param props 旋转动作、当前方向与图片名称
 * @returns 左旋和右旋按钮
 */
export default function ImageRotation(props: IProps): React.JSX.Element {
  const {
    onRotate, disabled, label, turns
  } = props;

  const actions = [
    -1,
    1
  ].map(step => {
    const Icon = step < 0 ? RotateCcw : RotateCw;

    const text = t(step < 0 ? "common:turnLeft" : "common:turnRight");

    const title = `${text} 90°`;

    return (
      <button
        type="button"
        key={step}
        disabled={disabled}
        title={title}
        aria-label={label ? `${title} · ${label}` : title}
        onClick={() => {
          onRotate(step);
        }}>
        <Icon
          size={16}
          aria-hidden />

        {!label && text}
      </button>
    );
  });

  return label ? (
    <>
      {actions}
    </>
  ) : (
    <div className={styles.toolbar}>
      {actions}

      <button
        type="button"
        disabled={disabled || !turns}
        onClick={() => {
          onRotate(0);
        }}>
        {t("common:resetOrientation")}
      </button>
    </div>
  );
}
