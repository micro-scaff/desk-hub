import {
  useEffect,
  useState
} from "react";

import {
  EyeOff,
  GripVertical,
  Mic,
  MicOff,
  Pause,
  Pencil,
  Play,
  Square,
  Volume2,
  VolumeX
} from "lucide-react";

import type {
  IStatus,
  TAction
} from "../../types";
import message from "../../utils/message";
import time from "../../utils/time";
import styles from "./controls.module.css";

const api = window.deskHub.recorder;

/**
 * 悬浮录制控制条，展示两路音量和实时字幕。
 * @returns 独立透明窗口中的控制条。
 */
export default function Bar(): React.JSX.Element | null {
  const [
    state,
    setState
  ] = useState<IStatus>();

  useEffect(() => {
    document.body.style.background = "transparent";

    return api.status(setState);
  }, []);

  if(!state) {
    return null;
  }

  const {
    paused, seconds, mic, system, remaining, bytes, notice, subtitle
  } = state;

  const actions:[TAction, typeof Pause, string][] = [
    [
      "pause",
      paused ? Play : Pause,
      paused ? "resume" : "pause"
    ],
    [
      "stop",
      Square,
      "stop"
    ],
    [
      "mic",
      mic ? Mic : MicOff,
      "mic"
    ],
    [
      "system",
      system ? Volume2 : VolumeX,
      "system"
    ],
    [
      "draw",
      Pencil,
      "draw"
    ],
    [
      "hide",
      EyeOff,
      "hide"
    ]
  ];

  return (
    <div className={styles.wrapper}>
      <div className={styles.bar}>
        <GripVertical
          className={styles.handle}
          size={18} />

        <div className={styles.clock}>
          <strong>
            {message(paused ? "paused" : "recording")}
            {" "}
            {time(seconds)}
          </strong>

          <small>
            {(bytes / 1_048_576).toFixed(1)}
            {" "}
MB
            {" "}
            {remaining > 0 && ` · ${ message("remaining") } ${ time(remaining)}`}
          </small>
        </div>

        {actions.map(([
          name,
          icon,
          title
        ]) => {
          const Icon = icon;

          const audio = name === "mic" || name === "system";

          return (
            <button
              key={name}
              type="button"
              title={message(title)}
              aria-label={message(title)}
              disabled={name === "draw" && state.audioOnly}
              aria-pressed={audio ? state[name] : undefined}
              className={name === "stop" ? "btn danger" : "btn"}
              onClick={() => {
                api.action(name);
              }}>
              <Icon size={18} />

              {audio && (
                <meter
                  min="0"
                  max="1"
                  value={state.levels[name === "mic" ? 1 : 0] ?? 0} />
              )}
            </button>
          );
        })}
      </div>

      {(notice || subtitle) && (
        <div className={styles.line}>
          {notice || subtitle}
        </div>
      )}
    </div>
  );
}
