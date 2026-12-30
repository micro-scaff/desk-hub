import {
  useState
} from "react";

import {
  FolderOpen,
  RotateCcw
} from "lucide-react";

import t from "@/i18";
import imageFileName from "@/shared/utils/imageFileName";

import settings from "../../Settings.module.css";
import type IOptions from "./IOptions";
import styles from "./Capture.module.css";

/**
 * 展示截图保存目录并提供选择、打开和恢复默认目录的操作。
 * @param props 保存目录设置。
 * @param props.prefs 当前截图输出偏好。
 * @param props.busy 是否正在更新设置。
 * @param props.run 执行目录操作并同步结果的回调。
 * @returns 保存目录设置区域。
 */
export default function SaveDirectory({
  prefs, busy, run
}: IOptions): React.JSX.Element {
  const {
    output
  } = window.deskHub;

  const {
    directory, usingDefault
  } = prefs;

  const [
    example
  ] = useState(() => {
    return imageFileName("png");
  });

  return (
    <div className={settings.row}>
      <div className={styles.details}>
        <div className={styles.heading}>
          <span>
            {t("common:screenshotSaveFolder")}
          </span>

          {usingDefault && (
            <span className={styles.badge}>
              {t("common:default")}
            </span>
          )}
        </div>

        {directory ? (
          <small
            className={styles.path}
            title={directory}>
            {directory}
          </small>
        ) : (
          <small role="alert">
            {t("common:systemPicturesFolderIsUnavailableChooseAnotherSave")}
          </small>
        )}

        <small>
          {t("common:namingFormatYyyyMMddHHmmssPngEG", {
            value1: String(example)
          })}
        </small>
      </div>

      <div className={styles.actions}>
        <button
          className="btn"
          disabled={busy || !directory}
          onClick={() => {
            return void run(output.openDirectory());
          }}>
          <FolderOpen aria-hidden />
          {t("common:open")}
        </button>

        <button
          className="btn"
          disabled={busy}
          onClick={() => {
            return void run(output.chooseDirectory());
          }}>
          {t("common:change")}
        </button>

        <button
          className={styles.restore}
          title={t("common:restoreDefaultFolder")}
          aria-label={t("common:restoreDefaultFolder")}
          disabled={busy || usingDefault}
          onClick={() => {
            return void run(output.resetDirectory());
          }}>
          <RotateCcw
            size={16}
            aria-hidden />
        </button>
      </div>
    </div>
  );
}
