import type {
  CSSProperties
} from "react";

import {
  Mic,
  MicOff,
  Volume2,
  VolumeX
} from "lucide-react";

import type {
  ISetup
} from "../../types";
import message from "../../utils/message";
import switches from "./switch.module.css";
import styles from "./audio.module.css";

const channels = [
  {
    key: "system",
    volume: "systemVolume",
    on: Volume2,
    off: VolumeX
  },
  {
    key: "mic",
    volume: "micVolume",
    on: Mic,
    off: MicOff
  }
] as const;

/**
 * 分别控制系统声音和麦克风并显示当前采集电平。
 * @param props 当前设置和预览电平。
 * @param props.value 录制选项。
 * @param props.change 提交音源与音量设置。
 * @param props.appSupported 当前系统和安装包是否可单独采集选中应用的音频。
 * @param props.levels 两路瞬时音量。
 * @returns 录音控制面板。
 */
export default function Audio({
  value, change, levels, appSupported
}: ISetup & {
  levels?: number[];
  appSupported?: boolean;
}): React.JSX.Element {
  return (
    <div className={`${styles.sound} ${switches.group}`}>
      {channels.map(({
        key, volume, on, off
      }, index) => {
        const enabled = value[key];

        const Icon = enabled ? on : off;

        const name = message(key);

        const percent = `${Math.round(value[volume] * 100)}%`;

        const level = Math.round((levels?.[index] ?? 0) * 100);

        return (
          <div
            className={styles.channel}
            data-enabled={enabled}
            key={key}>
            <label className={styles.heading}>
              <Icon
                size={17}
                aria-hidden />

              {name}

              {enabled && levels && (
                <span
                  className={styles.level}
                  role="meter"
                  aria-label={name}
                  aria-valuenow={level}
                  style={{
                    "--fill": `${level}%`
                  } as CSSProperties} />
              )}

              <input
                type="checkbox"
                role="switch"
                aria-label={name}
                checked={enabled}
                onChange={event => {
                  change({
                    [key]: event.currentTarget.checked
                  });
                }} />
            </label>

            <input
              type="range"
              className={styles.slider}
              aria-label={`${name} %`}
              aria-valuetext={percent}
              min="0"
              max="1"
              step="0.01"
              value={value[volume]}
              style={{
                "--fill": percent
              } as CSSProperties}
              disabled={!enabled}
              onChange={event => {
                change({
                  [volume]: event.currentTarget.valueAsNumber
                });
              }} />

            <span className={styles.amount}>
              {percent}
            </span>
          </div>
        );
      })}

      {value.mode === "window" && (
        <div className={styles.scope}>
          {appSupported && (
            <label className={styles.only}>
              <input
                type="checkbox"
                role="switch"
                checked={value.appAudio}
                onChange={event => {
                  change({
                    appAudio: event.target.checked
                  });
                }} />

              {message("onlyApp")}
            </label>
          )}

          <small>
            {message(value.appAudio ? "appScope" : "allApps")}
          </small>
        </div>
      )}
    </div>
  );
}
