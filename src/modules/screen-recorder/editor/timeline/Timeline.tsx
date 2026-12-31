import {
  memo
} from "react";

import t from "@/i18";

import type {
  IDraft
} from "../../types";
import type IPanel from "../IPanel";
import Waveform from "./Waveform";
import styles from "./timeline.module.css";

const Lane = memo(({
  spans, duration
}: {spans: IDraft["ranges"];
duration: number;}):React.JSX.Element => {
  const path = spans.map(({
    start, end
  }) => {
    return `M${start},0 H${end} V1 H${start} Z`;
  }).join("");

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${duration} 1`}
      preserveAspectRatio="none">
      <path d={path} />
    </svg>
  );
});

Lane.displayName = "Lane";

/**
 * 通过保留区间与字幕两条轨道定位原始素材，进度滑块同时支持拖动和键盘。
 * @param props 预览进度与编辑草稿。
 * @param props.edits 当前保留片段和字幕。
 * @param props.player 播放控制器。
 * @returns 带原片进度与音频波形的多轨时间轴。
 */
export default function Timeline({
  edits, player
}: IPanel): React.JSX.Element {
  const {
    draft, item
  } = edits;

  const duration = Math.max(0.001, item.duration);

  return (
    <div className={styles.timeline}>
      <div className={styles.labels}>
        <span>
          {t("recorder:editClips")}
        </span>

        <span>
          {t("recorder:editCaptions")}
        </span>

        {item.urls.system && (
          <span>
            {t("recorder:editSystem")}
          </span>
        )}

        {item.urls.mic && (
          <span>
            {t("recorder:editMic")}
          </span>
        )}
      </div>

      <div className={styles.tracks}>
        <Lane
          spans={draft.ranges}
          duration={duration} />

        <Lane
          spans={draft.cues}
          duration={duration} />

        {item.urls.system && (
          <Waveform
            id={item.id}
            track="system" />
        )}

        {item.urls.mic && (
          <Waveform
            id={item.id}
            track="mic" />
        )}

        <div
          className={styles.head}
          style={{
            left: `${100 * player.time / duration}%`
          }} />

        <input
          type="range"
          min={0}
          max={duration}
          value={player.time}
          step={0.01}
          aria-label={t("recorder:editSeek")}
          onChange={event => {
            player.pause();
            player.seek(event.target.valueAsNumber);
          }} />
      </div>
    </div>
  );
}
