import type {
  ComponentProps,
  ReactElement,
  ReactNode
} from "react";

import {
  Download
} from "lucide-react";

import t from "@/i18";

import type useComposition from "../../hooks/useComposition";
import ImageWorkspace from "../ImageWorkspace/ImageWorkspace";
import ImagePanel from "../ImagePanel/ImagePanel";
import ImageOptions from "../ImageOptions/ImageOptions";
import ImageList from "../ImageList/ImageList";
import RotateAll from "../ImageRotation/RotateAll";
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

/**
 * 在同一页面预览多张图片并调整处理参数和导出顺序。
 * @param props 图片队列、预览、输出格式与可选的自定义面板。
 * @returns 图片集合工作区。
 */
export default function ImageCollection(props: IProps): ReactElement {
  const {
    job, title, panel, format, ready, hint, empty, list, children
  } = props;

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
          {queue.loading ? t("common:adding") : (output.saved ? t("common:saved") : detail)}
        </span>
      )}
      action={(
        <button
          className="btn primary"
          disabled={!canvas || !ready || disabled}
          onClick={output.save}>
          <Download />

          {output.saving ? t("common:exporting") : t("common:export2", {
            value1: String(format)
          })}
        </button>
      )}>
      <Gallery
        queue={queue}
        canvas={canvas}
        disabled={disabled}
        hint={hint ?? t("common:addMultipleImageFiles")}
        busy={result.busy} />

      <ImagePanel title={panel}>
        <ImageOptions disabled={disabled}>
          {children}

          <h2>
            {t("common:imageList", {
              value1: String(items.length)
            })}
          </h2>

          {items.length > 0 && (
            <RotateAll
              items={items}
              disabled={disabled}
              onRotate={queue.rotate} />
          )}

          {items.length > 0 ? (
            <ImageList
              queue={queue}
              rotatable
              {...list} />
          ) : (
            <p>
              {empty ?? t("common:reorderAfterAdding")}
            </p>
          )}
        </ImageOptions>
      </ImagePanel>
    </ImageWorkspace>
  );
}
