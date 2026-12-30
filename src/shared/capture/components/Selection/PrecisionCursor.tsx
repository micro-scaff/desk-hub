import {
  use,
  useEffect,
  useRef,
  useState
} from "react";

import t from "@/i18";

import {
  rectangle
} from "../../utils/geometry";
import type {
  IPoint,
  IRect
} from "../../utils/geometry";
import fitAspect from "../../utils/geometry/fitAspect";
import windowAt from "../../utils/drag/windowAt";
import CaptureContext from "../Overlay/CaptureContext";
import moveCursor from "./moveCursor";
import styles from "./Selection.module.css";

interface IProps {
  width: number;
  height: number;
  candidate?: IRect;
  hover?: (box?: IRect) => void;
  select: (box: IRect) => void;
}

/**
 * 高亮指针下的窗口，方向键取点期间将空格和退出键交给精确框选。
 * @param props 当前屏幕尺寸、候选窗口及选区回调。
 * @returns 精确取点时的光标和选框，未取点时为空。
 */
export default function PrecisionCursor(props: IProps): React.JSX.Element | null {
  const {
    width, height, candidate, hover, select
  } = props;

  const {
    ratio, windows, cursor: initial
  } = use(CaptureContext);

  const [
    cursor,
    setCursor
  ] = useState<IPoint>();

  const [
    anchor,
    setAnchor
  ] = useState<IPoint>();

  const lastRef = useRef(initial);

  const preview = anchor && cursor ? (ratio ? fitAspect(anchor, cursor, {
    x: 0,
    y: 0,
    width,
    height
  }, ratio) : rectangle(anchor, cursor)) : undefined;

  useEffect(() => {
    function reset(): void {
      setCursor(undefined);
      setAnchor(undefined);
    }

    function point(event: PointerEvent): void {
      lastRef.current = {
        x: Math.round(event.clientX * width / window.innerWidth),
        y: Math.round(event.clientY * height / window.innerHeight)
      };

      if (!cursor && hover && windows?.length) {
        hover(windowAt(windows, lastRef.current));
      }
    }

    function leave(): void {
      lastRef.current = undefined;
      hover?.(undefined);
    }

    function press(event: KeyboardEvent): void {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
        document.querySelector("dialog[open], [data-floating-panel]") || event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLButtonElement || event.target instanceof HTMLSelectElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (event.key.startsWith("Arrow")) {
        const origin = lastRef.current;

        hover?.(undefined);
        setCursor(previous => {
          return moveCursor(previous ?? origin, event, width, height);
        });
      } else if (cursor && (event.key === "Enter" || event.code === "Space")) {
        if (!event.repeat) {
          if (!anchor) {
            setAnchor(cursor);
          } else if (preview?.width && preview.height) {
            select(preview);
            reset();
          }
        }
      } else if (cursor && event.key === "Escape") {
        reset();
        hover?.(windowAt(windows, lastRef.current));
      } else if (candidate && event.code === "Space" && !event.shiftKey) {
        if (!event.repeat) {
          select(candidate);
        }
      } else {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
    }

    window.addEventListener("keydown", press, {
      capture: true
    });
    window.addEventListener("pointermove", point);
    document.documentElement.addEventListener("pointerleave", leave);
    window.addEventListener("pointerdown", reset, {
      capture: true
    });

    return () => {
      window.removeEventListener("keydown", press, true);
      window.removeEventListener("pointermove", point);
      document.documentElement.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointerdown", reset, true);
    };
  });

  if (!cursor) {
    return null;
  }

  return (
    <div className={styles.cursor}>
      {preview && (
        <div
          className={styles.selection}
          style={{
            left: `${preview.x * 100 / width}%`,
            top: `${preview.y * 100 / height}%`,
            width: `${preview.width * 100 / width}%`,
            height: `${preview.height * 100 / height}%`
          }} />
      )}

      <div
        className={styles.point}
        style={{
          left: `${cursor.x * 100 / width}%`,
          top: `${cursor.y * 100 / height}%`
        }} />

      <span>
        {t("common:shiftToAccelerateEscToCancel", {
          value1: String(cursor.x),
          value2: String(cursor.y),
          value3: (preview ? `${preview.width} × ${preview.height} px  ·  Enter 确认选区` : "Enter 定起点")
        })}
      </span>
    </div>
  );
}
