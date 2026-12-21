import type {
  ReactNode
} from "react";

import {
  useImagePaste
} from "../../hooks/useImagePaste";
import type {
  IImageInput
} from "../../utils/image";
import FileArea from "../FileArea/FileArea";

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
  const {
    paste, cancel
  } = useImagePaste(active, onInput, onError);

  function accept(files: File[]): void {
    cancel();

    if (files.length !== 1) {
      return onError("一次只能处理一张图片，请重新选择。");
    }

    const [
      file
    ] = files;

    if (!file.type.startsWith("image/")) {
      return onError("请选择图片文件。");
    }

    onInput({
      blob: file,
      name: file.name
    });
  }

  return (
    <FileArea
      disabled={!active}
      onFiles={accept}
      hint={hint}
      paste={paste}>
      {children}
    </FileArea>
  );
}
