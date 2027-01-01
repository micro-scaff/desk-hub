/**
 * 组合主窗口和截图浮层的画板、标注状态与输出操作。
 */
import {
  useRef,
  useState
} from "react";

import {
  WatermarkDialog
} from "@/shared/components";

import EditorLayout from "./EditorLayout";
import cancelContext from "./cancelContext";
import useSelectionCancel from "../../hooks/useSelectionCancel";
import type IEditorProps from "./IEditorProps";
import OutputMenu from "../OutputMenu/OutputMenu";
import useAnnotationTools from "../../hooks/useAnnotationTools";
import {
  useAnnotationHistory,
  useEditorActions,
  useEditorImage,
  useEditorNotice
} from "../../hooks";
import styles from "./Editor.module.css";

/**
 * 装配截图浮层和主窗口复用的标注编辑器。
 * @param props 图片来源、编辑模式与输出回调。
 * @returns 图片编辑区域。
 */
export default function Editor(props: IEditorProps): React.JSX.Element {
  const {
    source, initialMarks, active = true, overlay = false, long = false, controls, onExtractText
  } = props;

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
    onExtractText,
    setNotice
  });

  useSelectionCancel(overlay && !busy, () => {
    if (tools.polyline.line) {
      tools.polyline.finish(true);
    } else if (tools.objects.length > 0) {
      tools.choose([]);
    } else if (tools.tool === "select") {
      void output("backup");
    } else {
      tools.setTool("select");
    }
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

  const actions = (
    <OutputMenu
      canvas={canvasRef}
      selection={selection}
      output={output}
      setNotice={setNotice}
      overlay={overlay}
      canExtract={Boolean(onExtractText)}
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
            return cancelContext(event, tools.polyline, output);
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
        output={output} />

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
