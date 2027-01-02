/**
 * 显示录制预览、来源切换和隐私遮挡操作。
 */
import {
  useEffect,
  useRef
} from "react";

import {
  Check,
  Shield,
  Undo2
} from "lucide-react";

import type {
  ISource,
  IStatus,
  ISetup,
  IMaskEditor
} from "../../types";
import message from "../../utils/message";
import Source from "./Source";
import EmptyPreview from "./EmptyPreview";
import AudioStage from "./AudioStage";
import SourceFrame from "./SourceFrame";
import styles from "./preview.module.css";

interface IProps extends ISetup {
  source?: ISource;
  editor: IMaskEditor;
  sources: ISource[];
  needsAccess: boolean;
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
    value: v, source, stream, editor, status
  } = props;

  const audio = v.mode === "audio";

  const videoRef = useRef<HTMLVideoElement>(null);

  const mask = editor.active;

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
    <div className={styles.root}>
      <div className={styles.preview}>
        {audio && (
          <AudioStage
            status={status}
            muted={muted} />
        )}

        {!audio && !stream && !source?.image && (
          <EmptyPreview
            needsAccess={props.needsAccess}
            selected={Boolean(source)}
            reload={props.reload}
            warn={props.warn} />
        )}

        {!audio && source && (stream || source.image) && (stream ? (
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
            source={source} />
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

            {!audio && source?.image && (v.mode !== "region" || v.region) && (
              <>
                {v.masks.length > 0 && (
                  <button
                    type="button"
                    title={message("removeMask")}
                    aria-label={message("removeMask")}
                    onClick={() => {
                      editor.remove(v.masks.length - 1);
                    }}>
                    <Undo2
                      size={16}
                      aria-hidden />
                  </button>
                )}

                <button
                  type="button"
                  ref={editor.triggerRef}
                  aria-pressed={mask}
                  onClick={() => {
                    if (mask && v.masks.length === 0) {
                      props.warn(message("maskEmpty"));
                    }

                    editor.toggle();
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
