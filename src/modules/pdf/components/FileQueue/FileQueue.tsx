import {
  useRef,
  useState
} from "react";
import type {
  JSX,
  ReactNode
} from "react";

import {
  Clipboard,
  FilePlus2,
  UploadCloud
} from "lucide-react";

import {
  useImagePaste
} from "@/shared/hooks/useImagePaste";

import type {
  usePdfJob
} from "../../hooks";
import type {
  TPdfMode
} from "../../types";
import FileRow from "../FileRow/FileRow";
import styles from "./FileQueue.module.css";

interface IQueueProps {
  mode: TPdfMode;
  active: boolean;
  job: ReturnType<typeof usePdfJob>;
  children?: ReactNode;
}

export default function FileQueue({
  active, mode, job, children
}: IQueueProps): JSX.Element {
  const {
    items, add, busy, update, setError
  } = job;

  const ref = useRef<HTMLInputElement>(null);

  const [
    dragging,
    setDragging
  ] = useState(false);

  const images = mode === "images-pdf";

  const multiple = images || mode === "pdf-merge";

  const {
    paste
  } = useImagePaste(active && images && !busy, ({
    blob, name
  }) => {
    void add([
      new File([
        blob
      ], name, {
        type: blob.type
      })
    ]);
  }, setError);

  function open(): void {
    ref.current?.click();
  }

  return (
    <div
      className={styles.panel}
      data-dragging={dragging}
      onDragOver={event => {
        event.preventDefault();
        setDragging(!busy);
      }}
      onDragLeave={event => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          setDragging(false);
        }
      }}
      onDrop={event => {
        event.preventDefault();
        setDragging(false);

        if (!busy && event.dataTransfer.files.length > 0) {
          void add([
            ...event.dataTransfer.files
          ]);
        }
      }}>
      <input
        type="file"
        ref={ref}
        hidden
        multiple={multiple}
        accept={images ? "image/png,image/jpeg,image/webp" : "application/pdf,.pdf"}
        onChange={event => {
          const {
            files
          } = event.target;

          if (files?.length) {
            void add([
              ...files
            ]);
          }

          event.target.value = "";
        }} />

      {items.length > 0 ? (
        <>
          <ol
            className={styles.list}
            data-multiple={multiple}>
            {items.map((item, index) => {
              return (
                <FileRow
                  key={item.id}
                  index={index}
                  images={images}
                  items={items}
                  busy={busy}
                  update={update} />
              );
            })}
          </ol>

          {children}
        </>
      ) : (
        <button
          className={styles.empty}
          disabled={busy}
          onClick={open}>
          <span>
            <UploadCloud
              size={32}
              strokeWidth={1.6} />
          </span>

          <strong>
            {images ? "点击选择或拖入图片" : "点击选择或拖入 PDF"}
          </strong>

          <small>
            {images ? "支持多选 PNG、JPG、WebP" : (multiple ? "至少添加两份 PDF，可调整顺序" : "一次处理一份 PDF，文件仅在本机读取")}
          </small>
        </button>
      )}

      <div className={styles.actions}>
        {items.length > 0 && (
          <button
            className="btn"
            disabled={busy}
            onClick={open}>
            <FilePlus2 />
            {multiple ? "继续添加" : "更换文件"}
          </button>
        )}

        {images && (
          <button
            className="btn"
            disabled={busy}
            onClick={paste}>
            <Clipboard />
            粘贴图片
          </button>
        )}

        {items.length > 1 && (
          <button
            className="btn"
            disabled={busy}
            onClick={() => {
              return update([]);
            }}>
            清空
          </button>
        )}
      </div>
    </div>
  );
}
