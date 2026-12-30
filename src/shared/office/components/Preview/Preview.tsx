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

import t from "@/i18";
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

/**
 * 按需渲染当前文档的单页预览，支持跳页和切换缩放模式。
 * @param props 预览文档及页面可见状态。
 * @param props.item 队列中当前选中的文档。
 * @param props.item.file 原始 PDF 或由办公文档排版生成的 PDF 文件。
 * @param props.item.pages 可预览的总页数。
 * @param props.active 页面是否可见，隐藏时暂停渲染。
 * @returns 当前页的预览画布与翻页、缩放控件。
 */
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
          label={t("common:previewPage", {
            value1: String(page)
          })}
          zoom={zoom} />
      ) : (
        <p className={styles.pending}>
          {error || t("common:loadingPreview")}
        </p>
      )}

      <div className={styles.controls}>
        <button
          className="btn"
          aria-label={t("common:previousPage")}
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
          aria-label={t("common:previewPage2")}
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
          aria-label={t("common:nextPage")}
          disabled={page === pages}
          onClick={() => {
            setPage(page + 1);
          }}>
          <ChevronRight />
        </button>

        <button
          className="btn"
          aria-label={t((zoom) ? "common:fitWindow" : "common:enlargePreview")}
          title={t((zoom) ? "common:fitWindow" : "common:enlargePreview")}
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
