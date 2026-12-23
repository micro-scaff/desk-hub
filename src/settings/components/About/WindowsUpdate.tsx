import {
  useId
} from "react";

import {
  Download,
  ExternalLink,
  RefreshCw
} from "lucide-react";

import t from "@/i18";

import settings from "../../Settings.module.css";
import styles from "./WindowsUpdate.module.css";

type TRelease = Awaited<ReturnType<typeof window.deskHub.checkForUpdates>>;

interface IProps {
  version: string;
  update: NonNullable<TRelease["windows"]>;
  disabled: boolean;
  onAction: (action: "download" | "install" | "open") => Promise<void>;
}

const errors = {
  download: "common:updateDownloadFailed",
  verification: "common:updateVerificationFailed",
  install: "common:updateInstallFailed"
};

/**
 * 展示 Windows 安装包进度，等待用户明确选择重启后再开始安装。
 * @param props 目标版本、进度和操作回调。
 * @param props.version 目标版本号。
 * @param props.update 主进程推送的更新状态。
 * @param props.disabled 正在执行操作时锁定按钮。
 * @param props.onAction 触发下载、重启安装或打开发布页。
 * @returns 包含更新说明、下载进度和操作按钮的设置行。
 */
export default function WindowsUpdate({
  version, update, disabled, onAction
}: IProps): React.JSX.Element {
  const hintId = useId();

  const failed = update.phase === "failed";

  const downloading = update.phase === "downloading";

  const install = update.phase === "ready" || update.phase === "installing" || (failed && update.error === "install");

  const Icon = install ? RefreshCw : Download;

  const status = {
    available: "common:updateWindowsHint",
    downloading: "common:updateInBackground",
    ready: "common:updateSaveBeforeRestart",
    installing: "common:updateRestarting",
    failed: errors[update.error ?? "download"]
  };

  const action = {
    available: "common:updateDownload",
    downloading: "common:updateDownloading",
    ready: "common:updateRestart",
    installing: "common:updateRestarting",
    failed: install ? "common:updateRestart" : "common:updateRetryDownload"
  };

  return (
    <div className={`${settings.row} ${styles.row}`}>
      <div className={styles.details}>
        {t("common:deskhubIsAvailable", {
          value1: version
        })}

        <small
          id={hintId}
          role={failed ? "alert" : "status"}>
          {t(status[update.phase])}
        </small>

        {downloading && (
          <div className={styles.progress}>
            <progress
              aria-label={t("common:updateDownloading")}
              max={100}
              value={update.percent} />

            <span aria-hidden>
              {`${update.percent}%`}
            </span>
          </div>
        )}

        {update.notes && (
          <details className={styles.notes}>
            <summary>
              {t("common:updateReleaseNotes")}
            </summary>

            <p>
              {update.notes}
            </p>
          </details>
        )}
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className="btn"
          disabled={disabled}
          onClick={() => {
            void onAction("open");
          }}>
          <ExternalLink aria-hidden />
          {t("common:updateManualDownload")}
        </button>

        <button
          type="button"
          className="btn primary"
          aria-describedby={hintId}
          disabled={disabled}
          onClick={() => {
            void onAction(install ? "install" : "download");
          }}>
          <Icon aria-hidden />
          {t(action[update.phase])}
        </button>
      </div>
    </div>
  );
}
