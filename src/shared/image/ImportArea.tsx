import {
  useEffect,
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
  describeError
} from "./input";
import type {
  IImageInput
} from "./input";
import css from "./Image.module.css";

interface IImportAreaProps {
  active: boolean;
  onInput: (input: IImageInput) => void;
  onError: (message: string) => void;
  hint: string;
  children?: ReactNode;
}

export function ImportArea({
  active, onInput, onError, hint, children
}: IImportAreaProps): React.JSX.Element {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [
    dragging,
    setDragging
  ] = useState(false);

  function accept(file: File): void {
    if (!file.type.startsWith("image/")) {
      return onError("请选择图片文件。");
    }

    onInput({
      blob: file,
      name: file.name
    });
  }

  async function paste(): Promise<void> {
    try {
      const bytes = await window.deskHub.pasteImage();

      if (!bytes) {
        return onError("剪贴板中没有图片。");
      }

      onInput({
        blob: new Blob([
          new Uint8Array(bytes)
        ], {
          type: "image/png"
        }),
        name: "剪贴板.png"
      });
    } catch (error) {
      onError(describeError(error));
    }
  }

  useEffect(() => {
    if (!active) {
      return;
    }

    function onPaste(event: ClipboardEvent): void {
      const image = event.clipboardData?.files.item(0);

      if (image?.type.startsWith("image/")) {
        event.preventDefault();
        onInput({
          blob: image,
          name: "剪贴板.png"
        });
      }
    }

    window.addEventListener("paste", onPaste);

    return () => {
      return window.removeEventListener("paste", onPaste);
    };
  }, [
    active,
    onInput
  ]);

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
