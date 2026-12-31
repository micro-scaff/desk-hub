import {
  ShieldCheck
} from "lucide-react";

import Engine from "./Engine";
import message from "../../utils/message";
import styles from "./setup.module.css";
import type {
  IControls
} from "../../types";

/**
 * 提供实时和录后字幕设置，说明无法撤销的操作和本机处理状态。
 * @param props 录屏参数和开关生成方法。
 * @param props.value 当前录屏模式和字幕选项。
 * @param props.check 根据选项键创建开关。
 * @returns 本地字幕设置分组。
 */
export default function Captions({
  value, check
}: IControls): React.JSX.Element {
  return (
    <>
      <div className={styles.hint}>
        <ShieldCheck
          size={18}
          aria-hidden />

        <Engine />
      </div>

      <div className={styles.checks}>
        {check("auto")}
        {check("live")}
        {value.live && value.mode !== "audio" && check("burnLive")}
      </div>

      {value.live && value.mode !== "audio" && value.burnLive && (
        <small role="status">
          {message("burnWarning")}
        </small>
      )}
    </>
  );
}
