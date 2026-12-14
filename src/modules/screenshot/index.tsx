import {
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  ScanLine
} from "lucide-react";

import {
  Editor
} from "./components";
import landscape from "./assets/landscape.jpg";
import styles from "./screenshot.module.css";

interface IScreenshotProps {
  shortcut: string;
  onSettings: () => void;
  onExtractText?: (image: Blob) => void;
}

export default function Screenshot({
  shortcut, onSettings, onExtractText
}: IScreenshotProps): JSX.Element {
  const [
    source,
    setSource
  ] = useState(landscape);

  const [
    capturing,
    setCapturing
  ] = useState(false);

  const [
    errorMessage,
    setErrorMessage
  ] = useState("");

  useEffect(() => {
    return () => {

      // 示例图由构建工具管理，仅释放本页为截图创建的临时地址。
      if (source !== landscape) {
        URL.revokeObjectURL(source);
      }
    };
  }, [
    source
  ]);

  async function start(): Promise<void> {
    setCapturing(true);
    setErrorMessage("");

    try {
      const png = await window.deskHub.capture.start();

      if (png) {
        const blob = new Blob([
          new Uint8Array(png)
        ], {
          type: "image/png"
        });

        setSource(URL.createObjectURL(blob));
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message.replace(/^.*Error: /, "") : "无法开始截图，请重试。");
    } finally {
      setCapturing(false);
    }
  }

  const hotkey = window.deskHub.mac
    ? shortcut.replace("Command", "⌘").replace("Control", "⌃").replace("Shift", "⇧").replace("Alt", "⌥").replaceAll("+", " ")
    : shortcut.replace("Control", "Ctrl").replaceAll("+", " + ");

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1>屏幕截图</h1>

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
          onClick={start}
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

      <Editor
        key={source}
        source={source}
        demo={source === landscape}
        onExtractText={onExtractText} />
    </section>
  );
}
