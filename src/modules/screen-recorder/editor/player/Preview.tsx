import {
  useLayoutEffect,
  useRef,
  useState
} from "react";

import {
  AudioLines
} from "lucide-react";

import t from "@/i18";

import type IEdits from "../IEdits";
import type IPlayer from "./IPlayer";
import styles from "./preview.module.css";

interface IProps {
  edits: IEdits;
  player: IPlayer;
  sample: boolean;
}

/**
 * 以实际视频画幅定位字幕，避免横竖画面黑边影响字号和拖动坐标。
 * @param props 原片、播放控制与样式面板状态。
 * @param props.edits 录制草稿。
 * @param props.player 音视频播放状态。
 * @param props.sample 是否在没有字幕的时刻展示样例。
 * @returns 可拖动字幕的画面与同步音轨。
 */
export default function Preview({
  edits, player, sample
}: IProps): React.JSX.Element {
  const {
    item, draft, change
  } = edits;

  const {
    urls, audioOnly
  } = item;

  const {
    style, cues, originalMix
  } = draft;

  const {
    time, videoRef, systemRef, micRef
  } = player;

  const panelRef = useRef<HTMLDivElement>(null);

  const [
    frame,
    setFrame
  ] = useState({
    width: 0,
    height: 0
  });

  const text = cues.filter(cue => {
    return time >= cue.start && time < cue.end;
  }).map(cue => {
    return cue.text;
  }).join("\n");

  const scale = frame.height / 1080;

  useLayoutEffect(() => {
    const panel = panelRef.current;

    const video = videoRef.current;

    if (!panel || !video) {
      return;
    }

    function resize(): void {
      if (!panel || !video) {
        return;
      }

      const ratio = video.videoWidth / video.videoHeight || 16 / 9;

      const width = Math.min(panel.clientWidth, panel.clientHeight * ratio);

      setFrame({
        width,
        height: width / ratio
      });
    }

    const observer = new ResizeObserver(resize);

    observer.observe(panel);
    video.addEventListener("loadedmetadata", resize);
    resize();

    return () => {
      observer.disconnect();
      video.removeEventListener("loadedmetadata", resize);
    };
  }, [
    videoRef
  ]);

  return (
    <div
      className={styles.preview}
      ref={panelRef}>
      <div
        className={styles.frame}
        style={frame}>
        <video
          ref={videoRef}
          src={urls.video}
          muted={!originalMix}
          preload="metadata"
          aria-label={t("recorder:editPreview")}
          onError={() => {
            edits.report(t("recorder:editPlaybackError"));
          }} />

        {audioOnly && (
          <AudioLines
            size={54}
            aria-label={t("recorder:editAudio")} />
        )}

        {urls.system && (
          <audio
            ref={systemRef}
            crossOrigin="anonymous"
            src={urls.system}
            preload="metadata"
            aria-label={t("recorder:editSystem")} />
        )}

        {urls.mic && (
          <audio
            ref={micRef}
            crossOrigin="anonymous"
            src={urls.mic}
            preload="metadata"
            aria-label={t("recorder:editMic")} />
        )}

        {(text || sample) && (
          <div
            className={styles.caption}
            onPointerDown={event => {
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={event => {
              if (!event.currentTarget.parentElement || !event.currentTarget.hasPointerCapture(event.pointerId)) {
                return;
              }

              const box = event.currentTarget.parentElement.getBoundingClientRect();

              const x = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));

              const y = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height));

              change({
                style: {
                  ...style,
                  x,
                  y
                }
              }, "position");
            }}
            style={{
              top: `${style.y * 100}%`,
              left: `${style.x * 100}%`,
              fontFamily: style.font,
              fontSize: style.size * scale,
              color: style.color,
              backgroundColor: style.background + Math.round(style.opacity * 255).toString(16).padStart(2, "0"),
              WebkitTextStroke: `${style.stroke * 2 * scale}px ${style.outline}`
            }}>
            {text || t("recorder:editSample")}
          </div>
        )}
      </div>
    </div>
  );
}
