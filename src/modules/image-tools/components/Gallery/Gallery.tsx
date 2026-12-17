import type {
  ReactElement
} from "react";

import {
  FileArea,
  CanvasPreview
} from "@/shared/components";

import type {
  useCollection
} from "../../hooks";
import styles from "./Gallery.module.css";

interface IGalleryProps {
  queue: ReturnType<typeof useCollection>;
  canvas?: HTMLCanvasElement;
  disabled: boolean;
  busy: boolean;
  hint: string;
}

/** 批量导入可多次追加，与单图工具的替换动作区分开。 */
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
          label="成品预览"
          transparent />
      ) : (
        <div
          className={styles.placeholder}
          role="status">
          {busy ? "正在生成预览…" : "请调整输出设置"}
        </div>
      ))}
    </FileArea>
  );
}
