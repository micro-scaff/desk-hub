import {
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  BrushCleaning,
  Clipboard,
  ImagePlus,
  ScanLine
} from "lucide-react";

import {
  Editor
} from "./components";
import {
  useScreenshotSource
} from "./hooks";
import landscape from "./assets/landscape.jpg";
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

  // 示例图只用于首次打开页面，清理画板后保留空白状态。
  const {
    source, capturing, errorMessage, load, paste, clearBoard
  } = useScreenshotSource(active, landscape);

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

        <button
          type="button"
          className="btn"
          title="移除当前图片、选区和全部标注，无法撤销"
          disabled={capturing || !source}
          onClick={clearBoard}>
          <BrushCleaning />
          清理画板
        </button>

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

        <button
          className={styles.hotkey}
          title="修改截图快捷键"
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
          demo={source === landscape}
          onExtractText={onExtractText} />
      ) : (
        <button
          type="button"
          className={styles.empty}
          disabled={capturing}
          onClick={openImage}>
          <ImagePlus size={36} />
          <strong>点击选择或拖入图片</strong>
          <span>也可以粘贴图片或开始截图</span>
        </button>
      )}

      {dragging && <div className={styles.dropHint}>松开以编辑图片</div>}
    </section>
  );
}
