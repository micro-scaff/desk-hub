import {
  useRef,
  useState
} from "react";
import type {
  CSSProperties,
  JSX
} from "react";

import Board from "../Board/Board";
import {
  imageBounds
} from "../../utils/geometry";
import type {
  IRect
} from "../../utils/geometry";
import type {
  TDrawingTool
} from "../../utils/drawing";
import Toolbar from "../Toolbar/Toolbar";
import WatermarkDialog from "../WatermarkDialog/WatermarkDialog";
import {
  useAnnotationHistory,
  useEditorActions,
  useEditorImage,
  useEditorNotice
} from "../../hooks";
import styles from "./Editor.module.css";

interface IEditorProps {
  source: string;
  active?: boolean;
  demo?: boolean;
  overlay?: boolean;
  onExtractText?: (image: Blob) => void;
}

/** 浮动工具栏跟随选区下沿，空间不足时贴住窗口底部。 */
function toolbarPosition(box: IRect, image: HTMLImageElement): CSSProperties {
  const bottom = (box.y + box.height) / image.naturalHeight * window.innerHeight;

  return bottom > window.innerHeight - 78 ? {
    bottom: 12
  } : {
    top: bottom + 12
  };
}

export default function Editor({
  source, demo, active = true, overlay = false, onExtractText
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

  return (
    <div
      className={styles.editor}
      onContextMenu={event => {
        if (!overlay || busy || addingWatermark) {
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
          setNotice={setNotice}
          floating={overlay}
          position={overlay && selection && image ? toolbarPosition(selection, image) : undefined}
          undo={undo}
          redo={redo}
          onWatermark={() => {
            return setAddingWatermark(true);
          }}
          canExtract={Boolean(onExtractText)}
          disabled={busy || !selection}
          output={output} />
      )}

      {addingWatermark && selection && (
        <WatermarkDialog
          active={active}
          canvas={canvasRef}
          bounds={selection}
          onClose={watermark => {
            if (watermark) {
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
