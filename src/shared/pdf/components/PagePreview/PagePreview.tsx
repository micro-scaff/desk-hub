import {
  useState
} from "react";
import type {
  JSX,
  ReactNode
} from "react";

import {
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import {
  CanvasPreview
} from "@/shared/components";

import {
  usePdfPreview
} from "../../hooks";
import type {
  IQueueItem
} from "../../types";
import styles from "./PagePreview.module.css";

interface IPreviewProps {
  item: IQueueItem;
  decorate?: (context: CanvasRenderingContext2D, page: number) => void;
  controls?: (preview: ReturnType<typeof usePdfPreview>) => ReactNode;
}

export default function PagePreview({
  item, decorate, controls
}: IPreviewProps): JSX.Element {
  const [
    page,
    setPage
  ] = useState(1);

  const preview = usePdfPreview(item, page, decorate);

  const {
    canvas, failed
  } = preview;

  return (
    <>
      {canvas ? (
        <CanvasPreview
          canvas={canvas}
          label="PDF 页面预览" />
      ) : (
        <p className={styles.pending}>
          {failed ? "无法预览当前页" : "正在加载预览…"}
        </p>
      )}

      <div className={styles.controls}>
        <button
          aria-label="上一页"
          className="btn"
          disabled={page <= 1}
          onClick={() => {
            return setPage(page - 1);
          }}>
          <ChevronLeft />
        </button>

        <span>
          {`${page} / ${item.pages}`}
        </span>

        <button
          aria-label="下一页"
          className="btn"
          disabled={page >= item.pages}
          onClick={() => {
            return setPage(page + 1);
          }}>
          <ChevronRight />
        </button>

        {controls?.(preview)}
      </div>
    </>
  );
}
