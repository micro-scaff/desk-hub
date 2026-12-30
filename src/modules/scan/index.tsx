import {
  useState
} from "react";
import type {
  ReactElement
} from "react";

import {
  Download
} from "lucide-react";

import t from "@/i18";
import {
  FileArea,
  ImageList,
  ImageOptions,
  ImagePanel,
  ImageWorkspace,
  Segments
} from "@/shared/components";

import useScanQueue from "./hooks/useScanQueue";
import useScanExport from "./hooks/useScanExport";
import type {
  TScanView
} from "./types";
import ScanOptions from "./components/ScanOptions/ScanOptions";
import ScanPreview from "./components/ScanPreview/ScanPreview";
import styles from "./scan.module.css";

/**
 * 组织多页文档的边界识别、扫描增强、排序和导出。
 * @param props 扫描工具的页面状态。
 * @param props.active 当前页面是否接收图片并识别纸张边界。
 * @returns 包含扫描预览、逐页设置和批量导出的工作区。
 */
export default function ScanTool({
  active
}: { active: boolean }): ReactElement {
  const [
    view,
    setView
  ] = useState<TScanView>("扫描效果");

  const [
    locked,
    setLocked
  ] = useState(false);

  const scans = useScanQueue(active && !locked);

  const output = useScanExport(scans, setLocked);

  const {
    queue, pending, missed
  } = scans;

  const {
    items, loading
  } = queue;

  const count = items.length;

  const disabled = locked || loading;

  const multi = count > 1;

  const summary = pending > 0 ? `正在识别 · 剩余 ${pending} 页` : (missed.length > 0 && multi && (
    <button
      className={styles.review}
      title={t("scan:reviewPhotosWithUndetectedEdgesPageByPage")}
      onClick={() => {
        const target = missed.find(item => {
          return items.indexOf(item) > queue.selected;
        }) ?? missed[0];

        queue.select(items.indexOf(target));
        setView("裁剪");
      }}>
      {t("scan:pagesRetainedInFullCheckEdges", {
        value1: String(missed.length)
      })}
    </button>
  ));

  return (
    <ImageWorkspace
      title={t("scan:scanEnhancer")}
      sidebar
      error={queue.error || output.error}
      status={(
        <span role="status">
          {output.progress || (loading ? t("scan:adding") : (output.saved ? t("scan:saved") : summary))}
        </span>
      )}
      action={output.progress ? (
        <button
          className="btn"
          onClick={output.cancel}>
          {t("scan:cancelExport")}
        </button>
      ) : (
        <>
          <Segments
            label={t("scan:exportFormat")}
            className={styles.formats}
            hideLabel
            value={output.format}
            disabled={disabled}
            onChange={output.setFormat}
            options={[
              {
                value: "png",
                label: multi ? "PNG · ZIP" : "PNG"
              },
              {
                value: "jpg",
                label: multi ? "JPG · ZIP" : "JPG"
              },
              {
                value: "pdf",
                label: multi ? t("scan:mergePDF") : "PDF"
              }
            ]} />

          <button
            className="btn primary"
            disabled={disabled || !count || pending > 0}
            onClick={output.save}>
            <Download />

            {multi ? t("scan:exportAllPages", {
              value1: String(count)
            }) : t("scan:exportScan")}
          </button>
        </>
      )}>
      <FileArea
        multiple
        full={count >= queue.limit}
        disabled={disabled || !active}
        hint={t("scan:useOnePagePerPhotoAndCaptureAll")}
        onFiles={queue.add}
        paste={queue.paste}
        clear={() => {
          queue.clear();
          setView("扫描效果");
        }}>
        {count > 0 && (
          <ScanPreview
            scans={scans}
            view={view}
            switchView={setView}
            disabled={disabled} />
        )}
      </FileArea>

      <ImagePanel title={multi ? t("scan:pageDocumentEnhancement", {
        value1: String(queue.selected + 1)
      }) : t("scan:documentEnhancement")}>
        <ImageOptions disabled={disabled}>
          <ScanOptions
            scans={scans}
            preview={() => {
              setView("扫描效果");
            }} />

          {count > 0 && (
            <>
              <h2>
                {t("scan:pageOrder", {
                  value1: String(count)
                })}
              </h2>

              <ImageList
                queue={queue}
                preview />
            </>
          )}
        </ImageOptions>
      </ImagePanel>
    </ImageWorkspace>
  );
}
