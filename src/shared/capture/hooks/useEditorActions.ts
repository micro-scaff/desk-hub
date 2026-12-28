import {
  useState,
  useEffect,
  useRef
} from "react";
import type {
  RefObject
} from "react";

import {
  describeError
} from "@/shared/utils/image";

import type {
  TOutput
} from "../types";
import type {
  IRect
} from "../utils/geometry";
import type {
  TAnnotation
} from "../utils/drawing";
import performOutput from "../utils/output/performOutput";
import frameStyle from "../utils/output/frameStyle";

interface IActionOptions {
  image?: CanvasImageSource;
  pending?: boolean;
  marks: TAnnotation[];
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
  styleOptions: {
    style: typeof frameStyle;
    change: (value: typeof frameStyle) => void;
    busy: boolean;
  };
  busy: boolean;
  output: (action: TOutput) => Promise<void>;
}

/** 统一处理快捷键和工具栏动作，导出期间阻止重复提交。 */
export default function useEditorActions({
  image,
  marks,
  pending,
  overlay,
  canvasRef,
  selection,
  undo,
  redo,
  selectAll,
  onExtractText,
  setNotice
}: IActionOptions): IEditorActions {
  const [
    busy,
    setBusy
  ] = useState(false);

  const outputPendingRef = useRef(false);

  const [
    style,
    setStyle
  ] = useState(frameStyle);

  async function output(action: TOutput): Promise<void> {
    if (!selection || !canvasRef.current || outputPendingRef.current) {
      return;
    }

    if (pending) {
      setNotice("请按 Enter 完成折线，或按 Esc 取消。");

      return;
    }

    outputPendingRef.current = true;
    setBusy(true);

    try {
      const message = await performOutput(action, {
        canvas: canvasRef.current,
        image,
        selection,
        style,
        overlay,
        marks,
        onExtractText
      });

      if (message) {
        setNotice(message);
      }
    } catch (error) {
      setNotice(describeError(error));
    } finally {
      outputPendingRef.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    function keyDown(event: KeyboardEvent): void {

      // 输入和浮层操作优先。关闭选色板后，Esc 仍可交回截图工具。
      if (
        event.defaultPrevented ||
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement ||
        !canvasRef.current?.offsetWidth ||
        busy ||
        event.isComposing ||
        document.querySelector("dialog[open], [data-floating-panel]")
      ) {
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
        if (!event.repeat) {
          void output(event.shiftKey ? "quick" : "save");
        }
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
    styleOptions: {
      style,
      change: setStyle,
      busy
    },
    output
  };
}
