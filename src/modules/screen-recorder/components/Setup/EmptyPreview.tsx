/** 区分未选来源、没有缩略图和缺少屏幕录制权限三种取景状态。 */
import {
  MonitorPlay
} from "lucide-react";

import type {
  ISetup
} from "../../types";
import message from "../../utils/message";
import styles from "./preview.module.css";

interface IProps {
  needsAccess: boolean;
  selected: boolean;
  reload: () => Promise<void>;
  warn: ISetup["warn"];
}

/**
 * 系统未授权时提供设置入口，暂时没有缩略图时引导用户检查实际画面。
 * @param props 当前来源状态、刷新方法与错误提示。
 * @returns 带有屏幕阅读器状态提示的空取景器。
 */
export default function EmptyPreview(props: IProps): React.JSX.Element {
  const {
    needsAccess, selected, reload, warn
  } = props;

  /**
   * 用户主动点击后重新核对权限，已获授权时直接重新枚举。
   * @returns 处理完设置跳转或刷新后完成。
   */
  async function open(): Promise<void> {
    if (await window.deskHub.recorder.screenAccess(true)) {
      await reload();
    }
  }

  return (
    <div className={styles.empty}>
      <MonitorPlay
        size={40}
        strokeWidth={1.5}
        aria-hidden />

      <span role="status">
        {message(needsAccess ? "screenAccess" : (selected ? "noThumbnail" : "emptyPreview"))}
      </span>

      {needsAccess && (
        <button
          className="btn primary"
          type="button"
          onClick={() => {
            void open().catch(warn);
          }}>
          {message("openScreenSettings")}
        </button>
      )}
    </div>
  );
}
