import {
  useCallback,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut
} from "lucide-react";

import {
  CanvasPreview
} from "@/shared/components";
import useImageResult from "@/shared/hooks/useImageResult";
import {
  previewPage
} from "@/shared/pdf/utils";

import type {
  IOfficeItem
} from "../../types";
import styles from "./Preview.module.css";

interface IPreviewProps {
  item: IOfficeItem;
  active: boolean;
}

export default function Preview({
  item: {
    file, pages
  }, active
}: IPreviewProps): JSX.Element {
  const [
    page,
    setPage
  ] = useState(1);

  const [
    zoom,
    setZoom
  ] = useState(false);

  const render = useCallback((signal: AbortSignal) => {
    return previewPage(file, page, signal);
  }, [
    file,
    page
  ]);

  const {
    canvas, error
  } = useImageResult(active ? render : undefined);

  return (
    <>
      {canvas ? (
        <CanvasPreview
          canvas={canvas}
          label={`第 ${page} 页预览`}
          zoom={zoom} />
      ) : (
        <p className={styles.pending}>
          {error || "正在加载预览…"}
        </p>
      )}

      <div className={styles.controls}>
        <button
          className="btn"
          aria-label="上一页"
          disabled={page === 1}
          onClick={() => {
            setPage(page - 1);
          }}>
          <ChevronLeft />
        </button>

        <input
          key={page}
          type="number"
          min={1}
          max={pages}
          aria-label="预览页码"
          defaultValue={page}
          onBlur={event => {
            const field = event.target;

            if (field.value && field.validity.valid) {
              setPage(field.valueAsNumber);
            } else {
              field.value = String(page);
            }
          }}
          onKeyDown={event => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
          }} />

        <span>
          {`/ ${pages}`}
        </span>

        <button
          className="btn"
          aria-label="下一页"
          disabled={page === pages}
          onClick={() => {
            setPage(page + 1);
          }}>
          <ChevronRight />
        </button>

        <button
          className="btn"
          aria-label={zoom ? "适应窗口" : "放大预览"}
          title={zoom ? "适应窗口" : "放大预览"}
          disabled={!canvas}
          onClick={() => {
            setZoom(!zoom);
          }}>
          {zoom ? <ZoomOut /> : <ZoomIn />}
        </button>
      </div>
    </>
  );
}
