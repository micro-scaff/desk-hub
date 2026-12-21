import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  RefObject
} from "react";

import {
  canvasBytes,
  describeError
} from "@/shared/utils/image";

type TAction = "apply" | "cancel" | "copy" | "save" | "left" | "right";

interface IOptions {
  canvas: RefObject<HTMLCanvasElement | null>;
  revision: number;
  changed: boolean;
  pending: boolean;
  undo?: () => void;
  redo?: () => void;
  close: () => void;
  notice: (text: string) => void;
}

/** 复制、保存只读当前画布。完成和旋转先将原分辨率标注记入贴图撤销历史。 */
export default function usePinEditor({
  canvas, revision, changed, pending, undo, redo, close, notice
}: IOptions): {
  busy: boolean;
  perform: (action: TAction) => Promise<void>;
} {
  const [
    busy,
    setBusy
  ] = useState(false);

  const lockRef = useRef(false);

  async function perform(action: TAction): Promise<void> {
    const target = canvas.current;

    if (!target || lockRef.current) {
      return;
    }

    if (action !== "cancel" && pending) {
      notice("请双击或按 Enter 完成折线");

      return;
    }

    if (target.closest("[data-dragging=\"true\"]")) {
      return;
    }

    lockRef.current = true;
    setBusy(true);
    const {
      pin, copyImage, saveImage
    } = window.deskHub;

    try {
      if (action === "copy") {
        await copyImage(await canvasBytes(target));
        notice("已复制带标注的图片");

        return;
      }

      if (action === "save") {
        if (await saveImage(await canvasBytes(target), "png")) {
          notice("图片已保存");
        }

        return;
      }

      if (changed && action !== "cancel") {
        await pin.change({
          kind: "annotate",
          revision,
          png: await canvasBytes(target)
        });
      }

      await pin.workspace(false);
      close();

      if (action === "left" || action === "right") {
        await pin.change({
          kind: action
        });
      }
    } catch (error) {
      notice(describeError(error));
    } finally {
      lockRef.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    function key(event: KeyboardEvent): void {
      if (
        event.defaultPrevented || event.isComposing || document.querySelector("dialog[open], [data-floating-panel]") ||
        (event.target instanceof Element && event.target.closest("input,textarea,select"))
      ) {
        return;
      }

      const cmd = event.ctrlKey || event.metaKey;

      if (cmd && event.code === "KeyZ") {
        event.preventDefault();

        if (!lockRef.current) {
          const step = event.shiftKey ? redo : undo;

          step?.();
        }

        return;
      }

      let action: TAction | undefined;

      if (cmd && event.code === "KeyC") {
        action = "copy";
      } else if (cmd && event.code === "KeyS") {
        action = "save";
      } else if (!cmd && event.code === "KeyR") {
        action = event.shiftKey ? "left" : "right";
      } else if (event.key === "Escape") {
        action = "cancel";
      } else if (event.key === "Enter" && !(event.target instanceof HTMLButtonElement)) {
        action = "apply";
      }

      if (action) {
        event.preventDefault();

        if (!event.repeat) {
          void perform(action);
        }
      }
    }

    window.addEventListener("keydown", key);

    return () => {
      window.removeEventListener("keydown", key);
    };
  });

  return {
    busy,
    perform
  };
}
