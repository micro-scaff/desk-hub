import {
  ChevronLeft,
  ChevronRight,
  Trash2
} from "lucide-react";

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

export default function HistoryPanel({
  inline, close, create
}: IProps): React.JSX.Element {
  const {
    busy, item, items, index, message, view, clearing, setClearing, setIndex, open, remove
  } = useHistory(create);

  return (
    <Modal
      inline={inline}
      title="截图历史"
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
              aria-label="上一张"
              disabled={index === 0 || busy || Boolean(clearing)}
              onClick={() => {
                return setIndex(index - 1);
              }}>
              <ChevronLeft />
            </button>

            <Select
              label="历史记录"
              value={index}
              disabled={busy || Boolean(clearing)}
              options={items.map((entry, i) => {
                return {
                  value: i,
                  label: `${i + 1} · ${new Date(entry.created).toLocaleString()}${entry.editable ? " · 副本" : ""}`
                };
              })}
              onChange={value => {
                return setIndex(Number(value));
              }} />

            <button
              className="btn"
              aria-label="下一张"
              disabled={index === items.length - 1 || busy || Boolean(clearing)}
              onClick={() => {
                return setIndex(index + 1);
              }}>
              <ChevronRight />
            </button>
          </div>

          <div className={styles.preview}>
            {view?.id === item.id &&
              (item.editable ? <span>可编辑副本 · 打开后查看标注与底图</span> : (
                <img
                  src={view.url}
                  alt="截图预览" />
              ))}
          </div>

          <p>
            {`${item.width} × ${item.height} px · ${item.saved ? "已保存到本机" : "仅本次运行"} · ${index + 1} / ${items.length}`}
          </p>

          {clearing ? (
            <>
              <p role="alert">
                {clearing === "all" ? "确定清空全部截图历史？" : "确定移除此条历史？"}
                另存的图片不受影响。
              </p>

              <footer>
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() => {
                    return setClearing("");
                  }}>
                  取消
                </button>

                <button
                  className="btn danger"
                  disabled={busy}
                  onClick={() => {
                    return void remove();
                  }}>
                  {clearing === "all" ? "确认清空" : "确认移除"}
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
                清空历史
              </button>

              <button
                className="btn"
                disabled={busy}
                onClick={() => {
                  return setClearing(item.id);
                }}>
                <Trash2 />
                移除
              </button>

              <button
                className="btn primary"
                disabled={busy || view?.id !== item.id}
                onClick={() => {
                  return void open();
                }}>
                打开并编辑
              </button>
            </footer>
          )}
        </>
      )}
    </Modal>
  );
}
