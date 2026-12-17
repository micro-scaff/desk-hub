import {
  use,
  useEffect,
  useRef,
  useState
} from "react";

import {
  RefreshCw
} from "lucide-react";

import {
  describeError
} from "@/shared/utils/image";

import type {
  IRect
} from "../../utils/geometry";
import CaptureContext from "../Overlay/CaptureContext";
import styles from "./SizeDialog.module.css";

interface IProps {
  selection?: IRect;
  hasMarks: boolean;
  dragging: boolean;
}

export default function Refresh({
  selection, hasMarks, dragging
}: IProps): React.JSX.Element {
  const {
    refresh
  } = use(CaptureContext);

  const ref = useRef<HTMLDialogElement>(null);

  const [
    busy,
    setBusy
  ] = useState(false);

  const [
    warning,
    setWarning
  ] = useState("");

  async function run(): Promise<void> {
    if (busy || dragging || !refresh) {
      return;
    }

    setBusy(true);
    setWarning("");

    try {
      await refresh(selection);
    } catch (error) {
      setWarning(describeError(error));
    } finally {
      setBusy(false);
    }
  }

  function request(): void {
    if (hasMarks) {
      ref.current?.showModal();
    } else {
      void run();
    }
  }

  useEffect(() => {
    function keyDown(event: KeyboardEvent): void {
      if (event.key !== "F5" || event.repeat || event.isComposing || document.querySelector("dialog[open]")) {
        return;
      }

      event.preventDefault();
      request();
    }

    window.addEventListener("keydown", keyDown);

    return () => {
      return window.removeEventListener("keydown", keyDown);
    };
  });

  return (
    <>
      <button
        disabled={busy || dragging}
        title="刷新当前屏幕 (F5)"
        aria-label="刷新截图"
        onClick={request}>
        <RefreshCw size={15} />
      </button>

      {warning && (
        <span role="alert">
          {warning}
        </span>
      )}

      <dialog
        ref={ref}
        className={styles.dialog}
        aria-label="刷新截图">
        <form onSubmit={event => {
          event.preventDefault();
          ref.current?.close();
          void run();
        }}>
          <h2>刷新截图？</h2>
          <p>刷新会保留选区，清除当前屏幕的所有标注。</p>

          <footer>
            <button
              className="btn"
              type="button"
              onClick={() => {
                return ref.current?.close();
              }}>
            取消
            </button>

            <button
              className="btn primary"
              type="submit">
            确认刷新
            </button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
