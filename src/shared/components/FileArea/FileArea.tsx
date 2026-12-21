import {
  useRef,
  useState
} from "react";
import type {
  JSX,
  ReactNode
} from "react";

import {
  ArrowDownToLine,
  Ban
} from "lucide-react";

import FileDrop from "../FileDrop/FileDrop";
import FileActions from "./FileActions";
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

  const kind = documentType ? ` ${documentType}` : "图片";

  const blocked = disabled || Boolean(full);

  const single = documentType ? `拖入一份${kind}` : "拖入一张图片";

  const documents = documentType === "PDF" ? "拖入多份 PDF" : `拖入一份或多份${kind}`;

  const title = multiple ? (documentType ? documents : "拖入一张或多张图片") : single;

  const action = multiple ? "继续添加" : (documentType ? "更换文件" : "更换图片");

  const reason = full ? "已达上限，请先移除图片" : "暂时无法添加文件";

  const dragHint = children ? `松开以${action}` : `松开以导入${kind}`;

  function browse(): void {
    inputRef.current?.click();
  }

  function accept(files: FileList | null): void {
    if (!blocked && files?.length) {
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
        event.dataTransfer.dropEffect = blocked ? "none" : "copy";
        setDragging(true);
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
        disabled={blocked}
        accept={documentType ? formats[documentType] : "image/png,image/jpeg,image/webp"}
        onChange={event => {
          accept(event.target.files);
          event.target.value = "";
        }} />

      {children ? (
        <>
          {children}

          <FileActions
            action={action}
            isDocument={Boolean(documentType)}
            disabled={disabled}
            full={full}
            browse={browse}
            paste={paste}
            clear={clear} />
        </>
      ) : (
        <FileDrop
          primary
          documentType={documentType}
          title={title}
          hint={hint}
          disabled={blocked}
          browse={browse}
          paste={paste} />
      )}

      {dragging && (
        <div
          className={styles.overlay}
          role="status"
          data-blocked={blocked}>
          {blocked ? <Ban aria-hidden /> : <ArrowDownToLine aria-hidden />}
          {blocked ? reason : dragHint}
        </div>
      )}
    </div>
  );
}
