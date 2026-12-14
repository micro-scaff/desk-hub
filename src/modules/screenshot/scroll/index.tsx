import {
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Mouse,
  ScanLine
} from "lucide-react";

import {
  describeError
} from "@/shared/utils/image";

import {
  Editor
} from "../components";
import styles from "./scroll.module.css";

interface IProps {
  active: boolean;
  onExtractText?: (blob: Blob) => void;
}

/** 滚动截取完成后进入同一个标注编辑器，保留裁切、遮挡、水印与识别能力。 */
export default function ScrollCapture({
  active, onExtractText
}: IProps): JSX.Element {
  const [
    url,
    setUrl
  ] = useState("");

  const [
    busy,
    setBusy
  ] = useState(false);

  const [
    message,
    setMessage
  ] = useState("");

  useEffect(() => {
    return () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [
    url
  ]);

  async function start(): Promise<void> {
    setBusy(true);
    setMessage("");

    try {
      const bytes = await window.deskHub.capture.scroll();

      if (bytes) {
        const blob = new Blob([
          new Uint8Array(bytes)
        ], {
          type: "image/png"
        });

        setUrl(URL.createObjectURL(blob));
      }
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.page}>
      <header>
        <h1>滚动截图</h1>

        <button
          className="btn primary"
          disabled={busy}
          onClick={start}>
          <ScanLine />
          {busy ? "截图中…" : "开始滚动截图"}
        </button>
      </header>

      {message && (
        <p role="alert">
          {message}
        </p>
      )}

      {url ? (
        <Editor
          active={active}
          key={url}
          source={url}
          onExtractText={onExtractText} />
      ) : (
        <div className={styles.guide}>
          <Mouse size={42} />
          <h2>框选一次，向下滚动生成长图</h2>

          <ol>
            <li>打开网页或文档，框选可滚动的正文，避开固定的页眉和工具栏。</li>
            <li>在原窗口向下滚动，每次不超过半屏，稍停至浮窗显示高度增加。</li>
            <li>点击浮窗的「完成」，检查长图后即可标注、复制或保存。</li>
          </ol>

          <p>单次最多截取 3 分钟，到时自动进入编辑器。取消会丢弃本次采集的画面。</p>
        </div>
      )}
    </section>
  );
}
