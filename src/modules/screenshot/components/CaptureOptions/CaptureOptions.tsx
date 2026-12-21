import {
  useEffect,
  useId,
  useRef,
  useState
} from "react";

import {
  ScanLine,
  RefreshCcw,
  ChevronDown,
  Timer,
  X
} from "lucide-react";

import {
  FloatingPanel
} from "@/shared/components";

import type ICaptureOptions from "../../types/ICaptureOptions";
import CaptureForm from "./CaptureForm";
import styles from "./CaptureOptions.module.css";

interface IProps {
  load: (input: "capture", options?: ICaptureOptions) => Promise<void>;
  capturing: boolean;
  editing?: boolean;
}

export default function CaptureOptions({
  load, capturing, editing = false
}: IProps): React.JSX.Element {
  const buttonStyle = editing ? "btn" : "btn primary";

  const id = useId();

  const buttonRef = useRef<HTMLButtonElement>(null);

  const [
    open,
    setOpen
  ] = useState(false);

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
      if (event.isComposing || event.key !== "Escape" || document.querySelector("dialog[open], [data-floating-panel]")) {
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

  function close(): void {
    setOpen(false);
  }

  return (
    <div
      className={styles.launcher}
      data-editing={editing}>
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
            className={`${buttonStyle} ${styles.start}`}
            onClick={() => {
              return void load("capture");
            }}
            disabled={capturing}>
            {editing ? <RefreshCcw /> : <ScanLine />}
            {capturing ? "截图中…" : (editing ? "重新截图" : "开始截图")}
          </button>

          <button
            type="button"
            className={`${buttonStyle} ${styles.more}`}
            aria-label="截图选项"
            title="延时、固定尺寸、重复上次区域"
            ref={buttonRef}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls={open ? id : undefined}
            disabled={capturing}
            onClick={() => {
              setOpen(!open);
            }}>
            <ChevronDown />
          </button>
        </>
      )}

      {open && !seconds && (
        <FloatingPanel
          anchor={buttonRef}
          id={id}
          alignParent
          className={styles.panel}
          label="截图选项"
          close={close}>
          <CaptureForm
            cancel={() => {
              close();
              buttonRef.current?.focus();
            }}
            start={options => {
              close();
              void load("capture", options);
            }} />
        </FloatingPanel>
      )}
    </div>
  );
}
