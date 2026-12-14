import {
  useRef,
  useEffect
} from "react";
import type {
  JSX
} from "react";

import Board from "../Board/Board";
import {
  useEditorImage
} from "../../hooks";
import styles from "./ScrollSelection.module.css";

function ignore(): void {

  // 框选阶段不创建标注，图片解码失败由浮层直接取消。
}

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
          tool="select"
          color=""
          overlay
          marks={[]}
          selection={selection}
          select={setSelection}
          commit={ignore}
          copy={begin} />
      )}

      {selection && (
        <div className={styles.panel}>
          <span>
            {valid ? "框选可滚动的正文区域" : "选区至少需要 80 × 120 像素"}
          </span>

          <button
            className="btn"
            onClick={api.cancel}>
            取消
          </button>

          <button
            className="btn primary"
            onClick={begin}
            disabled={!valid}>
            开始滚动
          </button>
        </div>
      )}
    </div>
  );
}
