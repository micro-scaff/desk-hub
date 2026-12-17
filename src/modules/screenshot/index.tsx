import {
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  X
} from "lucide-react";

import {
  FileDrop
} from "@/shared/components";
import shortcutLabel from "@/shared/utils/shortcutLabel";

import SourceActions from "./components/Workspace/SourceActions";
import {
  Editor
} from "./components";
import {
  useScreenshotSource
} from "./hooks";
import Workspace from "./components/Workspace/Workspace";
import CaptureOptions from "./components/CaptureOptions/CaptureOptions";
import styles from "./screenshot.module.css";

interface IScreenshotProps {
  active: boolean;
  shortcut: string;
  onSettings: () => void;
  onExtractText?: (image: Blob) => void;
}

export default function Screenshot({
  active, shortcut, onSettings, onExtractText
}: IScreenshotProps): JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);

  const [
    dragging,
    setDragging
  ] = useState(false);

  const state = useScreenshotSource(active);

  const {
    source, initialMarks, captureState, errorMessage, dismissError, load, paste
  } = state;

  const capturing = captureState === "busy";

  function openImage(): void {
    inputRef.current?.click();
  }

  const hotkey = shortcut.split("+").map(key => {
    if (window.deskHub.mac && (key === "Control" || key === "Shift")) {
      return key === "Control" ? "⌃" : "⇧";
    }

    return shortcutLabel(key, window.deskHub.mac);
  }).join(window.deskHub.mac ? " " : " + ");

  return (
    <section
      className={styles.page}
      inert={captureState === "locked"}
      data-editing={Boolean(source)}
      onDragOver={event => {
        if (!event.dataTransfer.types.includes("Files")) {
          return;
        }

        event.preventDefault();
        setDragging(captureState === "idle" && !document.querySelector("dialog[open]"));
      }}
      onDragLeave={event => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          setDragging(false);
        }
      }}
      onDrop={event => {
        setDragging(false);
        const file = event.dataTransfer.files.item(0);

        if (!file) {
          return;
        }

        event.preventDefault();
        void load(file);
      }}>
      <input
        ref={inputRef}
        type="file"
        hidden
        accept="image/png,image/jpeg,image/webp"
        onChange={event => {
          const file = event.target.files?.item(0);

          if (file) {
            void load(file);
          }

          event.target.value = "";
        }} />

      {errorMessage && (
        <div
          role="alert"
          className={styles.error}>
          {errorMessage}

          <button
            aria-label="关闭错误提示"
            onClick={dismissError}>
            <X size={16} />
          </button>
        </div>
      )}

      {source ? (
        <Editor
          key={source}
          initialMarks={initialMarks}
          active={active}
          source={source}
          controls={(
            <SourceActions
              state={state}
              active={active}
              openImage={openImage}
              onSettings={onSettings}
              hotkey={hotkey} />
          )}
          onExtractText={onExtractText} />
      ) : (
        <>
          <header className={styles.header}>
            <h1>屏幕截图</h1>

            <Workspace
              load={load}
              disabled={capturing} />

            <button
              className={styles.hotkey}
              title="修改截图快捷键"
              aria-label={`修改截图快捷键，当前为 ${hotkey}`}
              onClick={onSettings}>
              <kbd>
                {hotkey}
              </kbd>
            </button>

            <CaptureOptions
              load={load}
              capturing={capturing} />
          </header>

          <FileDrop
            title="拖入图片，开始标注"
            hint="支持 PNG、JPG 和 WebP 图片"
            disabled={capturing}
            browse={openImage}
            paste={paste} />
        </>
      )}

      {dragging && <div className={styles.dropHint}>松开以编辑图片</div>}
    </section>
  );
}
