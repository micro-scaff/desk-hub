import {
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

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
  const ref = useRef<HTMLButtonElement>(null);

  const [
    confirming,
    setConfirming
  ] = useState(false);

  const label = long ? "清空长图" : "清空画板";

  function cancel(): void {
    setConfirming(false);
    requestAnimationFrame(() => {
      ref.current?.focus();
    });
  }

  if (confirming && !disabled) {
    return (
      <div
        className={styles.confirm}
        role="group"
        data-confirm-clear
        aria-label={label}
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setConfirming(false);
          }
        }}
        onKeyDown={event => {
          if (event.key !== "Escape") {
            return;
          }

          event.preventDefault();
          event.stopPropagation();
          cancel();
        }}>
        <span>
          {long ? "移除长图和全部标注？" : "移除图片和全部标注？"}
          无法撤销
        </span>

        <button
          type="button"
          autoFocus
          className="btn"
          onClick={cancel}>
          取消
        </button>

        <button
          type="button"
          className="btn danger"
          onClick={clear}>
          确认清空
        </button>
      </div>
    );
  }

  return (
    <button
      ref={ref}
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        setConfirming(true);
      }}>
      <Trash2 aria-hidden />

      <span>
        {label}
      </span>
    </button>
  );
}
