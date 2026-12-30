import {
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Trash2
} from "lucide-react";

import t from "@/i18";
import {
  Select
} from "@/shared/components";
import type {
  TAnnotation
} from "@/shared/capture/utils/drawing";
import Modal from "@/shared/capture/components/OutputMenu/Modal";

import useHistory from "./useHistory";
import styles from "./Workspace.module.css";

interface IProps {
  inline: boolean;
  close: () => void;
  create: (file: Blob, marks?: TAnnotation[]) => void;
}

/**
 * 浏览本机历史，区分已保存的原文件、缓存和会话副本。
 * @param props 显示模式及关闭、打开回调。
 * @returns 截图历史面板。
 */
export default function HistoryPanel(props: IProps): React.JSX.Element {
  const {
    inline, close, create
  } = props;

  const {
    busy, item, items, index, message, view, clearing, setClearing, setIndex, open, remove, reveal
  } = useHistory(create);

  const source = item?.cached ? "screenshot:cachedImage" : (item?.saved ? "screenshot:savedLocally" : "screenshot:currentSessionOnly");

  return (
    <Modal
      inline={inline}
      title={t("screenshot:screenshotHistory")}
      close={() => {
        if (!busy) {
          close();
        }
      }}>
      {message && (
        <p role="status">
          {message}
        </p>
      )}

      {item && (
        <>
          <div className={styles.history}>
            <button
              className="btn"
              aria-label={t("screenshot:previousImage")}
              disabled={index === 0 || busy || Boolean(clearing)}
              onClick={() => {
                return setIndex(index - 1);
              }}>
              <ChevronLeft />
            </button>

            <Select
              label={t("screenshot:history")}
              value={index}
              disabled={busy || Boolean(clearing)}
              options={items.map((entry, i) => {
                return {
                  value: i,
                  label: `${i + 1} · ${new Date(entry.created).toLocaleString()}${entry.editable ? t("screenshot:copy") : ""}`
                };
              })}
              onChange={value => {
                return setIndex(Number(value));
              }} />

            <button
              className="btn"
              aria-label={t("screenshot:nextImage")}
              disabled={index === items.length - 1 || busy || Boolean(clearing)}
              onClick={() => {
                return setIndex(index + 1);
              }}>
              <ChevronRight />
            </button>
          </div>

          <div className={styles.preview}>
            {view &&
              (item.editable ? (
                <span>
                  {t("screenshot:editableCopyOpenToViewAnnotationsAndSource")}
                </span>
              ) : (
                <img
                  src={view.url}
                  alt={t("screenshot:screenshotPreview")} />
              ))}
          </div>

          <p className={styles.source}>
            {`${item.width} × ${item.height} px · ${t(source)} · ${index + 1} / ${items.length}`}

            {item.saved && (
              <button
                type="button"
                className="btn"
                disabled={busy || !view || Boolean(clearing)}
                title={t("screenshot:showInFolder")}
                aria-label={t("screenshot:showInFolder")}
                onClick={() => {
                  void reveal();
                }}>
                <FolderOpen size={16} />
              </button>
            )}
          </p>

          {clearing ? (
            <>
              <p role="alert">
                {t((clearing === "all") ? "screenshot:clearAllScreenshotHistory" : "screenshot:removeThisHistoryRecord")}
                {t("screenshot:separatelySavedImagesAreUnaffected")}
              </p>

              <footer>
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() => {
                    return setClearing("");
                  }}>
                  {t("screenshot:cancel")}
                </button>

                <button
                  className="btn danger"
                  disabled={busy}
                  onClick={() => {
                    return void remove();
                  }}>
                  {t((clearing === "all") ? "screenshot:confirmClear" : "screenshot:confirmRemoval")}
                </button>
              </footer>
            </>
          ) : (
            <footer>
              <button
                className="btn"
                disabled={busy}
                onClick={() => {
                  return setClearing("all");
                }}>
                {t("screenshot:clearHistory")}
              </button>

              <button
                className="btn"
                disabled={busy}
                onClick={() => {
                  return setClearing(item.id);
                }}>
                <Trash2 />
                {t("screenshot:remove")}
              </button>

              <button
                className="btn primary"
                disabled={busy || !view}
                onClick={() => {
                  return void open();
                }}>
                {t("screenshot:openAndEdit")}
              </button>
            </footer>
          )}
        </>
      )}
    </Modal>
  );
}
