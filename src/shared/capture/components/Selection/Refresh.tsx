import {
  use,
  useEffect,
  useRef,
  useState
} from "react";

import {
  RefreshCw
} from "lucide-react";

import t from "@/i18";
import defaultSettings from "@/settings/schema/defaultSettings";
import {
  describeError
} from "@/shared/utils/image";
import shortcutLabel from "@/shared/utils/shortcutLabel";

import type {
  IRect
} from "../../utils/geometry";
import CaptureContext from "../Overlay/CaptureContext";
import matchesRefreshShortcut from "./matchesRefreshShortcut";
import styles from "./SizeDialog.module.css";

interface IProps {
  selection?: IRect;
  hasMarks: boolean;
  dragging: boolean;
}

/**
 * 在截图浮层中处理刷新请求，已有标注时先提示用户。
 * @param props 刷新操作的可用状态。
 * @param props.selection 当前截图选区。
 * @param props.hasMarks 画板上是否已有标注。
 * @param props.dragging 用户是否正在拖动。
 * @returns 刷新入口和确认提示，不可用时返回 null。
 */
export default function Refresh({
  selection, hasMarks, dragging
}: IProps): React.JSX.Element | null {
  const {
    refresh, refreshShortcut = defaultSettings.refreshShortcut()
  } = use(CaptureContext);

  const {
    mac
  } = window.deskHub;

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
    if (!refresh || busy || dragging) {
      return;
    }

    function keyDown(event: KeyboardEvent): void {
      if (!matchesRefreshShortcut(event, refreshShortcut, mac) || document.querySelector("dialog[open], [data-floating-panel]")) {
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

  if (!refresh) {
    return null;
  }

  const label = refreshShortcut.split("+").map(key => {
    return shortcutLabel(key, mac);
  }).join(" + ");

  return (
    <>
      <button
        disabled={busy || dragging}
        title={t("common:refreshCurrentScreen", {
          value1: String(label)
        })}
        aria-label={t("common:refreshCapture")}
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
        aria-label={t("common:refreshCapture")}>
        <form onSubmit={event => {
          event.preventDefault();
          ref.current?.close();
          void run();
        }}>
          <h2>
            {t("common:refreshScreenshot")}
          </h2>

          <p>
            {t("common:refreshingRetainsTheSelectionAndClearsAllAnnotations")}
          </p>

          <footer>
            <button
              className="btn"
              type="button"
              onClick={() => {
                return ref.current?.close();
              }}>
              {t("common:cancel")}
            </button>

            <button
              className="btn primary"
              type="submit">
              {t("common:confirmRefresh")}
            </button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
