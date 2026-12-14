import {
  useRef,
  useState
} from "react";
import type {
  ReactElement
} from "react";

import {
  Clipboard,
  ImagePlus,
  UploadCloud
} from "lucide-react";

import {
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
  const fileRef = useRef<HTMLInputElement>(null);

  const [
    drag,
    setDrag
  ] = useState(false);

  const {
    items, limit, add, paste, clear, loading
  } = queue;

  const full = items.length >= limit;

  const locked = loading || disabled;

  function browse(): void {
    fileRef.current?.click();
  }

  return (
    <div
      className={styles.box}
      data-drag={drag}
      onDragOver={event => {
        event.preventDefault();
        setDrag(!locked && !full);
      }}
      onDragLeave={() => {
        setDrag(false);
      }}
      onDrop={event => {
        event.preventDefault();
        setDrag(false);

        if (!locked) {
          add([
            ...event.dataTransfer.files
          ]);
        }
      }}>
      <input
        hidden
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp"
        ref={fileRef}
        onChange={event => {
          add([
            ...(event.target.files ?? [])
          ]);
          event.target.value = "";
        }} />

      {items.length === 0 ? (
        <button
          className={styles.drop}
          type="button"
          disabled={locked}
          onClick={browse}>
          <span>
            <UploadCloud size={32} />
          </span>

          <strong>
            {loading ? "正在加载…" : "点击选择或拖入多张图片"}
          </strong>

          <small>
            {hint}
          </small>
        </button>
      ) : (canvas ? (
        <CanvasPreview
          canvas={canvas}
          label="成品预览"
          transparent />
      ) : (
        <div className={styles.placeholder}>
          {busy ? "正在生成预览…" : "请调整输出设置"}
        </div>
      ))}

      <div className={styles.bar}>
        {items.length > 0 && !full && (
          <button
            className="btn"
            disabled={locked}
            onClick={browse}>
            <ImagePlus />
            添加图片
          </button>
        )}

        {!full && (
          <button
            className="btn"
            onClick={paste}
            disabled={locked}>
            <Clipboard />
            粘贴图片
          </button>
        )}

        {items.length > 0 && (
          <button
            className="btn"
            onClick={clear}
            disabled={locked}>
            清空
          </button>
        )}
      </div>
    </div>
  );
}
