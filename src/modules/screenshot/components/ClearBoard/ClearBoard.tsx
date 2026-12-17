import {
  useId,
  useRef
} from "react";
import type {
  JSX
} from "react";
import {
  createPortal
} from "react-dom";

import {
  BrushCleaning
} from "lucide-react";

import styles from "./ClearBoard.module.css";

interface IClearProps {
  disabled: boolean;
  clear: () => void;
}

export default function ClearBoard({
  disabled, clear
}: IClearProps): JSX.Element {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const titleId = useId();

  const descriptionId = useId();

  return (
    <>
      <button
        type="button"
        className="btn"
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={() => {
          dialogRef.current?.showModal();
        }}>
        <BrushCleaning />
        清理画板
      </button>

      {createPortal(
          <dialog
            className={styles.confirm}
            ref={dialogRef}
            aria-labelledby={titleId}
            aria-describedby={descriptionId}>
            <h2 id={titleId}>清理画板？</h2>
            <p id={descriptionId}>当前图片、选区和全部标注将被移除，无法撤销。原文件会保留。</p>

            <div>
              <button
                className="btn"
                onClick={() => {
                  dialogRef.current?.close();
                }}>
              取消
              </button>

              <button
                className="btn"
                onClick={() => {
                  dialogRef.current?.close();
                  clear();
                }}>
              确认清理
              </button>
            </div>
          </dialog>,
          document.body
      )}
    </>
  );
}
