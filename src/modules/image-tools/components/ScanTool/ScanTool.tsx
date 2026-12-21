import {
  useState
} from "react";
import type {
  ReactElement
} from "react";

import {
  Download
} from "lucide-react";

import {
  FileArea,
  ImagePanel,
  ImageWorkspace,
  Segments
} from "@/shared/components";

import useScanQueue from "../../hooks/useScanQueue";
import useScanExport from "../../hooks/useScanExport";
import type {
  ITool,
  TScanView
} from "../../types";
import ImageList from "../ImageList/ImageList";
import ScanOptions from "../ScanOptions/ScanOptions";
import ScanPreview from "../ScanPreview/ScanPreview";
import styles from "../../image-tools.module.css";

export default function ScanTool({
  active
}: ITool): ReactElement {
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
      title="逐页检查未能确定边缘的照片"
      onClick={() => {
        const target = missed.find(item => {
          return items.indexOf(item) > queue.selected;
        }) ?? missed[0];

        queue.select(items.indexOf(target));
        setView("裁剪");
      }}>
      {`${missed.length} 页保留整图 · 检查边缘`}
    </button>
  ));

  return (
    <ImageWorkspace
      title="扫描件优化"
      sidebar
      error={queue.error || output.error}
      status={(
        <span role="status">
          {output.progress || (loading ? "正在添加…" : (output.saved ? "已保存" : summary))}
        </span>
      )}
      action={output.progress ? (
        <button
          className="btn"
          onClick={output.cancel}>
          取消导出
        </button>
      ) : (
        <>
          <Segments
            label="导出格式"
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
                label: multi ? "合并 PDF" : "PDF"
              }
            ]} />

          <button
            className="btn primary"
            disabled={disabled || !count || pending > 0}
            onClick={output.save}>
            <Download />
            {multi ? `导出全部 ${count} 页` : "导出扫描件"}
          </button>
        </>
      )}>
      <FileArea
        multiple
        full={count >= queue.limit}
        disabled={disabled || !active}
        hint="每张照片放一页纸，尽量拍全四角。多张可合并为 PDF。"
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

      <ImagePanel title={multi ? `第 ${queue.selected + 1} 页 · 文稿增强` : "文稿增强"}>
        <fieldset
          className={styles.group}
          disabled={disabled}>
          <ScanOptions
            scans={scans}
            preview={() => {
              setView("扫描效果");
            }} />

          {count > 0 && (
            <>
              <h2>
                {`页面顺序 · ${count}`}
              </h2>

              <ImageList
                queue={queue}
                cards={false}
                preview />
            </>
          )}
        </fieldset>
      </ImagePanel>
    </ImageWorkspace>
  );
}
