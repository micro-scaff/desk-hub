import {
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  ScanLine,
  RefreshCcw,
  X
} from "lucide-react";

import {
  FileArtwork
} from "@/shared/components";
import {
  describeError
} from "@/shared/utils/image";
import page from "@/shared/capture/page.module.css";
import {
  ClearBoard,
  Editor
} from "@/shared/capture/components";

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

  const retakeLabel = busy ? "截图中…" : "重新截图";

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
    <section
      className={page.page}
      data-editing={Boolean(url)}>
      {message && (
        <div
          role="alert"
          className={page.error}>
          {message}

          <button
            aria-label="关闭错误提示"
            onClick={() => {
              setMessage("");
            }}>
            <X size={16} />
          </button>
        </div>
      )}

      {url ? (
        <Editor
          active={active}
          key={url}
          long
          source={url}
          controls={(
            <>
              <button
                type="button"
                title={retakeLabel}
                aria-label={retakeLabel}
                disabled={busy}
                onClick={start}>
                <RefreshCcw aria-hidden="true" />

                <span>
                  {retakeLabel}
                </span>
              </button>

              <ClearBoard
                long
                disabled={busy}
                clear={() => {
                  setUrl("");
                  setMessage("");
                }} />
            </>
          )}
          onExtractText={onExtractText} />
      ) : (
        <>
          <header className={page.header}>
            <h1>滚动截图</h1>

            <button
              className="btn primary"
              disabled={busy}
              onClick={start}>
              <ScanLine />
              {busy ? "截图中…" : "开始滚动截图"}
            </button>
          </header>

          <div className={styles.guide}>
            <FileArtwork kind="scroll" />
            <h2>向下滚动，截取完整长图</h2>

            <ol>
              <li>
                <strong>框选正文</strong>
                <span>避开网页或文档中固定的页眉和工具栏。</span>
              </li>

              <li>
                <strong>半页滚动</strong>
                <span>按选区高度的一半连续下滚。未对齐时回滚半页，再按提示继续。</span>
              </li>

              <li>
                <strong>完成截图</strong>
                <span>点击浮窗的「完成」，即可标注、复制或保存长图。</span>
              </li>
            </ol>

            <p>3 分钟后自动进入编辑器。取消会丢弃本次截图。</p>
          </div>
        </>
      )}
    </section>
  );
}
