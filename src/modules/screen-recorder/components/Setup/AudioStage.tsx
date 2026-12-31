import {
  useEffect,
  useRef
} from "react";

import {
  AudioLines
} from "lucide-react";

import message from "../../utils/message";
import time from "../../utils/time";
import type {
  IStatus
} from "../../types";
import styles from "./audioStage.module.css";

interface IProps {
  muted: boolean;
  status?: IStatus;
}

/**
 * 仅录音时根据两路实际采集电平绘制最近一段时间的信号，待机时不打开设备。
 * @param props 静音状态和采集反馈。
 * @param props.muted 两路音源是否均未选择。
 * @param props.status 采集状态，未开始预览时为空。
 * @returns 录音提示、输入电平和录制时间。
 */
export default function AudioStage({
  muted, status
}: IProps): React.JSX.Element {
  const pathRef = useRef<SVGPathElement>(null);

  const historyRef = useRef<number[]>([]);

  useEffect(() => {
    if (!status) {
      historyRef.current = [];

      return;
    }

    if (!pathRef.current || status.paused) {
      return;
    }

    const level = Math.max(status.system ? status.levels[0] : 0, status.mic ? status.levels[1] : 0);

    const history = historyRef.current;

    history.push(Math.min(1, level));

    if (history.length > 56) {
      history.shift();
    }

    pathRef.current.setAttribute("d", history.map((amplitude, index) => {
      const peak = 1 + 28 * amplitude;

      return `M${(56 - history.length + index) * 6 + 3} ${30 - peak}v${peak * 2}`;
    }).join(" "));
  }, [
    status
  ]);

  return (
    <div className={styles.stage}>
      {status ? (
        <svg
          viewBox="0 0 336 60"
          aria-label={message("inputLevels")}
          role="img">
          <path
            d="M3 30h330"
            strokeDasharray="0 6"
            opacity={0.36} />

          <path ref={pathRef} />
        </svg>
      ) : (
        <AudioLines
          size={38}
          strokeWidth={1.5}
          aria-hidden />
      )}

      <strong>
        {status && (status.seconds > 0 || status.paused) ? time(status.seconds) : message("audio")}
      </strong>

      <small>
        {status ? message("modeAudioHint") : message(muted ? "chooseInputs" : "listenHint")}
      </small>
    </div>
  );
}
