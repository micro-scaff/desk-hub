import {
  X
} from "lucide-react";

import t from "@/i18";

import styles from "./alert.module.css";

/**
 * 展示可关闭的录屏错误和字幕处理提示。
 * @param props 错误信息和关闭方法。
 * @param props.text 提示内容。
 * @param props.dismiss 清除提示。
 * @returns 错误提示条。
 */
export default function Alert({
  text, dismiss
}: {
  text: string;
  dismiss: () => void;
}): React.JSX.Element {
  return (
    <div
      role="alert"
      className={styles.error}>
      <span>
        {text}
      </span>

      <button
        type="button"
        aria-label={t("common:close")}
        onClick={dismiss}>
        <X
          size={16}
          aria-hidden />
      </button>
    </div>
  );
}
