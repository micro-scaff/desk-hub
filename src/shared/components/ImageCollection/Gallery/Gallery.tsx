import type {
  ReactElement
} from "react";

import t from "@/i18";

import type useCollection from "../../../hooks/useCollection";
import FileArea from "../../FileArea/FileArea";
import CanvasPreview from "../../CanvasPreview/CanvasPreview";
import styles from "./Gallery.module.css";

interface IGalleryProps {
  queue: ReturnType<typeof useCollection>;
  canvas?: HTMLCanvasElement;
  disabled: boolean;
  busy: boolean;
  hint: string;
}

/**
 * 批量导入可多次追加，与单图工具的替换动作区分开。
 * @param props 多图导入与预览配置。
 * @param props.queue 图片队列及编辑操作。
 * @param props.canvas 可选的处理结果画布。
 * @param props.disabled 是否禁用导入操作。
 * @param props.busy 是否正在处理图片。
 * @param props.hint 导入区域的说明文案。
 * @returns 支持追加图片的列表与预览区。
 */
export default function Gallery({
  queue, canvas, disabled, busy, hint
}: IGalleryProps): ReactElement {
  const {
    items, limit, add, paste, clear, loading
  } = queue;

  return (
    <FileArea
      multiple
      full={items.length >= limit}
      disabled={loading || disabled}
      hint={hint}
      onFiles={add}
      paste={paste}
      clear={clear}>
      {items.length > 0 && (canvas ? (
        <CanvasPreview
          canvas={canvas}
          label={t("common:outputPreview")}
          transparent />
      ) : (
        <div
          className={styles.placeholder}
          role="status">
          {t((busy) ? "common:generatingPreview" : "common:adjustOutputSettings")}
        </div>
      ))}
    </FileArea>
  );
}
