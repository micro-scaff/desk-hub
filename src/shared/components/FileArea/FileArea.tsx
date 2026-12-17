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
  ImagePlus,
  Trash2
} from "lucide-react";

import FileDrop from "../FileDrop/FileDrop";
import styles from "./FileArea.module.css";

interface IAreaProps {
  pdf?: boolean;
  multiple?: boolean;
  disabled: boolean;
  full?: boolean;
  hint: string;
  onFiles: (files: File[]) => void;
  paste?: () => void;
  clear?: () => void;
  children?: ReactNode;
}

export default function FileArea({
  pdf, multiple, disabled, full, hint, onFiles, paste, clear, children
}: IAreaProps): JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);

  const [
    dragging,
    setDragging
  ] = useState(false);

  const kind = pdf ? " PDF " : "图片";

  const title = multiple ? (pdf ? "拖入多份 PDF" : "拖入一张或多张图片") : `将${kind}拖到这里`;

  const action = multiple ? "继续添加" : (pdf ? "更换文件" : "更换图片");

  function browse(): void {
    inputRef.current?.click();
  }

  function accept(files: FileList | null): void {
    if (!disabled && files?.length) {
      onFiles([
        ...files
      ]);
    }
  }

  return (
    <div
      className={styles.panel}
      data-filled={Boolean(children)}
      onDragOver={event => {
        if (!event.dataTransfer.types.includes("Files")) {
          return;
        }

        event.preventDefault();
        setDragging(!disabled && !full);
      }}
      onDragLeave={event => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          setDragging(false);
        }
      }}
      onDrop={event => {
        event.preventDefault();
        setDragging(false);
        accept(event.dataTransfer.files);
      }}>
      <input
        hidden
        type="file"
        ref={inputRef}
        multiple={multiple}
        disabled={disabled || full}
        accept={pdf ? "application/pdf,.pdf" : "image/png,image/jpeg,image/webp"}
        onChange={event => {
          accept(event.target.files);
          event.target.value = "";
        }} />

      {children ? (
        <>
          {children}

          <div className={styles.actions}>
            {!full && (
              <button
                className="btn"
                disabled={disabled}
                onClick={browse}>
                {pdf ? <FilePlus2 /> : <ImagePlus />}
                {action}
              </button>
            )}

            {paste && !full && (
              <button
                className="btn"
                disabled={disabled}
                onClick={paste}>
                <Clipboard />
                粘贴图片
              </button>
            )}

            {clear && (
              <button
                className="btn"
                disabled={disabled}
                onClick={clear}>
                <Trash2 />
                清空
              </button>
            )}
          </div>
        </>
      ) : (
        <FileDrop
          pdf={pdf}
          title={title}
          hint={hint}
          disabled={disabled}
          browse={browse}
          paste={paste} />
      )}

      {dragging && (
        <div className={styles.overlay}>
          {children ? `松开以${action}` : `松开以导入${pdf ? " PDF" : "图片"}`}
        </div>
      )}
    </div>
  );
}
