import {
  FolderOpen,
  RotateCcw
} from "lucide-react";

import message from "../utils/message";
import useAudioSettings from "../hooks/useAudioSettings";
import useDirectory from "../hooks/useDirectory";
import styles from "./folderSetting.module.css";

/**
 * 在通用设置中更改或恢复录制目录，已保存的录制保持原位置。
 * @returns 录制路径、目录选择和恢复默认操作。
 */
export default function FolderSetting(): React.JSX.Element {
  const {
    occupied
  } = useAudioSettings();

  const {
    folder, defaultFolder, pending, failed, update
  } = useDirectory();

  const disabled = pending || occupied;

  function choose(action: boolean | "reset"): void {
    void update(action).catch(() => {

      // 共享状态在路径下方展示失败信息。
    });
  }

  return (
    <div className={styles.setting}>
      <div className={styles.info}>
        <strong>
          {message("recordFolder")}
        </strong>

        <small
          role="status"
          className={styles.path}
          title={folder}>
          {folder || (!failed && message("working"))}
        </small>

        {failed ? (
          <small role="alert">
            {message("folderFailed")}
          </small>
        ) : (
          <small>
            {message(occupied ? "folderLocked" : "folderHint")}
          </small>
        )}
      </div>

      <div className={styles.buttons}>
        {folder && defaultFolder !== folder && (
          <button
            type="button"
            className={styles.reset}
            disabled={disabled}
            title={defaultFolder}
            onClick={() => {
              choose("reset");
            }}>
            <RotateCcw
              size={15}
              aria-hidden />

            {message("defaultFolder")}
          </button>
        )}

        <button
          className="btn"
          type="button"
          disabled={disabled}
          onClick={() => {
            choose(Boolean(folder));
          }}>
          <FolderOpen aria-hidden />
          {message(!folder && failed ? "reload" : "changeFolderShort")}
        </button>
      </div>
    </div>
  );
}
