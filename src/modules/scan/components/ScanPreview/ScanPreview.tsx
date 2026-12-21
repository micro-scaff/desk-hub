import {
  useCallback
} from "react";
import type {
  ReactElement
} from "react";

import {
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import {
  CanvasPreview,
  ImagePreview
} from "@/shared/components";
import useImageResult from "@/shared/hooks/useImageResult";

import type {
  TScanView
} from "../../types";
import type useScanQueue from "../../hooks/useScanQueue";
import renderScan from "../../services/renderScan";
import scanSettings from "../../utils/scanSettings";
import ScanCrop from "../ScanCrop/ScanCrop";
import styles from "./ScanPreview.module.css";

interface IPreviewProps {
  scans: ReturnType<typeof useScanQueue>;
  view: TScanView;
  switchView: (value: TScanView) => void;
  disabled: boolean;
}

const views: TScanView[] = [
  "原图",
  "裁剪",
  "扫描效果"
];

export default function ScanPreview({
  scans, view, switchView, disabled
}: IPreviewProps): ReactElement {
  const {
    queue, page, update
  } = scans;

  const {
    items, selected, select
  } = queue;

  const asset = items[selected];

  const waiting = page.crop && !page.checked;

  const missed = page.crop && page.checked && !page.options.corners;

  const render = useCallback((signal: AbortSignal) => {
    return renderScan(asset.blob, scanSettings(page), signal, 1600);
  }, [
    asset,
    page
  ]);

  const {
    canvas, busy, error
  } = useImageResult(view === "扫描效果" && !waiting ? render : undefined);

  return (
    <>
      <div className={styles.toolbar}>
        <div
          className={styles.views}
          role="group"
          aria-label="查看扫描页">
          {views.map(label => {
            return (
              <button
                key={label}
                type="button"
                aria-pressed={label === view}
                onClick={() => {
                  switchView(label);
                }}>
                {label}
              </button>
            );
          })}
        </div>

        {items.length > 1 && (
          <div className={styles.pages}>
            <button
              aria-label="上一页"
              disabled={disabled || selected === 0}
              onClick={() => {
                select(selected - 1);
              }}>
              <ChevronLeft size={16} />
            </button>

            {`${selected + 1} / ${items.length}`}

            <button
              aria-label="下一页"
              disabled={disabled || selected === items.length - 1}
              onClick={() => {
                select(selected + 1);
              }}>
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {view === "原图" && (
        <ImagePreview
          source={asset.blob}
          alt="原图"
          zoom={false} />
      )}

      {view !== "原图" && waiting && (
        <p className={styles.message}>正在识别纸张边缘…</p>
      )}

      {view === "裁剪" && !waiting && (
        <ScanCrop
          asset={asset}
          options={scanSettings(page)}
          disabled={disabled}
          change={corners => {
            update({
              checked: true,
              crop: true,
              options: {
                ...page.options,
                corners
              }
            });
          }} />
      )}

      {view === "扫描效果" && !waiting && (canvas ? (
        <CanvasPreview
          canvas={canvas}
          label="扫描效果" />
      ) : (
        <p
          className={styles.message}
          role={busy ? "status" : "alert"}>
          {busy ? "正在生成预览…" : error}
        </p>
      ))}

      {view === "裁剪" && !waiting && (
        <p className={styles.hint}>
          拖动四角框选纸张，方向键微调。切到「扫描效果」查看结果。
        </p>
      )}

      {missed && view === "扫描效果" && (
        <p className={styles.hint}>
          <span>未能确定纸张边缘，已保留整图。</span>

          <button onClick={() => {
            switchView("裁剪");
          }}>
            手动裁剪
          </button>
        </p>
      )}
    </>
  );
}
