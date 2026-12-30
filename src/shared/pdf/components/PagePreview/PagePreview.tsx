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

import t from "@/i18";
import {
  CanvasPreview
} from "@/shared/components";

import {
  usePdfPreview
} from "../../hooks";
import type {
  IQueueItem,
  TPdfJob
} from "../../types";
import PageRotation from "./PageRotation";
import styles from "./PagePreview.module.css";

interface IPreviewProps {
  active: boolean;
  item: IQueueItem;
  rotation?: Exclude<TPdfJob, { input: "images" }>;
  decorate?: (context: CanvasRenderingContext2D, page: number) => void;
  controls?: (preview: ReturnType<typeof usePdfPreview>) => ReactNode;
}

/**
 * 在可见时渲染当前 PDF 页，保留切换前的页码和旋转设置。
 * @param props 文档、可见性及当前操作提供的预览控件。
 * @returns 页面画布和翻页控件。
 */
export default function PagePreview(props: IPreviewProps): JSX.Element {
  const {
    active, item, decorate, controls, rotation
  } = props;

  const [
    page,
    setPage
  ] = useState(1);

  const preview = usePdfPreview(item, page, active, decorate);

  const {
    canvas, failed
  } = preview;

  return (
    <>
      {canvas ? (
        <CanvasPreview
          canvas={canvas}
          label={t("common:pdfPagePreview")} />
      ) : (
        <p className={styles.pending}>
          {t((failed) ? "common:cannotPreviewTheCurrentPage" : "common:loadingPreview")}
        </p>
      )}

      <div className={styles.controls}>
        <button
          aria-label={t("common:previousPage")}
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
          aria-label={t("common:nextPage")}
          className="btn"
          disabled={page >= item.pages}
          onClick={() => {
            return setPage(page + 1);
          }}>
          <ChevronRight />
        </button>

        {rotation && (
          <PageRotation
            job={rotation}
            item={item}
            page={page}
            showPage={setPage} />
        )}

        {controls?.(preview)}
      </div>
    </>
  );
}
