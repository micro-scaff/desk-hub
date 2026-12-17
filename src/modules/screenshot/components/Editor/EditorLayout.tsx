import type {
  ComponentProps,
  ReactNode
} from "react";

import type {
  IBoardControls,
  TOutput
} from "../../types";
import Board from "../Board/Board";
import AnnotationBar from "../Toolbar/AnnotationBar";
import Toolbar from "../Toolbar/Toolbar";
import CanvasStage from "./CanvasStage";
import toolbarPosition from "./toolbarPosition";
import styles from "./Editor.module.css";

interface IProps {
  active: boolean;
  long: boolean;
  overlay: boolean;
  board?: IBoardControls;
  toolbar: ComponentProps<typeof AnnotationBar>;
  controls?: ReactNode;
  actions: ReactNode;
  output: (action: TOutput) => Promise<void>;
  canExtract: boolean;
}

export default function EditorLayout({
  active,
  long,
  overlay,
  board,
  toolbar,
  controls,
  actions,
  output,
  canExtract
}: IProps): React.JSX.Element {
  function copy(): void {
    void output("copy");
  }

  if (overlay) {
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

        {board?.selection && (
          <Toolbar
            {...toolbar}
            controls={actions}
            floating
            position={toolbarPosition(board.selection, board.image)}
            canExtract={canExtract}
            output={output} />
        )}
      </>
    );
  }

  return (
    <>
      <header className={styles.header}>
        <h1>
          {long ? "滚动截图" : "屏幕截图"}
        </h1>

        {controls}
        {actions}
      </header>

      <AnnotationBar {...toolbar} />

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
