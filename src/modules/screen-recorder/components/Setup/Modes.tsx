import {
  AppWindow,
  AudioLines,
  Monitor,
  Scan
} from "lucide-react";

import type {
  IConfig
} from "../../types";
import message from "../../utils/message";
import styles from "./studio.module.css";

const modes = {
  screen: Monitor,
  region: Scan,
  window: AppWindow,
  audio: AudioLines
} as const;

type TMode = IConfig["mode"];

/**
 * 选择录制模式，支持键盘方向键与首尾跳转。
 * @param props 当前录制模式和切换回调。
 * @param props.value 当前选中的模式。
 * @param props.change 切换模式并关闭试录回放。
 * @returns 录制模式按钮组。
 */
export default function Modes({
  value, change
}: {
  value: TMode;
  change: (mode: TMode) => void;
}): React.JSX.Element {
  const keys = Object.keys(modes) as TMode[];

  return (
    <div
      className={styles.modes}
      role="group"
      aria-label={message("modeLabel")}>
      {keys.map((mode, index) => {
        const Icon = modes[mode];

        return (
          <button
            type="button"
            key={mode}
            tabIndex={value === mode ? 0 : -1}
            aria-pressed={value === mode}
            onKeyDown={event => {
              const offsets: Record<string, number> = {
                ArrowRight: 1,
                ArrowLeft: -1,
                Home: -index,
                End: keys.length - 1 - index
              };

              if (!Object.hasOwn(offsets, event.key) || event.metaKey || event.altKey || event.ctrlKey) {
                return;
              }

              event.preventDefault();
              const next = (index + offsets[event.key] + keys.length) % keys.length;

              event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
              change(keys[next]);
            }}
            onClick={() => {
              change(mode);
            }}>
            <Icon
              size={17}
              aria-hidden />

            {message(mode)}
          </button>
        );
      })}
    </div>
  );
}
