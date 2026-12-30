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

/**
 * 在工具处于前台时接收文件选择、拖放和粘贴输入。
 * @param props 图片导入配置。
 * @param props.active 当前工具是否处于前台。
 * @param props.onInput 接收图片数据的回调。
 * @param props.onError 展示导入失败原因的回调。
 * @param props.hint 导入方式提示。
 * @param props.children 导入区内的附加内容。
 * @returns 图片导入区域。
 */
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
