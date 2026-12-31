import {
  AudioLines
} from "lucide-react";

import message from "../../utils/message";
import styles from "./extras.module.css";

/**
 * 从录制页和音频选项跳到同一个设备检测分区。
 * @param props 跳转回调、可用状态和显示方式。
 * @param props.onSettings 打开音频设置。
 * @param props.disabled 录制期间禁止试音。
 * @param props.compact 在标题栏使用简短标签。
 * @returns 可通过键盘打开的检测入口。
 */
export default function AudioCheckLink({
  onSettings, disabled, compact
}: {
  onSettings: () => void;
  disabled?: boolean;
  compact?: boolean;
}): React.JSX.Element {
  return (
    <button
      type="button"
      className={compact ? `btn ${styles.compact}` : "btn"}
      disabled={disabled}
      onClick={onSettings}>
      <AudioLines aria-hidden />
      {message(compact ? "audioSettings" : "testDevices")}
    </button>
  );
}
