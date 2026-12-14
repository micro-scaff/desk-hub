import {
  useState,
  useEffect
} from "react";
import type {
  RefObject
} from "react";

import type {
  TOutput
} from "../types";
import type {
  IRect
} from "../utils/geometry";
import {
  cropImage
} from "../utils/drawing";

interface IActionOptions {
  overlay: boolean;
  setNotice: (message: string) => void;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  selection?: IRect;
  undo?: () => void;
  redo?: () => void;
  selectAll: () => void;
  onExtractText?: (image: Blob) => void;
}

interface IEditorActions {
  busy: boolean;
  output: (action: TOutput) => Promise<void>;
}

/** 统一处理快捷键和工具栏动作，导出期间阻止重复提交。 */
export default function useEditorActions({
  overlay, canvasRef, selection, undo, redo, selectAll, onExtractText, setNotice
}: IActionOptions): IEditorActions {
  const [
    busy,
    setBusy
  ] = useState(false);

  async function output(action: TOutput): Promise<void> {
    if (!selection || !canvasRef.current || busy) {
      return;
    }

    setBusy(true);

    try {
      const blob = await cropImage(canvasRef.current, selection);

      if (action === "extract") {
        await onExtractText?.(blob);

        return;
      }

      const bytes = new Uint8Array(await blob.arrayBuffer());

      if (action === "copy") {
        await window.deskHub.copyImage(bytes);
      } else if (!await window.deskHub.saveImage(bytes, "png")) {
        return;
      }

      if (overlay) {
        window.deskHub.capture.finish(bytes);
      } else {
        setNotice(action === "copy" ? "图片已复制" : "图片已保存");
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message.replace(/^.*Error: /, "") : "处理图片失败，请重试。");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    function keyDown(event: KeyboardEvent): void {

      // 隐藏页仍然挂载，正在输入标注或使用输入法时也应让出快捷键。
      if (!canvasRef.current?.offsetWidth || busy || event.target instanceof HTMLInputElement || event.isComposing) {
        return;
      }

      const command = event.metaKey || event.ctrlKey;

      if (overlay && event.key === "Escape") {
        window.deskHub.capture.cancel();
      } else if (command && event.code === "KeyZ") {
        if (event.shiftKey) {
          redo?.();
        } else {
          undo?.();
        }
      } else if (command && event.code === "KeyA") {
        selectAll();
      } else if (command && event.code === "KeyC") {
        void output("copy");
      } else if (command && event.code === "KeyS") {
        void output("save");
      } else if (event.key === "Enter" && !(event.target instanceof HTMLButtonElement)) {
        void output("copy");
      } else {
        return;
      }

      event.preventDefault();
    }

    window.addEventListener("keydown", keyDown);

    return () => {
      return window.removeEventListener("keydown", keyDown);
    };
  });

  return {
    busy,
    output
  };
}
