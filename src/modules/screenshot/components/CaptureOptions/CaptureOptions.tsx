import {
  useEffect,
  useRef,
  useState
} from "react";

import {
  ScanLine,
  ChevronDown,
  Timer,
  X
} from "lucide-react";

import type ICaptureOptions from "../../types/ICaptureOptions";
import CaptureForm from "./CaptureForm";
import styles from "./CaptureOptions.module.css";

interface IProps {
  load: (input: "capture", options?: ICaptureOptions) => Promise<void>;
  capturing: boolean;
}

export default function CaptureOptions({
  load, capturing
}: IProps): React.JSX.Element {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [
    seconds,
    setSeconds
  ] = useState(0);

  useEffect(() => {
    return window.deskHub.capture.onCountdown(setSeconds);
  }, []);

  useEffect(() => {
    if (!seconds) {
      return;
    }

    function cancel(event: KeyboardEvent): void {
      if (event.isComposing || event.key !== "Escape" || document.querySelector("dialog[open]")) {
        return;
      }

      event.preventDefault();
      window.deskHub.capture.abortDelay();
    }

    window.addEventListener("keydown", cancel);

    return () => {
      return window.removeEventListener("keydown", cancel);
    };
  }, [
    seconds
  ]);

  function show(button: HTMLButtonElement): void {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    const rect = button.getBoundingClientRect();

    dialog.style.right = `${Math.max(12, window.innerWidth - rect.right)}px`;
    dialog.style.top = `${Math.min(rect.bottom + 8, window.innerHeight - 380)}px`;
    dialog.showModal();
  }

  return (
    <div className={styles.launcher}>
      {seconds ? (
        <button
          type="button"
          className="btn"
          title="取消倒计时 (Esc)"
          onClick={() => {
            return window.deskHub.capture.abortDelay();
          }}>
          <Timer />
          {`${seconds} 秒后截图`}
          <X />
          取消
        </button>
      ) : (
        <>
          <button
            type="button"
            className={`btn primary ${styles.start}`}
            onClick={() => {
              return void load("capture");
            }}
            disabled={capturing}>
            <ScanLine />
            {capturing ? "截图中…" : "开始截图"}
          </button>

          <button
            type="button"
            className={`btn primary ${styles.more}`}
            aria-label="截图选项"
            title="延时、固定尺寸、重复上次区域"
            aria-haspopup="dialog"
            disabled={capturing}
            onClick={event => {
              return show(event.currentTarget);
            }}>
            <ChevronDown />
          </button>
        </>
      )}

      <dialog
        className={styles.panel}
        ref={dialogRef}
        aria-label="截图选项"
        onClick={event => {
          if (event.target === event.currentTarget) {
            dialogRef.current?.close();
          }
        }}>
        <CaptureForm
          cancel={() => {
            return dialogRef.current?.close();
          }}
          start={options => {
            dialogRef.current?.close();
            void load("capture", options);
          }} />
      </dialog>
    </div>
  );
}
