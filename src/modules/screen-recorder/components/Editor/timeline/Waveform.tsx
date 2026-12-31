import {
  useEffect,
  useState
} from "react";

import type {
  TTrack
} from "../../../types";
import styles from "./timeline.module.css";

/**
 * 按源轨显示峰值，解码失败时保留空轨，其他播放与导出操作不受影响。
 * @param props 录音来源。
 * @param props.id 素材编号。
 * @param props.track 系统声或麦克风。
 * @returns 音轨对应的波形图。
 */
export default function Waveform({
  id, track
}: {id: string;
track: TTrack;}):React.JSX.Element {
  const [
    path,
    setPath
  ] = useState("");

  useEffect(() => {
    let disposed = false;

    const timer = window.setTimeout(() => {
      void window.deskHub.recorder.waveform(id, track).then(peaks => {
        if (disposed) {
          return;
        }

        const points = peaks.map((peak, index) => {
          const height = Math.round(98 * Math.sqrt(peak));

          return `M${index} ${100 - height}V${101 + height}`;
        });

        setPath(points.join(""));
      }).catch(() => {
        if(!disposed) {
          setPath("");
        }
      });
    }, 100);

    return () => {
      disposed = true;
      window.clearTimeout(timer);
    };
  }, [
    id,
    track
  ]);

  return (
    <svg
      viewBox="0 0 1000 200"
      preserveAspectRatio="none"
      aria-hidden="true">
      <path
        d={path}
        className={styles.wave}
        strokeWidth={2} />
    </svg>
  );
}
