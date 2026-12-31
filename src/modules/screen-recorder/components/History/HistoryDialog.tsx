import {
  useId,
  useLayoutEffect,
  useRef,
  useState
} from "react";

import {
  PencilLine,
  Trash2,
  X
} from "lucide-react";

import t from "@/i18";

import type {
  IRecording
} from "../../types";
import TrialPlayer from "../TrialPlayer";
import message from "../../utils/message";
import formatSize from "../../utils/history/formatSize";
import styles from "./dialog.module.css";

interface IProps {
  item: IRecording;
  deleting: boolean;
  active: boolean;
  edit: (item: IRecording) => void;
  removed: (item: IRecording) => void;
  close: () => void;
}

/**
 * 在历史列表上预览原片，或单独确认不可撤销的删除操作。
 * @param props 当前录制、弹窗类型、页面可见性及完成回调。
 * @returns 可用 Esc 退出且关闭后恢复焦点的对话框。
 */
export default function HistoryDialog(props: IProps): React.JSX.Element {
  const {
    item, deleting, active, close, removed, edit
  } = props;

  const ref = useRef<HTMLDialogElement>(null);

  const headingId = useId();

  const [
    pending,
    setPending
  ] = useState(false);

  const [
    failed,
    setFailed
  ] = useState(false);

  useLayoutEffect(() => {
    const dialog = ref.current;

    if (!dialog || !active) {
      return;
    }

    dialog.showModal();

    return () => {
      dialog.close();
    };
  }, [
    active
  ]);

  async function remove(): Promise<void> {
    setPending(true);
    setFailed(false);

    try {
      await window.deskHub.recorder.remove(item.id);
      removed(item);
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <dialog
      className={styles.dialog}
      data-delete={deleting}
      ref={ref}
      aria-labelledby={headingId}
      onCancel={event => {
        event.preventDefault();

        if (!pending) {
          close();
        }
      }}>
      <div className={styles.heading}>
        {deleting && (
          <Trash2
            size={18}
            aria-hidden />
        )}

        <h2 id={headingId}>
          {deleting ? message("historyDelete") : item.name}
        </h2>

        {!deleting && (
          <button
            type="button"
            aria-label={t("common:close")}
            onClick={close}>
            <X
              size={18}
              aria-hidden />
          </button>
        )}
      </div>

      {deleting ? (
        <>
          <p className={styles.filename}>
            {item.name}
          </p>

          <p>
            {message("historyDeleteWarning")}
          </p>

          {failed && (
            <p role="alert">
              {message("historyDeleteFailed")}
            </p>
          )}

          <footer className={styles.actions}>
            <button
              type="button"
              className="btn"
              disabled={pending}
              onClick={close}>
              {message("cancel")}
            </button>

            <button
              type="button"
              className="btn danger"
              disabled={pending}
              onClick={() => {
                void remove();
              }}>
              {message(pending ? "working" : "delete")}
            </button>
          </footer>
        </>
      ) : (
        <>
          <div
            className={styles.player}
            data-audio={item.audioOnly}>
            <TrialPlayer
              item={item}
              active={active}
              history />
          </div>

          <footer className={styles.actions}>
            <p>
              {`${message(item.audioOnly ? "historyAudio" : "historyVideo")} · ${formatSize(item.size)}`}
            </p>

            <button
              type="button"
              className="btn primary"
              onClick={() => {
                edit(item);
              }}>
              <PencilLine aria-hidden />
              {message("open")}
            </button>
          </footer>
        </>
      )}
    </dialog>
  );
}
