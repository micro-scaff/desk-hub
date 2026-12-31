import {
  Pause,
  Play
} from "lucide-react";

import t from "@/i18";
import {
  Select
} from "@/shared/components";

import type {
  IPlayer
} from "../../../types";
import formatTime from "../../../utils/editor/formatTime";
import styles from "./preview.module.css";

/**
 * 显示播放状态、原片时间和播放倍率。
 * @param props 播放设置。
 * @param props.player 预览控制器。
 * @param props.duration 原片秒数。
 * @returns 播放按钮和速度选项。
 */
export default function Controls({
  player, duration
}: { player: IPlayer;
duration: number; }): React.JSX.Element {
  return (
    <div className={styles.controls}>
      <button
        className="btn"
        aria-label={t(player.playing ? "recorder:editPause" : "recorder:editPlay")}
        onClick={() => {
          if (player.playing) {
            player.pause();
          } else {
            void player.play();
          }
        }}>
        {player.playing ? <Pause /> : <Play />}
      </button>

      <span>
        {`${formatTime(player.time, 2)} / ${formatTime(duration, 2)}`}
      </span>

      <Select
        value={player.rate}
        label={t("recorder:editRate")}
        options={[
          0.5,
          0.75,
          1,
          1.25,
          1.5,
          2
        ].map(value => {
          return {
            label: `${value}×`,
            value
          };
        })}
        onChange={value => {
          player.speed(Number(value));
        }} />
    </div>
  );
}
