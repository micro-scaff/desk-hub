import {
  useRef,
  useState
} from "react";
import type {
  ReactNode
} from "react";

import {
  Clipboard,
  ImagePlus,
  UploadCloud
} from "lucide-react";

import {
  useImagePaste
} from "../../hooks/useImagePaste";
import type {
  IImageInput
} from "../../utils/image";
import css from "./ImportArea.module.css";

interface IImportAreaProps {
  active: boolean;
  onInput: (input: IImageInput) => void;
  onError: (message: string) => void;
  hint: string;
  children?: ReactNode;
}

export default function ImportArea({
  active, onInput, onError, hint, children
}: IImportAreaProps): React.JSX.Element {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [
    dragging,
    setDragging
  ] = useState(false);

  const {
    paste, cancel
  } = useImagePaste(active, onInput, onError);

  function accept(file: File): void {
    cancel();

    if (!file.type.startsWith("image/")) {
      return onError("请选择图片文件。");
    }

    onInput({
      blob: file,
      name: file.name
    });
  }

  return (
    <div
      className={css.importArea}
      data-dragging={dragging}
      onDragOver={event => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setDragging(false);
        }
      }}
      onDrop={event => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files.item(0);

        if (file) {
          accept(file);
        }
      }}>
      <input
        ref={fileInputRef}
        type="file"
        hidden
        accept="image/png,image/jpeg,image/webp"
        onChange={event => {
          const file = event.target.files?.item(0);

          if (file) {
            accept(file);
          }

          // 允许连续选择同一个文件，例如在原路径覆盖图片后重新导入。
          event.target.value = "";
        }} />

      {children || (
        <button
          className={css.drop}
          onClick={() => {
            return fileInputRef.current?.click();
          }}>
          <span>
            <UploadCloud
              size={32}
              strokeWidth={1.6} />
          </span>

          <strong>点击选择或拖入图片</strong>

          <small>
            {hint}
          </small>
        </button>
      )}

      <div className={css.actions}>
        {children && (
          <button
            className="btn"
            onClick={() => {
              return fileInputRef.current?.click();
            }}>
            <ImagePlus />
            更换图片
          </button>
        )}

        <button
          className="btn"
          onClick={paste}>
          <Clipboard />
          粘贴图片
        </button>
      </div>
    </div>
  );
}
