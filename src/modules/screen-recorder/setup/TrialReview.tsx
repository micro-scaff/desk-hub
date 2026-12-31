import {
  ArrowLeft,
  CircleCheck,
  PencilLine
} from "lucide-react";

import TrialPlayer from "../audio-settings/TrialPlayer";
import message from "../message";
import type {
  IRecording
} from "../types";
import styles from "./trialReview.module.css";

interface IProps {
  item: IRecording;
  active: boolean;
  onEdit: () => void;
  onClose: () => void;
}

/**
 * 在原画面位置回放试录，保留录制设置，允许直接编辑或返回选源。
 * @param props 试录素材与页面操作。
 * @param props.item 刚完成的试录。
 * @param props.active 当前录屏页是否可见。
 * @param props.onEdit 编辑该次试录。
 * @param props.onClose 切回录制预览。
 * @returns 试录播放器与操作栏。
 */
export default function TrialReview({
  item, active, onEdit, onClose
}: IProps): React.JSX.Element {
  return (
    <div className={styles.review}>
      <TrialPlayer
        key={item.id}
        active={active}
        item={item} />

      <div className={styles.actions}>
        <span role="status">
          <CircleCheck
            size={16}
            aria-hidden />

          {message("trialSaved")}
        </span>

        <button
          type="button"
          onClick={onEdit}>
          <PencilLine
            size={15}
            aria-hidden />

          {message("open")}
        </button>

        <button
          type="button"
          className={styles.back}
          onClick={onClose}>
          <ArrowLeft
            size={16}
            aria-hidden />

          {message("backToPreview")}
        </button>
      </div>
    </div>
  );
}
