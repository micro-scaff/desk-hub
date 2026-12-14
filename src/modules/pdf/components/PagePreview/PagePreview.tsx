import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  ChevronLeft,
  ChevronRight,
  Stamp
} from "lucide-react";

import {
  CanvasPreview
} from "@/shared/components";

import {
  usePdfPreview
} from "../../hooks";
import type {
  usePdfJob
} from "../../hooks";
import WatermarkFields from "../WatermarkFields/WatermarkFields";
import styles from "./PagePreview.module.css";

interface IPreviewProps {
  active: boolean;
  watermark: boolean;
  job: ReturnType<typeof usePdfJob>;
}

export default function PagePreview({
  active, watermark, job
}: IPreviewProps): JSX.Element {
  const {
    items, options, edit, busy
  } = job;

  const [
    item
  ] = items;

  const [
    page,
    setPage
  ] = useState(1);

  const [
    editing,
    setEditing
  ] = useState(false);

  const {
    canvas, failed, sourceRef
  } = usePdfPreview(item, options, page);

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

        {watermark && (
          <button
            disabled={!canvas || busy}
            className="btn"
            onClick={() => {
              return setEditing(true);
            }}>
            <Stamp />
            {options.mark ? "修改水印" : "设置水印"}
          </button>
        )}
      </div>

      {editing && canvas && (
        <WatermarkFields
          active={active}
          canvas={sourceRef}
          width={canvas.width}
          height={canvas.height}
          mark={options.mark}
          close={mark => {
            if (mark) {
              edit({
                mark
              });
            }

            setEditing(false);
          }} />
      )}
    </>
  );
}
