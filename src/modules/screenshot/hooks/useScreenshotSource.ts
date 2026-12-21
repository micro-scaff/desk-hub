import {
  useLayoutEffect,
  useRef,
  useState
} from "react";

import {
  useImagePaste
} from "@/shared/hooks/useImagePaste";
import {
  describeError
} from "@/shared/utils/image";
import {
  validateSource
} from "@/shared/capture/utils/drawing";
import type {
  TAnnotation
} from "@/shared/capture/utils/drawing";
import checkImage from "@/shared/capture/hooks/checkImage";

import type ICaptureOptions from "../types/ICaptureOptions";

interface IScreenshotSource {
  source?: string;
  initialMarks?: TAnnotation[];
  captureState: "idle" | "locked" | "busy";
  errorMessage: string;
  load: (input: Blob | "capture", options?: ICaptureOptions, initialMarks?: TAnnotation[]) => Promise<void>;
  paste: () => void;
  clearBoard: () => void;
  dismissError: () => void;
}

/** 换图、清理画板或离开编辑器时释放临时图片地址。 */
function releaseImage(slot: { url: string }): void {
  if (!slot.url) {
    return;
  }

  URL.revokeObjectURL(slot.url);
  slot.url = "";
}

async function capture(options?: ICaptureOptions): Promise<Blob | undefined> {
  const png = await window.deskHub.capture.start(options);

  if (png) {
    return new Blob([
      new Uint8Array(png)
    ], {
      type: "image/png"
    });
  }
}

/** 多种输入共用一个编辑器。只有新图解码成功后，才替换旧图并重置标注历史。 */
export default function useScreenshotSource(active: boolean): IScreenshotSource {
  const [
    source,
    setSource
  ] = useState<string>();

  const [
    initialMarks,
    setInitialMarks
  ] = useState<TAnnotation[]>();

  const [
    captureState,
    setCaptureState
  ] = useState<IScreenshotSource["captureState"]>("idle");

  const [
    errorMessage,
    setErrorMessage
  ] = useState("");

  const sourceRef = useRef({
    revision: 0,
    url: ""
  });

  const {
    paste, cancel
  } = useImagePaste(
      active && captureState === "idle",
      input => {
        void load(input.blob);
      },
      message => {
        if (!document.querySelector("dialog[open]")) {
          setErrorMessage(message);
        }
      }
  );

  useLayoutEffect(() => {
    const slot = sourceRef.current;

    return () => {
      slot.revision++;
      releaseImage(slot);
    };
  }, []);

  function blocked(): boolean {
    return !active || captureState !== "idle" || Boolean(document.querySelector("dialog[open]"));
  }

  function clearBoard(): void {
    if (blocked()) {
      return;
    }

    // 同时取消剪贴板读取和正在解码的图片，防止清理后旧图再次出现。
    cancel();
    const slot = sourceRef.current;

    slot.revision++;
    releaseImage(slot);
    setSource(undefined);
    setInitialMarks(undefined);
    setErrorMessage("");
  }

  async function load(input: Blob | "capture", options?: ICaptureOptions, marks?: TAnnotation[]): Promise<void> {
    if (blocked()) {
      return;
    }

    cancel();
    const slot = sourceRef.current;

    const request = ++slot.revision;

    setErrorMessage("");

    // 即时截图只锁定交互，保留主窗按钮原貌。延时截图保留取消按钮。
    if (input === "capture") {
      setCaptureState(options?.delay ? "busy" : "locked");
    }

    let url: string | undefined;

    try {
      const image = input === "capture" ? await capture(options) : input;

      if (!image || request !== slot.revision) {
        return;
      }

      validateSource(image);
      url = URL.createObjectURL(image);
      await checkImage(url);

      // 导入期间可能再次换图或打开水印弹窗，迟到的结果不能覆盖当前编辑内容。
      if (request !== slot.revision || document.querySelector("dialog[open]")) {
        return;
      }

      releaseImage(slot);
      slot.url = url;
      setSource(url);
      setInitialMarks(marks);
    } catch (error) {
      if (request === slot.revision) {
        setErrorMessage(describeError(error));
      }
    } finally {
      if (url && url !== slot.url) {
        URL.revokeObjectURL(url);
      }

      if (request === slot.revision) {
        setCaptureState("idle");
      }
    }
  }

  return {
    source,
    initialMarks,
    captureState,
    errorMessage,
    dismissError: () => {
      setErrorMessage("");
    },
    load,
    clearBoard,
    paste: () => {
      if (blocked()) {
        return;
      }

      sourceRef.current.revision++;
      setErrorMessage("");
      void paste();
    }
  };
}
