import {
  X
} from "lucide-react";

import t from "@/i18";

import styles from "./SidebarError.module.css";

interface IProps {
  error: string;
  dismiss: () => void;
}

/**
 * 在侧栏展示可关闭的错误提示。
 * @param props 错误提示配置。
 * @param props.error 需要告知用户的错误信息。
 * @param props.dismiss 清除当前提示的回调。
 * @returns 侧栏错误提示。
 */
export default function SidebarError({
  error, dismiss
}: IProps): React.JSX.Element {
  return (
    <div
      role="alert"
      className={styles.failure}>
      {error}

      <button
        aria-label={t("common:dismissError")}
        onClick={dismiss}>
        <X size={16} />
      </button>
    </div>
  );
}
