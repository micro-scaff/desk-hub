/**
 * 统一管理截图输出状态，防止保存、刷新和关闭重复提交。
 */
import {
  useState
} from "react";
import type {
  RefObject
} from "react";

import t from "@/i18";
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
import useCaptureOutput from "./useCaptureOutput";
import frameStyle from "../utils/output/frameStyle";

interface IActionOptions {
  image?: CanvasImageSource;
  pending?: boolean;
  marks: TAnnotation[];
  overlay: boolean;
  setNotice: (message: string) => void;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  selection?: IRect;
  onExtractText?: (image: Blob) => void;
}

interface IEditorActions {
  styleOptions: {
    style: typeof frameStyle;
    change: (value: typeof frameStyle) => void;
    busy: boolean;
    failedBackup: boolean;
    dismissBackup: () => void;
  };
  busy: boolean;
  output: (action: TOutput) => Promise<void>;
}

/**
 * 处理工具栏动作和浮层备份，导出期间阻止重复提交。
 * @param options 编辑器画布、选区和编辑操作。
 * @returns 输出命令、忙碌状态和工具栏选项。
 */
export default function useEditorActions(options: IActionOptions): IEditorActions {
  const {
    image, marks, pending, overlay, canvasRef, selection, onExtractText, setNotice
  } = options;

  const [
    busy,
    setBusy
  ] = useState(false);

  const [
    failedBackup,
    setFailedBackup
  ] = useState(false);

  const outputPendingRef = useCaptureOutput(overlay, selection, output);

  const [
    style,
    setStyle
  ] = useState(frameStyle);

  /**
   * 在有效选区上执行输出，无选区关闭时由主进程协调其他屏幕的备份。
   * @param action 截图输出或关闭操作。
   * @returns 等待本次操作完成的信号。
   */
  async function output(action: TOutput): Promise<void> {
    if (action === "backup" && overlay && !selection && !outputPendingRef.current) {
      window.deskHub.capture.closeEmpty();

      return;
    }

    if (!selection || !canvasRef.current || outputPendingRef.current || canvasRef.current.closest("[data-dragging=\"true\"]")) {
      return;
    }

    if (pending) {
      setNotice(t("common:finishPolyline"));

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
      if (action === "backup") {
        setFailedBackup(true);
      } else {
        setNotice(describeError(error));
      }
    } finally {
      outputPendingRef.current = false;
      setBusy(false);
    }
  }

  return {
    busy,
    styleOptions: {
      style,
      change: setStyle,
      failedBackup,
      dismissBackup: () => {
        setFailedBackup(false);
      },
      busy
    },
    output
  };
}
