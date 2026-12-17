import {
  useRef,
  useState
} from "react";

import {
  WatermarkDialog
} from "@/shared/components";

import EditorLayout from "./EditorLayout";
import {
  imageBounds
} from "../../utils/geometry";
import cancelContext from "./cancelContext";
import type {
  TAnnotation
} from "../../utils/drawing";
import OutputMenu from "../OutputMenu/OutputMenu";
import useAnnotationTools from "../../hooks/useAnnotationTools";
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
  long?: boolean;
  controls?: React.ReactNode;
  onExtractText?: (image: Blob) => void;
}

export default function Editor({
  source, initialMarks, active = true, overlay = false, long = false, controls, onExtractText
}: IEditorProps): React.JSX.Element {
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
  }, overlay ? "select" : "object");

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

  const board = image
    ? {
      ...tools,
      image,
      canvas: canvasRef,
      marks: display,
      selection,
      select: setSelection
    }
    : undefined;

  const toolbar = {
    ...tools,
    undo,
    redo,
    clear,
    disabled: busy || !selection,
    onWatermark: () => {
      tools.polyline.finish();
      setAddingWatermark(true);
    }
  };

  const canExtract = Boolean(onExtractText);

  const actions = (
    <OutputMenu
      canvas={canvasRef}
      selection={selection}
      output={output}
      setNotice={setNotice}
      overlay={overlay}
      canExtract={canExtract}
      {...styleOptions} />
  );

  return (
    <div
      className={styles.editor}
      data-editor
      data-overlay={overlay}
      onContextMenu={
        overlay && !busy && !addingWatermark
          ? event => {
            return cancelContext(event, tools.polyline);
          }
          : undefined
      }>
      <EditorLayout
        active={active}
        long={long}
        overlay={overlay}
        board={board}
        toolbar={toolbar}
        controls={controls}
        actions={actions}
        output={output}
        canExtract={canExtract} />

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
