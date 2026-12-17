import {
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Clipboard,
  ImagePlus,
  ScanLine
} from "lucide-react";

import {
  FileDrop
} from "@/shared/components";

import {
  ClearBoard,
  Editor
} from "./components";
import {
  useScreenshotSource
} from "./hooks";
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

  const {
    source, capturing, errorMessage, load, paste, clearBoard
  } = useScreenshotSource(active);

  function openImage(): void {
    inputRef.current?.click();
  }

  const hotkey = window.deskHub.mac
    ? shortcut.replace("Command", "⌘").replace("Control", "⌃").replace("Shift", "⇧").replace("Alt", "⌥").replaceAll("+", " ")
    : shortcut.replace("Control", "Ctrl").replaceAll("+", " + ");

  return (
    <section
      className={styles.page}
      onDragOver={event => {
        if (!event.dataTransfer.types.includes("Files")) {
          return;
        }

        event.preventDefault();
        setDragging(!capturing && !document.querySelector("dialog[open]"));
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
      <header className={styles.header}>
        <h1>屏幕截图</h1>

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

        {source && (
          <>
            {active && (
              <ClearBoard
                disabled={capturing}
                clear={clearBoard} />
            )}

            <button
              className="btn"
              title="打开图片，也可以将图片拖入编辑区"
              disabled={capturing}
              onClick={openImage}>
              <ImagePlus />
              打开图片
            </button>

            <button
              className="btn"
              title={window.deskHub.mac ? "粘贴图片 (⌘ V)" : "粘贴图片 (Ctrl + V)"}
              disabled={capturing}
              onClick={paste}>
              <Clipboard />
              粘贴图片
            </button>
          </>
        )}

        <button
          className={styles.hotkey}
          title="修改截图快捷键"
          aria-label={`修改截图快捷键，当前为 ${hotkey}`}
          onClick={onSettings}>
          <kbd>
            {hotkey}
          </kbd>
        </button>

        <button
          className="btn primary"
          onClick={() => {
            void load("capture");
          }}
          disabled={capturing}>
          <ScanLine />
          {capturing ? "截图中…" : "开始截图"}
        </button>
      </header>

      {errorMessage && (
        <p
          role="alert"
          className={styles.error}>
          {errorMessage}
        </p>
      )}

      {source ? (
        <Editor
          key={source}
          active={active}
          source={source}
          onExtractText={onExtractText} />
      ) : (
        <FileDrop
          title="拖入图片，开始标注"
          hint="支持 PNG、JPG 和 WebP 图片"
          disabled={capturing}
          browse={openImage}
          paste={paste} />
      )}

      {dragging && <div className={styles.dropHint}>松开以编辑图片</div>}
    </section>
  );
}
