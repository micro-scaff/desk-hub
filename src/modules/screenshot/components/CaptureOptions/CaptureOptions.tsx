/**
 * 组合截图启动方式和倒计时取消入口。
 */
import {
  use,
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

import t from "@/i18";
import SelectionKeysContext from "@/shared/capture/SelectionKeysContext";
import matchesSelectionKey from "@/shared/capture/matchesSelectionKey";
import formatShortcut from "@/shared/utils/formatShortcut";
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

/**
 * 提供立即截图与更多截图方式，倒计时期间允许取消。
 * @param props 截图任务和按钮显示状态。
 * @param props.load 发起截图并加载结果的回调。
 * @param props.capturing 是否已有截图任务在执行。
 * @param props.editing 是否在编辑现有图片时显示该入口。
 * @returns 截图操作按钮和按需展开的设置表单。
 */
export default function CaptureOptions({
  load, capturing, editing = false
}: IProps): React.JSX.Element {
  const buttonStyle = editing ? "btn" : "btn primary";

  const id = useId();

  const {
    cancel: cancelKey
  } = use(SelectionKeysContext);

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

    /**
     * 倒计时按当前取消键终止，避免干扰正在编辑的表单。
     * @param event 主窗口的键盘事件。
     * @returns {void} 无返回值。
     */
    function cancel(event: KeyboardEvent): void {
      if (!matchesSelectionKey(event, cancelKey, window.deskHub.mac) || document.querySelector("dialog[open], [data-floating-panel]")) {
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
    seconds,
    cancelKey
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
          title={t("screenshot:cancelCountdownEsc", {
            value1: formatShortcut(cancelKey, window.deskHub.mac)
          })}
          onClick={() => {
            return window.deskHub.capture.abortDelay();
          }}>
          <Timer />

          {t("screenshot:captureInSeconds", {
            value1: String(seconds)
          })}

          <X />
          {t("screenshot:cancel")}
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
            {capturing ? t("screenshot:capturing") : (t((editing) ? "screenshot:captureAgain" : "screenshot:startScreenshot"))}
          </button>

          <button
            type="button"
            className={`${buttonStyle} ${styles.more}`}
            aria-label={t("screenshot:captureOptions")}
            title={t("screenshot:delayFixedSizeOrRepeatLastRegion")}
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
          label={t("screenshot:captureOptions")}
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
