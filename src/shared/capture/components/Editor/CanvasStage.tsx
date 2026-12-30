import {
  useLayoutEffect,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import t from "@/i18";

import type {
  IBoardControls
} from "../../types";
import {
  imageBounds
} from "../../utils/geometry";
import canvasViewport from "../../utils/geometry/canvasViewport";
import Board from "../Board/Board";
import CanvasStatus from "./CanvasStatus";
import styles from "./CanvasStage.module.css";

interface IProps {
  board: IBoardControls;
  long: boolean;
  active: boolean;
  copy: () => void;
}

const padding = 16;

/**
 * 在可滚动的视口中展示画板并管理缩放位置。
 * @param props 画板视口配置。
 * @param props.board 图像及标注操作。
 * @param props.long 是否按长图模式展示。
 * @param props.active 编辑器是否在前台。
 * @param props.copy 复制当前图像的回调。
 * @returns 带缩放控制和状态栏的画布区域。
 */
export default function CanvasStage({
  board, long, active, copy
}: IProps): JSX.Element {
  const viewportRef = useRef<HTMLDivElement>(null);

  const anchorRef = useRef({
    x: 0,
    y: 0
  });

  const [
    mode,
    setMode
  ] = useState<"all" | "width" | number>(long ? "width" : "all");

  const [
    space,
    setSpace
  ] = useState({
    width: 1,
    height: 1
  });

  const view = canvasViewport(imageBounds(board.image), space, mode);

  const {
    width, height
  } = view;

  useLayoutEffect(() => {
    const viewport = viewportRef.current;

    if (!active || !viewport) {
      return;
    }

    function measure(): void {
      if (viewport?.clientWidth && viewport.clientHeight) {
        setSpace({
          width: Math.max(1, viewport.clientWidth - 2 * padding),
          height: Math.max(1, viewport.clientHeight - 2 * padding)
        });
      }
    }

    const observer = new ResizeObserver(measure);

    measure();
    observer.observe(viewport);

    return () => {
      observer.disconnect();
    };
  }, [
    active
  ]);

  // 以原图比例保存视口起点，调整窗口大小、缩放、重新显示工具时保持当前位置。
  useLayoutEffect(() => {
    const viewport = viewportRef.current;

    if (active && viewport) {
      viewport.scrollLeft = anchorRef.current.x * width;
      viewport.scrollTop = anchorRef.current.y * height;
    }
  }, [
    active,
    width,
    height
  ]);

  return (
    <div className={styles.stage}>
      <div
        ref={viewportRef}
        className={styles.viewport}
        role="region"
        tabIndex={0}
        aria-label={t("common:screenshotCanvasUseArrowOrPageKeysTo")}
        onScroll={event => {
          const viewport = event.currentTarget;

          if (active && viewport.clientHeight && viewport.clientWidth) {
            anchorRef.current = {
              x: viewport.scrollLeft / width,
              y: viewport.scrollTop / height
            };
          }
        }}>
        <div
          className={styles.plane}
          style={{
            padding
          }}>
          <div
            className={styles.paper}
            style={{
              width,
              height
            }}>
            <Board
              {...board}
              overlay={false}
              copy={copy} />
          </div>
        </div>
      </div>

      <CanvasStatus
        board={board}
        view={view}
        mode={mode}
        zoom={next => {
          if (typeof next === "string") {
            anchorRef.current = {
              x: 0,
              y: 0
            };
            viewportRef.current?.scrollTo(0, 0);
          }

          setMode(next);
        }} />
    </div>
  );
}
