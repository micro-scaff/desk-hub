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

      if (action === "pin") {
        await window.deskHub.pin.create(bytes, selection);
        setNotice("已钉在桌面，滚轮缩放，双击关闭");

        return;
      }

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

      // 编辑文字和使用输入法时让出快捷键。选色后焦点仍留在颜色控件，需保留 Esc 等操作。
      const input = event.target instanceof HTMLInputElement;

      if (!canvasRef.current?.offsetWidth || busy || event.isComposing || (input && event.target.type !== "color")
        || document.querySelector("dialog[open]")) {
        return;
      }

      const command = event.metaKey || event.ctrlKey;

      // 拖拽完成前选区尚未提交，不能把上一次的选区复制或钉到桌面。
      if (event.key !== "Escape" && canvasRef.current.closest("[data-dragging=\"true\"]")) {
        return;
      }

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
      } else if ((command && event.code === "KeyP") || event.key === "F3") {
        if (!event.repeat) {
          void output("pin");
        }
      } else if (command && event.code === "KeyS") {
        void output("save");
      } else if (event.key === "Enter" && !input && !(event.target instanceof HTMLButtonElement)) {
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
