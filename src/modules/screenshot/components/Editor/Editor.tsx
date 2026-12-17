import {
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  WatermarkDialog
} from "@/shared/components";

import Board from "../Board/Board";
import {
  imageBounds
} from "../../utils/geometry";
import cancelContext from "./cancelContext";
import toolbarPosition from "./toolbarPosition";
import type {
  TAnnotation
} from "../../utils/drawing";
import OutputMenu from "../OutputMenu/OutputMenu";
import useAnnotationTools from "../../hooks/useAnnotationTools";
import Toolbar from "../Toolbar/Toolbar";
import {
  useAnnotationHistory,
  useEditorActions,
  useEditorImage,
  useEditorNotice
} from "../../hooks";
import styles from "./Editor.module.css";

interface IEditorProps {
  initialMarks?: TAnnotation[];
  source: string;
  active?: boolean;
  overlay?: boolean;
  onExtractText?: (image: Blob) => void;
}

export default function Editor({
  source, initialMarks, active = true, overlay = false, onExtractText
}: IEditorProps): JSX.Element {
  const [
    addingWatermark,
    setAddingWatermark
  ] = useState(false);

  const {
    notice, setNotice
  } = useEditorNotice();

  const {
    image, selection, setSelection
  } = useEditorImage({
    source,
    overlay,
    setNotice
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const {
    marks, commit, clear, undo, redo, replace
  } = useAnnotationHistory(initialMarks);

  const tools = useAnnotationTools({
    marks,
    commit,
    replace,
    setNotice
  });

  const target = tools.objects.length === 1 && tools.objects[0].tool === "watermark" ? tools.objects[0] : undefined;

  const display =
    addingWatermark && target
      ? marks.filter(mark => {
        return mark !== target;
      })
      : marks;

  const {
    busy, output, styleOptions
  } = useEditorActions({
    overlay,
    pending: Boolean(tools.polyline.line),
    canvasRef,
    image,
    marks,
    selection,
    undo,
    redo,
    selectAll: () => {
      if (!image) {
        return;
      }

      setSelection(imageBounds(image));
      tools.setTool("select");
    },
    onExtractText,
    setNotice
  });

  return (
    <div
      className={styles.editor}
      onContextMenu={overlay && !busy && !addingWatermark ? event => {
        return cancelContext(event, tools.polyline);
      } : undefined}>
      <div
        className={styles.stage}
        data-overlay={overlay}>
        {image && (
          <Board
            image={image}
            canvas={canvasRef}
            overlay={overlay}
            {...tools}
            marks={display}
            selection={selection}
            select={setSelection}
            copy={() => {
              return void output("copy");
            }} />
        )}
      </div>

      {(!overlay || selection) && (
        <Toolbar
          {...tools}
          controls={(
            <OutputMenu
              canvas={canvasRef}
              selection={selection}
              output={output}
              setNotice={setNotice}
              {...styleOptions} />
          )}
          floating={overlay}
          position={overlay && selection && image ? toolbarPosition(selection, image) : undefined}
          undo={undo}
          redo={redo}
          clear={clear}
          onWatermark={() => {
            tools.polyline.finish();
            setAddingWatermark(true);
          }}
          canExtract={Boolean(onExtractText)}
          disabled={busy || !selection}
          output={output} />
      )}

      {addingWatermark && selection && (
        <WatermarkDialog
          active={active}
          canvas={canvasRef}
          bounds={target?.bounds ?? selection}
          initial={target?.watermark}
          onClose={watermark => {
            if (watermark && target) {
              replace(marks.map(mark => {
                return mark === target
                  ? {
                    ...target,
                    watermark
                  }
                  : mark;
              }));
            } else if (watermark) {
              commit({
                tool: "watermark",
                bounds: selection,
                watermark
              });
            }

            setAddingWatermark(false);
          }} />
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
