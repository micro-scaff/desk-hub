import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  CSSProperties
} from "react";

import {
  Maximize,
  Minimize,
  Pause,
  Play,
  Volume2,
  VolumeX
} from "lucide-react";

import message from "../../utils/message";
import time from "../../utils/time";
import styles from "./trialPlayer.module.css";

interface IProps {
  adjustVolume: (value: number) => void;
  enabled: boolean;
  playing: boolean;
  elapsed: number;
  duration: number;
  toggle: () => void;
  seek: (value: number) => void;
}

function fill(ratio: number): CSSProperties {
  return {
    "--fill": `${Math.min(1, ratio) * 100}%`
  } as CSSProperties;
}

/**
 * 控制试录回放，音量仅作用于本次试听，不改变录制的混音参数。
 * @param props 播放状态、试听音量和进度回调。
 * @returns 可用键盘操作的播放控制条。
 */
export default function TrialControls(props: IProps): React.JSX.Element {
  const {
    enabled, playing, elapsed, duration, toggle
  } = props;

  const controlsRef = useRef<HTMLDivElement>(null);

  const [
    volume,
    setVolume
  ] = useState(1);

  const [
    muted,
    setMuted
  ] = useState(false);

  const [
    full,
    setFull
  ] = useState(false);

  const sound = message(muted ? "trialUnmute" : "trialMute");

  const screen = message(full ? "trialExitFull" : "trialFull");

  const play = message(playing ? "editPause" : "editPlay");

  const PlayIcon = playing ? Pause : Play;

  const Speaker = muted ? VolumeX : Volume2;

  const Size = full ? Minimize : Maximize;

  useEffect(() => {
    function change(): void {
      setFull(document.fullscreenElement === controlsRef.current?.parentElement);
    }

    document.addEventListener("fullscreenchange", change);

    return () => {
      document.removeEventListener("fullscreenchange", change);
    };
  }, []);

  function adjust(next: number): void {
    if (next > 0) {
      setVolume(next);
    }

    props.adjustVolume(next);
    setMuted(!next);
  }

  async function expand(): Promise<void> {
    if (full) {
      await document.exitFullscreen();
    } else {
      await controlsRef.current?.parentElement?.requestFullscreen();
    }
  }

  return (
    <div
      ref={controlsRef}
      className={styles.controls}>
      <button
        type="button"
        aria-label={play}
        title={play}
        disabled={!enabled}
        onClick={toggle}>
        <PlayIcon
          size={16}
          aria-hidden
          fill="currentColor" />
      </button>

      <span>
        {time(elapsed).slice(duration >= 3600 ? 0 : 3)}
      </span>

      <input
        aria-label={message("editSeek")}
        aria-valuetext={`${elapsed.toFixed(1)} ${message("editSeconds")}`}
        className={styles.seek}
        type="range"
        min={0}
        max={duration}
        step={0.1}
        disabled={!enabled}
        value={elapsed}
        style={fill(elapsed / duration)}
        onChange={event => {
          props.seek(event.currentTarget.valueAsNumber);
        }} />

      <span>
        {time(duration).slice(duration >= 3600 ? 0 : 3)}
      </span>

      <button
        type="button"
        aria-label={sound}
        title={sound}
        disabled={!enabled}
        onClick={() => {
          adjust(muted ? volume : 0);
        }}>
        <Speaker
          size={17}
          aria-hidden />
      </button>

      <input
        type="range"
        className={styles.volume}
        aria-label={message("trialVolume")}
        min={0}
        max={100}
        disabled={!enabled}
        value={muted ? 0 : Math.round(volume * 100)}
        style={fill(muted ? 0 : volume)}
        onChange={event => {
          adjust(event.currentTarget.valueAsNumber / 100);
        }} />

      {document.fullscreenEnabled && (
        <button
          type="button"
          aria-label={screen}
          title={screen}
          disabled={!enabled}
          onClick={event => {
            const trigger = event.currentTarget;

            void expand().catch(() => {
              trigger.focus();
            });
          }}>
          <Size
            size={16}
            aria-hidden />
        </button>
      )}
    </div>
  );
}
