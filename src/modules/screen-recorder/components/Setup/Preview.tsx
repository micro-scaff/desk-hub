/**
 * 显示录制预览、来源切换和隐私遮挡操作。
 */
import {
  useEffect,
  useRef,
  useState
} from "react";

import {
  Check,
  MonitorPlay,
  Shield,
  Undo2
} from "lucide-react";

import type {
  ISource,
  IStatus,
  ISetup
} from "../../types";
import message from "../../utils/message";
import Source from "./Source";
import AudioStage from "./AudioStage";
import SourceFrame from "./SourceFrame";
import styles from "./preview.module.css";

interface IProps extends ISetup {
  source?: ISource;
  sources: ISource[];
  reload: () => Promise<void>;
  stream?: MediaStream;
  status?: IStatus;
}

/**
 * 保持录屏画布和下方工具栏的尺寸不随预览、遮挡和切换模式变化。
 * @param props 截图来源、预览流、音量和设置回调。
 * @returns 画布及与当前模式有关的操作。
 */
export default function Preview(props: IProps): React.JSX.Element {
  const {
    value: v, source, stream, change, status
  } = props;

  const audio = v.mode === "audio";

  const videoRef = useRef<HTMLVideoElement>(null);

  const [
    mask,
    setMask
  ] = useState(false);

  const track = stream?.getVideoTracks()[0]?.getSettings();

  const size = track?.width && track.height ? `${track.width} × ${track.height}` : "";

  useEffect(() => {
    const video = videoRef.current;

    if (video) {
      video.srcObject = stream ?? null;
    }

    return () => {
      if (video) {
        video.srcObject = null;
      }
    };
  }, [
    stream
  ]);

  const inputs = [
    (status?.system ?? v.system) && message("system"),
    (status?.mic ?? v.mic) && message("mic")
  ].filter(Boolean).join(" · ");

  const muted = !inputs;

  const showSource = !audio || (v.system && !source);

  const MaskIcon = mask ? Check : Shield;

  return (
    <div
      className={styles.root}
      onKeyDown={event => {
        if (mask && event.key === "Escape") {
          setMask(false);
        }
      }}>
      <div className={styles.preview}>
        {audio && (
          <AudioStage
            status={status}
            muted={muted} />
        )}

        {!audio && !source && (
          <div className={styles.empty}>
            <MonitorPlay
              size={40}
              strokeWidth={1.5}
              aria-hidden />

            {message("emptyPreview")}
          </div>
        )}

        {!audio && source && (stream ? (
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            aria-label={message("preview")} />
        ) : (
          <SourceFrame
            key={source.id}
            {...props}
            source={source}
            mask={mask} />
        ))}
      </div>

      <div className={styles.row}>
        {stream ? (
          <>
            <span>
              {audio ? inputs || message("noSignal") : source?.name}
            </span>

            <span>
              {size}
            </span>
          </>
        ) : (
          <>
            {!mask && showSource && <Source {...props} />}

            {mask && (
              <span role="status">
                {message("maskHelp")}
              </span>
            )}

            {!showSource && !muted && (
              <span>
                {inputs}
              </span>
            )}

            {!audio && source && (v.mode !== "region" || v.region) && (
              <>
                {v.masks.length > 0 && (
                  <button
                    type="button"
                    title={message("removeMask")}
                    aria-label={message("removeMask")}
                    onClick={() => {
                      change({
                        masks: v.masks.slice(0, -1)
                      });
                    }}>
                    <Undo2
                      size={16}
                      aria-hidden />
                  </button>
                )}

                <button
                  type="button"
                  aria-pressed={mask}
                  onClick={() => {
                    if (mask && v.masks.length === 0) {
                      props.warn(message("maskEmpty"));
                    }

                    setMask(!mask);
                  }}>
                  <MaskIcon
                    size={16}
                    aria-hidden />

                  {message(mask ? "maskDone" : "masks")}
                  {v.masks.length > 0 && ` (${v.masks.length})`}
                </button>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
