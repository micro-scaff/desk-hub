import {
  useRef,
  useEffect
} from "react";
import type {
  JSX
} from "react";

import t from "@/i18";
import useAnnotationTools from "@/shared/capture/hooks/useAnnotationTools";
import Board from "@/shared/capture/components/Board/Board";
import {
  useEditorImage
} from "@/shared/capture/hooks";

import styles from "./ScrollSelection.module.css";

function ignore(): void {

  // 框选阶段不创建标注，图片解码失败由浮层直接取消。
}

/**
 * 在当前屏幕原图上框选滚动内容并提交像素范围。
 * @param props 当前显示器的截图资源。
 * @param props.source 由预加载脚本生成的首帧图片地址。
 * @returns 滚动截图的框选浮层。
 */
export default function ScrollSelection({
  source
}: { source: string }): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const {
    image, selection, setSelection
  } = useEditorImage({
    source,
    overlay: true,
    setNotice: ignore
  });

  const tools = useAnnotationTools({
    marks: [],
    commit: ignore,
    replace: ignore,
    setNotice: ignore
  });

  const api = window.deskHub.capture;

  const valid = selection && selection.width >= 80 && selection.height >= 120;

  function begin(): void {
    if (valid) {
      api.region(selection);
    }
  }

  useEffect(() => {
    function key(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        api.cancel();
      }

      if (event.key === "Enter" && !(event.target instanceof HTMLButtonElement) && valid) {
        api.region(selection);
      }
    }

    window.addEventListener("keydown", key);

    return () => {
      return window.removeEventListener("keydown", key);
    };
  }, [
    api,
    selection,
    valid
  ]);

  return (
    <div
      className={styles.root}
      onContextMenu={event => {
        event.preventDefault();
        api.cancel();
      }}>
      {image && (
        <Board
          image={image}
          canvas={canvasRef}
          {...tools}
          overlay
          selection={selection}
          select={setSelection}
          copy={begin} />
      )}

      {selection && (
        <div className={styles.panel}>
          <span>
            {t((valid) ? "scroll:selectTheScrollableContentArea" : "scroll:selectionMustBeAtLeast80120Pixels")}
          </span>

          <button
            className="btn"
            onClick={api.cancel}>
            {t("scroll:cancel")}
          </button>

          <button
            className="btn primary"
            onClick={begin}
            disabled={!valid}>
            {t("scroll:startScrolling")}
          </button>
        </div>
      )}
    </div>
  );
}
