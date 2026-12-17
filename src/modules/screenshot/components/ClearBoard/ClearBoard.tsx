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
  Trash2
} from "lucide-react";

import styles from "./ClearBoard.module.css";

interface IClearProps {
  disabled: boolean;
  long?: boolean;
  clear: () => void;
}

export default function ClearBoard({
  disabled, long = false, clear
}: IClearProps): JSX.Element {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const titleId = useId();

  const descriptionId = useId();

  const label = long ? "清空长图" : "清空画板";

  return (
    <>
      <button
        type="button"
        title={label}
        aria-label={label}
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={() => {
          dialogRef.current?.showModal();
        }}>
        <Trash2 aria-hidden="true" />

        <span>
          {label}
        </span>
      </button>

      {createPortal(
          <dialog
            className={styles.confirm}
            ref={dialogRef}
            aria-labelledby={titleId}
            aria-describedby={descriptionId}>
            <h2 id={titleId}>
              {`${label}？`}
            </h2>

            <p id={descriptionId}>
              {long
                ? "将移除当前长图、选区和全部标注，无法撤销。已保存的文件会保留。"
                : "将移除当前图片、选区和全部标注，无法撤销。原文件会保留。"}
            </p>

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
                确认清空
              </button>
            </div>
          </dialog>,
          document.body
      )}
    </>
  );
}
