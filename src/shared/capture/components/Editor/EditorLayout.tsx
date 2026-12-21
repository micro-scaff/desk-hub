import type {
  ComponentProps,
  ReactNode
} from "react";

import type {
  IBoardControls,
  TOutput
} from "../../types";
import {
  imageBounds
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
  function copy(): void {
    void output("copy");
  }

  if (overlay) {
    const bounds = board?.selection && imageBounds(board.image);

    return (
      <>
        <div className={styles.stage}>
          {board && (
            <Board
              {...board}
              overlay
              copy={copy} />
          )}
        </div>

        {board?.selection && bounds && (
          <Toolbar
            {...toolbar}
            actions={actions}
            position={toolbarPosition(board.selection, bounds.width, bounds.height).position} />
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
          {long ? "滚动截图" : "屏幕截图"}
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
