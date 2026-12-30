import {
  useState
} from "react";
import type {
  ComponentProps,
  ReactNode
} from "react";

import t from "@/i18";

import type {
  IBoardControls,
  TOutput
} from "../../types";
import {
  imageBounds
} from "../../utils/geometry";
import type {
  IRect
} from "../../utils/geometry";
import Board from "../Board/Board";
import Toolbar from "../Toolbar/Toolbar";
import CanvasStage from "./CanvasStage";
import toolbarPosition from "./toolbarPosition";
import styles from "./Editor.module.css";

interface IProps {
  active: boolean;
  long: boolean;
  overlay: boolean;
  board?: IBoardControls;
  toolbar: ComponentProps<typeof Toolbar>;
  controls?: ReactNode;
  actions: ReactNode;
  output: (action: TOutput) => Promise<void>;
}

/**
 * 根据截图场景安排画板、标注工具栏和输出操作的位置。
 * @param props 编辑器布局配置。
 * @param props.active 编辑器是否在前台。
 * @param props.long 是否编辑长图。
 * @param props.overlay 是否在全屏浮层中显示。
 * @param props.board 可用的画板状态和操作。
 * @param props.toolbar 标注工具栏配置。
 * @param props.controls 附加控制区域。
 * @param props.actions 输出操作按钮。
 * @param props.output 执行指定输出操作的回调。
 * @returns 适配窗口或全屏浮层的编辑器布局。
 */
export default function EditorLayout({
  active,
  long,
  overlay,
  board,
  toolbar,
  controls,
  actions,
  output
}: IProps): React.JSX.Element {
  const [
    toolbarHeight,
    setToolbarHeight
  ] = useState<number>();

  const [
    selectionPreview,
    setSelectionPreview
  ] = useState<IRect>();

  function copy(): void {
    void output("copy");
  }

  if (overlay) {
    const bounds = board && imageBounds(board.image);

    const selection = selectionPreview ?? board?.selection;

    return (
      <>
        <div className={styles.stage}>
          {board && (
            <Board
              {...board}
              overlay
              toolbarHeight={toolbarHeight}
              onSelectionPreview={setSelectionPreview}
              copy={copy} />
          )}
        </div>

        {selection && bounds && (
          <Toolbar
            {...toolbar}
            actions={actions}
            onHeight={setToolbarHeight}
            position={toolbarPosition(selection, bounds.width, bounds.height, window, toolbarHeight).position} />
        )}
      </>
    );
  }

  return (
    <>
      <header
        className={styles.header}
        data-long={long}>
        <h1>
          {t((long) ? "common:scrollingScreenshot" : "common:screenshot")}
        </h1>

        <div className={styles.sources}>
          {controls}
        </div>

        {actions}
      </header>

      <Toolbar
        {...toolbar}
        showLens={!long} />

      {board && (
        <CanvasStage
          board={board}
          long={long}
          active={active}
          copy={copy} />
      )}
    </>
  );
}
