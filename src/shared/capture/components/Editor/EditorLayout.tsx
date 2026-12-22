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
