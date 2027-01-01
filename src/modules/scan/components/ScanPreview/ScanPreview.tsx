/**
 * 组合扫描裁剪、原图和扫描效果的预览界面。
 */
import {
  useCallback
} from "react";
import type {
  ReactElement
} from "react";

import t from "@/i18";
import {
  CanvasPreview
} from "@/shared/components";
import useImageResult from "@/shared/hooks/useImageResult";

import type IPreviewProps from "./IPreviewProps";
import renderScan from "../../services/renderScan";
import scanSettings from "../../utils/scanSettings";
import ScanCrop from "../ScanCrop/ScanCrop";
import ScanToolbar from "./ScanToolbar";
import styles from "./ScanPreview.module.css";

/**
 * 切换扫描视图并调整当前页方向。
 * @param props 扫描队列、视图和交互状态
 * @returns 预览工具栏与当前页
 */
export default function ScanPreview(props: IPreviewProps): ReactElement {
  const {
    scans, view, disabled
  } = props;

  const {
    queue, page, update
  } = scans;

  const {
    items, selected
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
      <ScanToolbar {...props} />

      {view !== "原图" && waiting && (
        <p className={styles.message}>
          {t("scan:detectingPageEdges")}
        </p>
      )}

      {(view === "原图" || (view === "裁剪" && !waiting)) && (
        <ScanCrop
          original={view === "原图"}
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
          label={t("scan:scanResult")} />
      ) : (
        <p
          className={styles.message}
          role={busy ? "status" : "alert"}>
          {busy ? t("scan:generatingPreview") : error}
        </p>
      ))}

      {view === "裁剪" && !waiting && (
        <p className={styles.hint}>
          {t("scan:dragCornersHint")}
        </p>
      )}

      {missed && view === "扫描效果" && (
        <p className={styles.hint}>
          <span>
            {t("scan:pageEdgesCouldNotBeDetectedTheFull")}
          </span>

          <button onClick={() => {
            props.switchView("裁剪");
          }}>
            {t("scan:manualCrop")}
          </button>
        </p>
      )}
    </>
  );
}
