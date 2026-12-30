import {
  useEffectEvent,
  useLayoutEffect,
  useRef
} from "react";

import {
  describeError
} from "../utils/image";
import type {
  IImageInput
} from "../utils/image";

interface IImagePaste {
  paste: () => Promise<void>;
  cancel: () => void;
}

/**
 * 在工具处于前台时接收剪贴板图片，忽略已失效的异步读取结果。
 * @param active 当前工具是否接收粘贴。
 * @param onInput 接收图片输入的回调。
 * @param onError 展示剪贴板读取错误的回调。
 * @returns 主动粘贴和取消当前读取的操作。
 */
export function useImagePaste(
    active: boolean,
    onInput: (input: IImageInput) => void,
    onError: (message: string) => void
): IImagePaste {

  // 切换页面或选择本地文件后，忽略此前尚未返回的剪贴板数据。
  const requestRef = useRef(0);

  function cancel(): void {
    requestRef.current++;
  }

  async function paste(): Promise<void> {
    if (!active) {
      return;
    }

    const request = ++requestRef.current;

    try {
      const bytes = await window.deskHub.pasteImage();

      if (request !== requestRef.current) {
        return;
      }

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
      if (request === requestRef.current) {
        onError(describeError(error));
      }
    }
  }

  // 仅接管图片粘贴，保留文字输入框的原生粘贴行为。
  const onPaste = useEffectEvent((event: ClipboardEvent) => {
    const editing = event.target instanceof HTMLElement && event.target.matches("input[type=search], input[type=text], textarea, [contenteditable=true]");

    if (event.defaultPrevented || editing || document.querySelector("dialog[open]")) {
      return;
    }

    const image = event.clipboardData?.files.item(0);

    if (image?.type.startsWith("image/")) {
      event.preventDefault();
      cancel();
      onInput({
        blob: image,
        name: "剪贴板.png"
      });
    }
  });

  useLayoutEffect(() => {
    if (!active) {
      return;
    }

    window.addEventListener("paste", onPaste);

    return () => {
      cancel();
      window.removeEventListener("paste", onPaste);
    };
  }, [
    active
  ]);

  return {
    paste,
    cancel
  };
}
