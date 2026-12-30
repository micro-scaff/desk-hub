import {
  useCallback,
  useState
} from "react";

import t from "@/i18";
import {
  ImageCollection
} from "@/shared/components";
import useComposition from "@/shared/hooks/useComposition";
import {
  canvasBytes
} from "@/shared/utils/image";
import type {
  IAsset
} from "@/shared/utils/image";
import type {
  IWatermark
} from "@/shared/utils/watermark";

import BatchOptions from "./components/BatchOptions/BatchOptions";
import archiveImages from "./utils/archiveImages";
import markImage from "./utils/markImage";

/**
 * 预览单张图片的水印效果，并将同一套设置应用到整批图片。
 * @param props 批量水印工具的页面状态。
 * @param props.active 当前页面是否允许接收图片和编辑水印。
 * @returns 带图片队列、单图保存和多图打包功能的工作区。
 */
export default function BatchWatermark({
  active
}: { active: boolean }): React.JSX.Element {
  const [
    editing,
    setEditing
  ] = useState(false);

  const [
    mark,
    setMark
  ] = useState<IWatermark>();

  // 预览仅解码选中图片。进入编辑弹窗时恢复原图，避免重复落印。
  const render = useCallback((items: IAsset[], _signal: AbortSignal, selected: number) => {
    return markImage(items[selected], editing ? undefined : mark);
  }, [
    editing,
    mark
  ]);

  const write = useCallback(async (canvas: HTMLCanvasElement, items: IAsset[]) => {
    if (!mark) {
      return false;
    }

    if (items.length > 1) {
      return window.deskHub.saveFile(await archiveImages(items, mark), "水印图片.zip");
    }

    return window.deskHub.saveFile(await canvasBytes(canvas), "水印图片.png");
  }, [
    mark
  ]);

  const job = useComposition({
    active: active && !editing,
    limit: 100,
    render,
    write
  });

  return (
    <ImageCollection
      job={job}
      title={t("tools:batch-watermark")}
      panel={t("batch-watermark:unifiedWatermark")}
      format={job.queue.items.length > 1 ? "ZIP" : "PNG"}
      ready={Boolean(mark) && !editing}
      list={{
        preview: true
      }}>
      <BatchOptions
        active={active}
        canvas={job.result.canvas}
        mark={mark}
        editing={editing}
        open={() => {
          setEditing(true);
        }}
        close={next => {
          if (next) {
            setMark(next);
          }

          setEditing(false);
        }} />
    </ImageCollection>
  );
}
