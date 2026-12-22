import {
  use,
  useEffect,
  useRef,
  useState
} from "react";

import t from "@/i18";

import {
  clamp,
  rectangle
} from "../../utils/geometry";
import type {
  IPoint,
  IRect
} from "../../utils/geometry";
import fitAspect from "../../utils/geometry/fitAspect";
import CaptureContext from "../Overlay/CaptureContext";
import styles from "./Selection.module.css";

interface IProps {
  width: number;
  height: number;
  select: (box: IRect) => void;
}

const directions: Record<string, IPoint> = {
  ArrowLeft: {
    x: -1,
    y: 0
  },
  ArrowRight: {
    x: 1,
    y: 0
  },
  ArrowUp: {
    x: 0,
    y: -1
  },
  ArrowDown: {
    x: 0,
    y: 1
  }
};

/** 取点光标使用物理像素，用键盘落下两个端点。鼠标按下时立即交还画板。 */
export default function PrecisionCursor({
  width, height, select
}: IProps): React.JSX.Element | null {
  const {
    ratio
  } = use(CaptureContext);

  const [
    cursor,
    setCursor
  ] = useState<IPoint>();

  const [
    anchor,
    setAnchor
  ] = useState<IPoint>();

  const lastRef = useRef({
    x: Math.floor(width / 2),
    y: Math.floor(height / 2)
  });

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
    }

    function press(event: KeyboardEvent): void {
      if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
        document.querySelector("dialog[open], [data-floating-panel]") || event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLButtonElement || event.target instanceof HTMLSelectElement) {
        return;
      }

      const step = event.shiftKey ? 10 : 1;

      const direction = directions[event.key];

      if (direction) {
        setCursor(previous => {
          const origin = previous ?? lastRef.current;

          return {
            x: clamp(origin.x + step * direction.x, 0, width),
            y: clamp(origin.y + step * direction.y, 0, height)
          };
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
    window.addEventListener("pointerdown", reset, {
      capture: true
    });

    return () => {
      window.removeEventListener("keydown", press, true);
      window.removeEventListener("pointermove", point);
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
