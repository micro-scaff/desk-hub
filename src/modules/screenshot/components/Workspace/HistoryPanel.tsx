import {
  ChevronLeft,
  ChevronRight,
  Trash2
} from "lucide-react";

import useHistory from "./useHistory";
import type {
  TAnnotation
} from "../../utils/drawing";
import Modal from "../OutputMenu/Modal";
import styles from "./Workspace.module.css";

interface IProps {
  close: () => void;
  create: (file: Blob, marks?: TAnnotation[]) => void;
}

export default function HistoryPanel({
  close, create
}: IProps): React.JSX.Element {
  const {
    busy, item, items, index, message, view, clearing, setClearing, setIndex, open, remove
  } = useHistory(create);

  return (
    <Modal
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

            <select
              value={index}
              aria-label="历史记录"
              disabled={busy || Boolean(clearing)}
              onChange={e => {
                return setIndex(Number(e.target.value));
              }}>
              {items.map((entry, i) => {
                return (
                  <option
                    key={entry.id}
                    value={i}>
                    {`${i + 1} · ${new Date(entry.created).toLocaleString()} ${entry.editable ? "副本" : ""}`}
                  </option>
                );
              })}
            </select>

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
              <p>
                确定
                {clearing === "all" ? "清空全部截图历史" : "移除此条历史"}
                ？另存的图片不受影响。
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
                  className="btn primary"
                  disabled={busy}
                  onClick={() => {
                    return void remove();
                  }}>
                  确认移除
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
