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
  IQueueItem
} from "../../types";
import type usePdfJob from "../../hooks/usePdfJob";
import PageRotation from "./PageRotation";
import styles from "./PagePreview.module.css";

interface IPreviewProps {
  item: IQueueItem;
  rotation?: ReturnType<typeof usePdfJob>;
  decorate?: (context: CanvasRenderingContext2D, page: number) => void;
  controls?: (preview: ReturnType<typeof usePdfPreview>) => ReactNode;
}

export default function PagePreview({
  item, decorate, controls, rotation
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
