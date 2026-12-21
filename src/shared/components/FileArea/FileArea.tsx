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

const formats = {
  PDF: "application/pdf,.pdf",
  Word: ".doc,.docx",
  PPT: ".ppt,.pptx"
};

interface IAreaProps {
  documentType?: keyof typeof formats;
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
  documentType, multiple, disabled, full, hint, onFiles, paste, clear, children
}: IAreaProps): JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);

  const [
    dragging,
    setDragging
  ] = useState(false);

  const kind = documentType ? ` ${documentType} ` : "图片";

  const documents = documentType === "PDF" ? "拖入多份 PDF" : `拖入一份或多份 ${documentType}`;

  const title = multiple ? (documentType ? documents : "拖入一张或多张图片") : `将${kind}拖到这里`;

  const action = multiple ? "继续添加" : (documentType ? "更换文件" : "更换图片");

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
        accept={documentType ? formats[documentType] : "image/png,image/jpeg,image/webp"}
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
                {documentType ? <FilePlus2 /> : <ImagePlus />}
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
          documentType={documentType}
          title={title}
          hint={hint}
          disabled={disabled}
          browse={browse}
          paste={paste} />
      )}

      {dragging && (
        <div className={styles.overlay}>
          {children ? `松开以${action}` : `松开以导入${kind}`}
        </div>
      )}
    </div>
  );
}
