import {
  useEffect,
  useState
} from "react";

import {
  ScanLine,
  RefreshCcw,
  X
} from "lucide-react";

import t from "@/i18";
import {
  FileArtwork
} from "@/shared/components";
import describeError from "@/shared/utils/image/describeError";
import page from "@/shared/capture/page.module.css";
import {
  ClearBoard,
  Editor
} from "@/shared/capture/components";

import type IProps from "./IPropsindex";
import styles from "./scroll.module.css";

/**
 * 在滚动截图完成后打开长图标注编辑器，支持裁切、遮挡和文字识别。
 * @param props 工具状态和识别入口。
 * @param props.active 当前页面是否处于激活状态。
 * @param props.onExtractText 将合成长图交给文字识别工具的回调。
 * @returns 滚动采集与长图编辑页面。
 */
export default function ScrollCapture({
  active, onExtractText
}: IProps): React.JSX.Element {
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

  const retakeLabel = t((busy) ? "scroll:capturing" : "scroll:captureAgain");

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
            aria-label={t("scroll:dismissError")}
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
            <h1>
              {t("scroll:scrollingScreenshot")}
            </h1>

            <button
              className="btn primary"
              disabled={busy}
              onClick={start}>
              <ScanLine />
              {t((busy) ? "scroll:capturing" : "scroll:startScrollingScreenshot")}
            </button>
          </header>

          <div className={styles.guide}>
            <FileArtwork kind="scroll" />

            <h2>
              {t("scroll:scrollDownToCaptureACompleteLongImage")}
            </h2>

            <ol>
              <li>
                <strong>
                  {t("scroll:selectContent")}
                </strong>

                <span>
                  {t("scroll:avoidFixedHeadersAndToolbarsInPagesOr")}
                </span>
              </li>

              <li>
                <strong>
                  {t("scroll:scrollHalfAPage")}
                </strong>

                <span>
                  {t("scroll:scrollContinuouslyByHalfTheSelectionHeightIf")}
                </span>
              </li>

              <li>
                <strong>
                  {t("scroll:finishCapture")}
                </strong>

                <span>
                  {t("scroll:clickDoneInTheFloatingWindowToAnnotate")}
                </span>
              </li>
            </ol>

            <p>
              {t("scroll:theEditorOpensAutomaticallyAfter3MinutesCanceling")}
            </p>
          </div>
        </>
      )}
    </section>
  );
}
