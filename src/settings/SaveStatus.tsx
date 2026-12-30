import {
  CircleAlert,
  CircleCheck
} from "lucide-react";

import t from "@/i18";

import styles from "./SettingsLayout.module.css";

const captions = {
  idle: "common:autoSaveChanges",
  saving: "common:savingChanges",
  saved: "common:saved"
};

/**
 * 展示设置保存结果，错误优先于普通状态。
 * @param props 保存状态和可见性。
 * @param props.error 保存错误提示。
 * @param props.status 当前保存阶段。
 * @param props.visible 是否显示普通提示。
 * @returns 状态提示或空内容。
 */
export default function SaveStatus({
  error, status, visible
}: { error: string;
status: keyof typeof captions;
visible: boolean; }): React.JSX.Element | null {
  if (error) {
    return (
      <p
        role="alert"
        className={styles.error}>
        <CircleAlert
          size={16}
          aria-hidden />

        {error}
      </p>
    );
  }

  return visible ? (
    <p
      role="status"
      data-saved={status === "saved"}>
      {status === "saved" && (
        <CircleCheck
          size={16}
          aria-hidden />
      )}

      {t(captions[status])}
    </p>
  ) : null;
}
