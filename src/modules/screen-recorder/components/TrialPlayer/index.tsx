import {
  useEffect,
  useRef,
  useState
} from "react";

import {
  AudioLines,
  CircleAlert,
  Play
} from "lucide-react";

import message from "../../utils/message";
import type {
  IRecording
} from "../../types";
import useTrialSpeaker from "../../hooks/useTrialSpeaker";
import TrialControls from "./TrialControls";
import styles from "./trialPlayer.module.css";

/**
 * 使用所选扬声器回放试录，切换工具、设备或隐藏窗口时立即暂停。
 * @param props 本地素材与页面可见性。
 * @param props.item 要播放的试录，音频模式共享同一进度控制。
 * @param props.history 从历史列表打开，设备就绪后自动播放一次。
 * @param props.active 当前录屏页是否可见。
 * @returns 含进度、音量和全屏控制的试录画面。
 */
export default function TrialPlayer({
  item, active, history = false
}: {
  history?: boolean;
  item: IRecording;
  active: boolean;
}): React.JSX.Element {
  const autoplayRef = useRef(history);

  const videoRef = useRef<HTMLVideoElement>(null);

  const {
    ready, failed
  } = useTrialSpeaker(videoRef, active);

  const [
    playing,
    setPlaying
  ] = useState(false);

  const [
    unplayable,
    setUnplayable
  ] = useState(false);

  const [
    elapsed,
    setElapsed
  ] = useState(0);

  const enabled = ready && !failed && !unplayable;

  useEffect(() => {
    if (!(enabled && autoplayRef.current && !document.hidden)) {
      return;
    }

    autoplayRef.current = false;
    void videoRef.current?.play().catch(() => {

      // 系统限制自动播放时仍可用播放键启动。
    });
  }, [
    enabled
  ]);

  function toggle(): void {
    const video = videoRef.current;

    if (!video || !enabled) {
      return;
    }

    if (!video.paused) {
      video.pause();

      return;
    }

    void video.play().catch(error => {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setUnplayable(true);
      }
    });
  }

  return (
    <div className={styles.player}>
      <div className={styles.stage}>
        <video
          ref={videoRef}
          src={item.urls.video}
          preload="auto"
          playsInline
          aria-label={history ? item.name : message("replay")}
          onTimeUpdate={event => {
            setElapsed(event.currentTarget.currentTime);
          }}
          onPlay={() => {
            setPlaying(true);
          }}
          onPause={() => {
            setPlaying(false);
          }}
          onError={() => {
            setUnplayable(true);
          }} />

        {item.audioOnly && (
          <AudioLines
            className={styles.wave}
            size={100}
            aria-hidden />
        )}

        {failed || unplayable ? (
          <div
            role="alert"
            className={styles.error}>
            <CircleAlert
              size={22}
              aria-hidden />

            {message(failed ? "outputError" : "editPlaybackError")}
          </div>
        ) : (
          <button
            type="button"
            className={styles.overlay}
            aria-label={message(playing ? "editPause" : "editPlay")}
            onClick={toggle}
            disabled={!enabled}>
            {!playing && (
              <Play
                size={22}
                fill="currentColor"
                aria-hidden />
            )}
          </button>
        )}
      </div>

      <TrialControls
        enabled={enabled}
        playing={playing}
        elapsed={elapsed}
        duration={item.duration}
        seek={next => {
          const video = videoRef.current;

          if (video) {
            video.currentTime = next;
            setElapsed(next);
          }
        }}
        adjustVolume={value => {
          const video = videoRef.current;

          if (video) {
            video.muted = !value;

            if (value) {
              video.volume = value;
            }
          }
        }}
        toggle={toggle} />
    </div>
  );
}
