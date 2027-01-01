/**
 * 从贴图标注画布执行复制、保存、旋转和退出操作。
 */
import {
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
  close: () => void;
  notice: (text: string) => void;
}

/**
 * 复制和保存只读取当前画布，完成或旋转前将标注写入贴图撤销历史。
 * @param props 当前标注状态与编辑回调。
 * @param props.canvas 原分辨率标注画布的引用。
 * @param props.revision 本次编辑对应的贴图版本。
 * @param props.changed 是否有需要提交的标注改动。
 * @param props.pending 是否还有未结束的折线。
 * @param props.close 退出当前编辑模式。
 * @param props.notice 显示操作结果或错误提示。
 * @returns 命令执行状态和编辑动作处理函数。
 */
export default function usePinEditor({
  canvas, revision, changed, pending, close, notice
}: IOptions): {
  busy: boolean;
  perform: (action: TAction) => Promise<void>;
} {
  const [
    busy,
    setBusy
  ] = useState(false);

  const lockRef = useRef(false);

  /**
   * 在当前标注版本上执行操作，避免并发写入贴图。
   * @param action 用户点击的标注工具栏命令。
   * @returns 操作及结果提示完成的信号。
   */
  async function perform(action: TAction): Promise<void> {
    const target = canvas.current;

    if (!target || lockRef.current) {
      return;
    }

    if (action !== "cancel" && pending) {
      notice("请双击完成折线");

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

  return {
    busy,
    perform
  };
}
