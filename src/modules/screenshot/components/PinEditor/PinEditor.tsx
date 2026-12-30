import {
  useRef
} from "react";
import type {
  JSX
} from "react";

import {
  Redo2,
  Undo2
} from "lucide-react";

import t from "@/i18";
import useAnnotationHistory from "@/shared/capture/hooks/useAnnotationHistory";
import useAnnotationTools from "@/shared/capture/hooks/useAnnotationTools";
import type {
  TDrawingTool
} from "@/shared/capture/utils/drawing";
import {
  imageBounds
} from "@/shared/capture/utils/geometry";
import CanvasStage from "@/shared/capture/components/Editor/CanvasStage";
import navigateAnnotationBar from "@/shared/capture/components/Toolbar/navigateAnnotationBar";
import toolbarStyles from "@/shared/capture/components/Toolbar/Toolbar.module.css";
import InkPanel from "@/shared/capture/components/ToolPicker/InkPanel";
import ToolPicker from "@/shared/capture/components/ToolPicker/ToolPicker";

import usePinEditor from "../../hooks/usePinEditor";
import PinEditHeader from "./PinEditHeader";
import styles from "./PinEditor.module.css";

interface IProps {
  image: HTMLImageElement;
  revision: number;
  initialTool: TDrawingTool;
  cancel: () => void;
  notice: (text: string) => void;
}

/**
 * 在原分辨率图片上标注，提交时核对贴图版本。
 * @param props 编辑底图、版本和窗口操作。
 * @param props.image 已解码的贴图原图。
 * @param props.revision 开始编辑时的内容版本。
 * @param props.initialTool 进入标注时选中的绘制工具。
 * @param props.cancel 退出贴图编辑模式。
 * @param props.notice 向贴图窗口报告操作结果。
 * @returns 贴图标注画布与编辑工具。
 */
export default function PinEditor({
  image, revision, initialTool, cancel, notice
}: IProps): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const history = useAnnotationHistory();

  const tools = useAnnotationTools({
    ...history,
    setNotice: notice
  }, initialTool);

  const {
    undo, redo, marks
  } = history;

  const {
    busy, perform
  } = usePinEditor({
    canvas: canvasRef,
    revision,
    undo,
    redo,
    changed: marks.length > 0,
    pending: Boolean(tools.polyline.line),
    close: cancel,
    notice
  });

  return (
    <div
      className={styles.editor}
      aria-label={t("screenshot:pinAnnotation")}
      aria-busy={busy}
      inert={busy}
      onContextMenu={event => {
        event.preventDefault();
      }}>
      <PinEditHeader perform={perform} />

      <div
        className={styles.body}
        data-control="true">
        <div className={toolbarStyles.toolbar}>
          <div
            className={toolbarStyles.row}
            role="toolbar"
            aria-label={t("screenshot:annotationTools")}
            onKeyDown={navigateAnnotationBar}>
            <ToolPicker
              {...tools}
              floating={false}
              showLens={false}
              allowCrop={false} />

            <div
              className={toolbarStyles.history}
              role="group"
              aria-label={t("screenshot:annotationHistory")}>
              <button
                onClick={undo}
                disabled={!undo}
                title={t("screenshot:undo")}
                aria-label={t("screenshot:undo")}>
                <Undo2 />
              </button>

              <button
                onClick={redo}
                disabled={!redo}
                title={t("screenshot:redo")}
                aria-label={t("screenshot:redo")}>
                <Redo2 />
              </button>
            </div>
          </div>

          <InkPanel
            {...tools}
            floating={false} />
        </div>

        <CanvasStage
          board={{
            ...tools,
            image,
            canvas: canvasRef,
            selection: imageBounds(image),
            select: () => {
              return undefined;
            }
          }}
          long={image.naturalHeight > image.naturalWidth * 2}
          active
          copy={() => {
            void perform("copy");
          }} />
      </div>
    </div>
  );
}
