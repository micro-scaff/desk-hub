import {
  ChevronLeft,
  ChevronRight,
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
 * 浏览本次运行及保留到本机的截图历史。
 * @param props 显示模式及关闭、打开回调。
 * @param props.inline 是否在当前工作区内显示历史记录。
 * @param props.close 退出历史面板。
 * @param props.create 在编辑器中打开历史图片及随附的标注。
 * @returns 截图历史面板。
 */
export default function HistoryPanel(props: IProps): React.JSX.Element {
  const {
    inline, close, create
  } = props;

  const {
    busy, item, items, index, message, view, clearing, setClearing, setIndex, open, remove
  } = useHistory(create);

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

          <p>
            {`${item.width} × ${item.height} px · ${t((item.saved) ? "screenshot:savedLocally" : "screenshot:currentSessionOnly")} · ${index + 1} / ${items.length}`}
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
