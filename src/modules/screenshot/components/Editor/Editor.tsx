import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  CSSProperties,
  JSX
} from "react";

import {
  Board
} from "../Board/Board";
import {
  imageBounds
} from "../../utils/geometry";
import type {
  IRect
} from "../../utils/geometry";
import type {
  TDrawingTool
} from "../../utils/drawing";
import {
  Toolbar
} from "../Toolbar/Toolbar";
import {
  useAnnotationHistory
} from "../../hooks/useAnnotationHistory";
import {
  useEditorActions
} from "../../hooks/useEditorActions";
import {
  useEditorImage
} from "../../hooks/useEditorImage";
import styles from "./Editor.module.css";

interface IEditorProps {
  source: string;
  demo?: boolean;
  overlay?: boolean;
  onExtractText?: (image: Blob) => void;
}

function toolbarPosition(box: IRect, image: HTMLImageElement): CSSProperties {
  const bottom = (box.y + box.height) / image.naturalHeight * window.innerHeight;

  return bottom > window.innerHeight - 78 ? {
    bottom: 12
  } : {
    top: bottom + 12
  };
}

export function Editor({
  source, demo, overlay = false, onExtractText
}: IEditorProps): JSX.Element {
  const [
    notice,
    setNotice
  ] = useState("");

  const {
    image, selection, setSelection
  } = useEditorImage({
    source,
    demo,
    overlay,
    setNotice
  });

  const [
    tool,
    setTool
  ] = useState<TDrawingTool>("select");

  const [
    color,
    setColor
  ] = useState("#ee3939");

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const {
    marks, commit, undo, redo
  } = useAnnotationHistory();

  const {
    busy, output
  } = useEditorActions({
    overlay,
    canvasRef,
    selection,
    undo,
    redo,
    selectAll: () => {
      if (!image) {
        return;
      }

      setSelection(imageBounds(image));
      setTool("select");
    },
    onExtractText,
    setNotice
  });

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timeout = setTimeout(() => {
      return setNotice("");
    }, 2600);

    return () => {
      return clearTimeout(timeout);
    };
  }, [
    notice
  ]);

  return (
    <div
      className={styles.editor}
      onContextMenu={event => {
        if (!overlay || busy) {
          return;
        }

        event.preventDefault();
        window.deskHub.capture.cancel();
      }}>
      <div
        className={styles.stage}
        data-overlay={overlay}>
        {image && (
          <Board
            image={image}
            canvas={canvasRef}
            overlay={overlay}
            tool={tool}
            color={color}
            marks={marks}
            selection={selection}
            select={setSelection}
            commit={commit}
            copy={() => {
              return void output("copy");
            }} />
        )}
      </div>

      {(!overlay || selection) && (
        <Toolbar
          tool={tool}
          setTool={setTool}
          color={color}
          setColor={setColor}
          floating={overlay}
          position={overlay && selection && image ? toolbarPosition(selection, image) : undefined}
          undo={undo}
          redo={redo}
          canExtract={Boolean(onExtractText)}
          disabled={busy || !selection}
          output={output} />
      )}

      {notice && (
        <span
          className={styles.notice}
          role="status">
          {notice}
        </span>
      )}
    </div>
  );
}
