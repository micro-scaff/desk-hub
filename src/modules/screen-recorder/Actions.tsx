import {
  useState
} from "react";

import {
  Circle,
  Eye,
  Pause,
  Play,
  Square,
  Timer
} from "lucide-react";

import type useRecording from "./useRecording";
import type config from "./config";
import message from "./message";
import time from "./time";
import styles from "./actions.module.css";

/**
 * 按当前会话阶段切换录制、预览、暂停和停止操作。
 * @param props 录制流程和当前选项。
 * @param props.record 当前会话。
 * @param props.value 当前选项。
 * @param props.onRun 隐藏未关闭的试录，避免同时播放。
 * @returns 底部操作组。
 */
export default function Actions({
  record, value, onRun
}:{record: ReturnType<typeof useRecording>;
value: ReturnType<typeof config>;
onRun: () => void;}): React.JSX.Element {
  const {
    phase, status, action, run, stop
  } = record;

  const [
    testing,
    setTesting
  ] = useState(false);

  if(phase === "recording" && status) {
    const label = testing ? "trialRunning" : "recording";

    return (
      <>
        <strong className={styles.elapsed}>
          {message(status.paused ? "paused" : label)}
          {" · "}
          {testing ? `${time(status.seconds).slice(3)} / 00:05` : time(status.seconds)}
        </strong>

        <button
          className="btn"
          onClick={() => {
            action("restore");
          }}>
          {message("restore")}
        </button>

        <button
          className="btn"
          onClick={() => {
            action("pause");
          }}>
          {status.paused ? <Play /> : <Pause />}
          {message(status.paused ? "resume" : "pause")}
        </button>

        <button
          className="btn danger"
          onClick={() => {
            void stop();
          }}>
          <Square />
          {message("stop")}
        </button>
      </>
    );
  }

  if(phase) {
    return (
      <>
        <strong
          className={styles.elapsed}
          role="status">
          {phase === "preview" ? message("inProgress") : (phase === "recording" ? message("opening") : phase)}
        </strong>

        <button
          className="btn"
          disabled={phase === message("saving")}
          onClick={() => {
            void stop();
          }}>
          {message(phase === "preview" ? "closePreview" : "cancel")}
        </button>
      </>
    );
  }

  return (
    <>
      <button
        className={`btn ${styles.preview}`}
        onClick={() => {
          onRun();
          void run(value, "preview");
        }}>
        <Eye aria-hidden />
        {message("preview")}
      </button>

      <button
        className="btn"
        onClick={() => {
          onRun();
          setTesting(true);
          void run(value, "test");
        }}>
        <Timer aria-hidden />
        {message("trial")}
      </button>

      <button
        className={`btn danger ${styles.start}`}
        onClick={() => {
          onRun();
          setTesting(false);
          void run(value, "record");
        }}>
        <Circle
          className={styles.dot}
          fill="currentColor"
          aria-hidden />

        {message(value.schedule ? "schedule" : "start")}
      </button>
    </>
  );
}
