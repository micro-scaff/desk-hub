/**
 * 处理截图浮层的精确取点和窗口悬停。
 */
import {
  use,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";

import matchesSelectionKey from "../../matchesSelectionKey";
import SelectionKeysContext from "../../SelectionKeysContext";
import rectangle from "../../utils/geometry/rectangle";
import type {
  IPoint,
  IRect
} from "../../utils/geometry";
import fitAspect from "../../utils/geometry/fitAspect";
import windowAt from "../../utils/drag/windowAt";
import CaptureContext from "../Overlay/CaptureContext";
import resolveCursorDirection from "./resolveCursorDirection";
import moveCursor from "./moveCursor";
import PrecisionTarget from "./PrecisionTarget";

interface IProps {
  width: number;
  height: number;
  hover?: (box?: IRect) => void;
  select: (box: IRect) => void;
}

/**
 * 高亮指针下的窗口，在精确取点时用点击确认两个端点。
 * @param props 当前屏幕尺寸、窗口高亮和选区回调。
 * @returns 精确取点时的光标和选框，未取点时为空。
 */
export default function PrecisionCursor(props: IProps): React.JSX.Element | null {
  const {
    width, height, hover, select
  } = props;

  const keys = use(SelectionKeysContext);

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

  const movedRef = useRef(false);

  // 选窗结果异步到达时优先使用浮层收到的最新指针，离屏后不重新高亮。
  useLayoutEffect(() => {
    if (!movedRef.current) {
      lastRef.current = initial;
    }

    if (windows && !cursor) {
      hover?.(windowAt(windows, lastRef.current));
    }
  }, [
    windows,
    initial,
    cursor,
    hover
  ]);

  const preview = anchor && cursor ? (ratio ? fitAspect(anchor, cursor, {
    x: 0,
    y: 0,
    width,
    height
  }, ratio) : rectangle(anchor, cursor)) : undefined;

  /**
   * 退出精确取点，恢复鼠标下方的窗口提示。
   * @returns {void} 无返回值。
   */
  function reset(): void {
    setCursor(undefined);
    setAnchor(undefined);
  }

  useEffect(() => {

    /**
     * 除键盘微调外也允许移动鼠标定位，避免同坐标的重复事件覆盖微调结果。
     * @param event 当前屏幕上的鼠标移动事件。
     * @returns {void} 无返回值。
     */
    function point(event: PointerEvent): void {
      const previous = lastRef.current;

      movedRef.current = true;
      lastRef.current = {
        x: Math.round(event.clientX * width / window.innerWidth),
        y: Math.round(event.clientY * height / window.innerHeight)
      };

      if (cursor) {
        if (previous?.x !== lastRef.current.x || previous?.y !== lastRef.current.y) {
          setCursor(lastRef.current);
        }
      } else if (hover && windows?.length) {
        hover(windowAt(windows, lastRef.current));
      }
    }

    /**
     * 离开当前屏幕后不再复用初始鼠标位置。
     * @returns {void} 无返回值。
     */
    function leave(): void {
      movedRef.current = true;
      lastRef.current = undefined;
      hover?.(undefined);
    }

    /**
     * 仅在取点时优先消费取消键，其余取消操作交给所在浮层。
     * @param event 截图窗口收到的按键。
     * @returns {void} 无返回值。
     */
    function press(event: KeyboardEvent): void {
      if (document.querySelector("dialog[open], [data-floating-panel]")) {
        return;
      }

      const {
        mac
      } = window.deskHub;

      if (cursor && matchesSelectionKey(event, keys.cancel, mac)) {
        reset();
      } else {
        const direction = resolveCursorDirection(event, keys, mac);

        if (!direction) {
          return;
        }

        const origin = lastRef.current;

        hover?.(undefined);
        setCursor(previous => {
          return moveCursor(previous ?? origin, direction, width, height);
        });
      }

      event.preventDefault();
      event.stopPropagation();
    }

    window.addEventListener("keydown", press, {
      capture: true
    });
    window.addEventListener("pointermove", point);
    document.documentElement.addEventListener("pointerleave", leave);

    return () => {
      window.removeEventListener("keydown", press, true);
      window.removeEventListener("pointermove", point);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  });

  if (!cursor) {
    return null;
  }

  return (
    <PrecisionTarget
      width={width}
      height={height}
      cursor={cursor}
      preview={preview}
      cancel={reset}
      confirm={() => {
        if (!anchor) {
          setAnchor(cursor);
        } else if (preview?.width && preview.height) {
          select(preview);
          reset();
        }
      }} />
  );
}
