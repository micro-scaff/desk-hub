import {
  useEffect,
  useState
} from "react";

import {
  Select
} from "@/shared/components";

import useMediaDevices from "../../hooks/useMediaDevices";
import deviceOptions from "../../utils/audio/deviceOptions";
import type {
  IControls
} from "../../types";
import AudioCheckLink from "./AudioCheckLink";
import message from "../../utils/message";
import styles from "./setup.module.css";

/**
 * 自动读取已授权设备，用户主动请求时才打开尚未授权的麦克风或摄像头。
 * @param props 录制参数、更新回调、音频检查入口与开关构造方法。
 * @returns 录音和摄像头选项。
 */
export default function DeviceOptions(props: IControls): React.JSX.Element {
  const {
    value: v, change, warn, check
  } = props;

  const {
    devices, refresh, failed
  } = useMediaDevices();

  const [
    requesting,
    setRequesting
  ] = useState(false);

  const camera = v.camera && v.mode !== "audio";

  useEffect(() => {
    if (v.mic || camera) {
      void refresh();
    }
  }, [
    v.mic,
    v.micId,
    camera,
    v.cameraId,
    refresh
  ]);

  function named(kind: MediaDeviceKind): boolean {
    return devices.some(device => {
      return device.kind === kind && Boolean(device.label);
    });
  }

  const audioAccess = v.mic && !named("audioinput");

  const videoAccess = camera && !named("videoinput");

  async function allow(): Promise<void> {
    setRequesting(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: audioAccess,
        video: videoAccess
      });

      try {
        await refresh();
      } finally {
        for (const track of stream.getTracks()) {
          track.stop();
        }
      }
    } finally {
      setRequesting(false);
    }
  }

  function device(isCamera: boolean): React.JSX.Element {
    const key = isCamera ? "cameraId" : "micId";

    const label = message(isCamera ? "camera" : "mic");

    const options = deviceOptions(devices, isCamera ? "videoinput" : "audioinput", v[key], label);

    return (
      <label>
        {label}

        <Select
          label={label}
          value={v[key]}
          options={options}
          disabled={requesting || options.length === 1}
          onChange={value => {
            change({
              [key]: value
            });
          }} />
      </label>
    );
  }

  return (
    <>
      <AudioCheckLink onSettings={props.onSettings} />

      <div className={styles.checks}>
        {check("denoise")}
        {check("echo")}
        {check("duck")}
      </div>

      {failed && (v.mic || camera) && (
        <small role="status">
          {message("deviceUnavailable")}
        </small>
      )}

      {v.mic && device(false)}
      {camera && device(true)}

      {(audioAccess || videoAccess) && (
        <button
          className="btn"
          disabled={requesting}
          onClick={() => {
            void allow().catch(warn);
          }}>
          {message(requesting ? "working" : "permission")}
        </button>
      )}
    </>
  );
}
