import {
  Mic,
  Volume2
} from "lucide-react";

import {
  Select
} from "@/shared/components";

import message from "../../utils/message";
import type {
  IAudioCheck
} from "../../types";
import deviceOptions from "../../utils/audio/deviceOptions";
import useMediaDevices from "../../hooks/useMediaDevices";
import useDetection from "../../hooks/useDetection";
import styles from "./audioCheck.module.css";

function Panel(props: IAudioCheck): React.JSX.Element {
  const {
    micId, speakerId, onChange, disabled
  } = props;

  const {
    devices, failed, refresh
  } = useMediaDevices();

  const {
    progress, results, reset, toggle
  } = useDetection(props, refresh);

  function group(mode: "mic" | "speaker"): React.JSX.Element {
    const mic = mode === "mic";

    const kind = mic ? "audioinput" : "audiooutput";

    const value = mic ? micId : speakerId;

    const label = message(mic ? "mic" : "audioCheckSpeaker");

    const Icon = mic ? Mic : Volume2;

    const current = progress?.mode === mode ? progress : undefined;

    const result = results[mode];

    const error = !current && result?.error;

    const noSink = !mic && typeof HTMLMediaElement.prototype.setSinkId !== "function";

    const hint = mic ? "audioCheckMicHint" : "audioCheckSpeakerHint";

    const test = mic ? "audioCheckTestMic" : "audioCheckTestSpeaker";

    return (
      <section
        className={styles.block}
        aria-label={label}>
        <h3 className={styles.heading}>
          <Icon
            size={18}
            aria-hidden />

          {label}

          {current?.remaining && (
            <span className={styles.count}>
              {current.remaining}
              {message("editSeconds")}
            </span>
          )}
        </h3>

        <div className={styles.controls}>
          <Select
            className={styles.select}
            label={label}
            value={value}
            options={deviceOptions(noSink ? [] : devices, kind, value, label)}
            disabled={disabled || Boolean(progress) || (noSink && !value)}
            onChange={next => {
              reset();
              onChange(mic ? {
                micId: next
              } : {
                speakerId: next
              });
            }} />

          <button
            type="button"
            className={`btn ${styles.button}`}
            disabled={disabled || Boolean(progress && !current)}
            onClick={() => {
              toggle(mode);
            }}>
            {message(current ? "probeStop" : test)}
          </button>
        </div>

        {mic && (
          <meter
            aria-label={message("audioCheckLevel")}
            className={styles.meter}
            min={0}
            max={1}
            value={current?.level ?? 0} />
        )}

        <p
          className={error ? styles.error : styles.hint}
          role="status"
          aria-atomic="true">
          {message(current?.key ?? result?.key ?? hint)}
        </p>
      </section>
    );
  }

  return (
    <div className={styles.groups}>
      {group("mic")}
      {group("speaker")}

      {failed && (
        <p
          className={styles.error}
          role="status">
          {message("audioCheckListError")}
        </p>
      )}
    </div>
  );
}

/**
 * 在独立的检测面板中试录麦克风、试听扬声器，切换设备后丢弃上次结果。
 * @param props 选定设备、声音处理及检测互斥配置。
 * @returns 使用全局下拉框的两组音频检测控件，隐藏时卸载并释放设备。
 */
export default function AudioCheck(props: IAudioCheck): React.JSX.Element | null {
  if (props.active === false) {
    return null;
  }

  return (
    <Panel {...props} />
  );
}
