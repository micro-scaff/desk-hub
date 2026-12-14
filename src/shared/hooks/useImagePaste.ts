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

export function useImagePaste(
    active: boolean,
    onInput: (input: IImageInput) => void,
    onError: (message: string) => void
): IImagePaste {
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

  const onPaste = useEffectEvent((event: ClipboardEvent) => {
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
