import {
  useLayoutEffect,
  useRef,
  useState
} from "react";

import {
  useImagePaste
} from "@/shared/hooks/useImagePaste";
import describeError from "@/shared/utils/image/describeError";
import validateSource from "@/shared/utils/image/validateSource";
import type {
  TAnnotation
} from "@/shared/capture/utils/drawing";
import checkImage from "@/shared/capture/hooks/checkImage";

import type IScreenshotSource from "../types/IScreenshotSource";
import type ICaptureOptions from "../types/ICaptureOptions";

/**
 * 换图、清理画板或离开编辑器时释放临时图片地址。
 * @param slot 保存当前图片地址的引用，释放后清空地址。
 * @param slot.url 当前图片的临时地址。
 * @returns {void} 无返回值。
 */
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

/**
 * 统一处理截图、粘贴和文件导入，只有新图解码成功后才替换底图和标注。
 * @param active 截图页是否接收粘贴等前台操作。
 * @returns 当前图片、初始标注、载入状态及工作区操作。
 */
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
