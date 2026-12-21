import type {
  ComponentProps,
  ReactElement,
  ReactNode
} from "react";

import {
  Download
} from "lucide-react";

import type useComposition from "../../hooks/useComposition";
import ImageWorkspace from "../ImageWorkspace/ImageWorkspace";
import ImagePanel from "../ImagePanel/ImagePanel";
import ImageOptions from "../ImageOptions/ImageOptions";
import ImageList from "../ImageList/ImageList";
import Gallery from "./Gallery/Gallery";

interface IProps {
  job: ReturnType<typeof useComposition>;
  title: string;
  panel: string;
  format: string;
  ready: boolean;
  hint?: string;
  empty?: string;
  list?: Omit<ComponentProps<typeof ImageList>, "queue">;
  children: ReactNode;
}

export default function ImageCollection({
  job, title, panel, format, ready, hint, empty, list, children
}: IProps): ReactElement {
  const {
    queue, result, output
  } = job;

  const {
    items
  } = queue;

  const {
    canvas
  } = result;

  const disabled = queue.loading || output.saving;

  const detail = canvas ? `${canvas.width} × ${canvas.height} px` : "";

  return (
    <ImageWorkspace
      title={title}
      sidebar
      error={queue.error || result.error || output.error}
      status={(
        <span role="status">
          {queue.loading ? "正在添加…" : (output.saved ? "已保存" : detail)}
        </span>
      )}
      action={(
        <button
          className="btn primary"
          disabled={!canvas || !ready || disabled}
          onClick={output.save}>
          <Download />
          {output.saving ? "正在导出…" : `导出 ${format}`}
        </button>
      )}>
      <Gallery
        queue={queue}
        canvas={canvas}
        disabled={disabled}
        hint={hint ?? "可多次添加 PNG、JPG 或 WebP 图片"}
        busy={result.busy} />

      <ImagePanel title={panel}>
        <ImageOptions disabled={disabled}>
          {children}

          <h2>
            {`图片列表 · ${items.length}`}
          </h2>

          {items.length > 0 ? (
            <ImageList
              queue={queue}
              {...list} />
          ) : (
            <p>
              {empty ?? "添加后可在这里调整顺序"}
            </p>
          )}
        </ImageOptions>
      </ImagePanel>
    </ImageWorkspace>
  );
}
