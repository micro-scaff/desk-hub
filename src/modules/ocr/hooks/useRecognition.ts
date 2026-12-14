import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";

import {
  canvasBytes,
  decodeImage,
  describeError
} from "@/shared/utils/image";
import type {
  IImageInput
} from "@/shared/utils/image";

interface IRecognition {
  input?: IImageInput;
  text: string;
  error: string;
  busy: boolean;
  copied: boolean;
  selectImage: (image: IImageInput) => void;
  editText: (value: string) => void;
  setError: (message: string) => void;
  copy: () => Promise<void>;
}

export function useRecognition(incoming?: IImageInput): IRecognition {
  const [
    input,
    setInput
  ] = useState(incoming);

  const [
    text,
    setText
  ] = useState("");

  const [
    error,
    setError
  ] = useState("");

  const [
    busy,
    setBusy
  ] = useState(Boolean(incoming));

  const [
    copied,
    setCopied
  ] = useState(false);

  const copyTimeoutRef = useRef<number>(undefined);

  const copyRequestRef = useRef(0);

  // 切换图片或编辑文字后，即使旧的剪贴板请求完成，也应忽略它的成功提示。
  function cancelCopy(): void {
    copyRequestRef.current++;
    window.clearTimeout(copyTimeoutRef.current);
  }

  function editText(value: string): void {
    cancelCopy();
    setText(value);
    setError("");
    setCopied(false);
  }

  function selectImage(next: IImageInput): void {
    setInput(next);
    setBusy(true);
    editText("");
  }

  useLayoutEffect(() => {
    return cancelCopy;
  }, []);

  useEffect(() => {
    if (!input) {
      return;
    }

    // 已发往子进程的识别任务可能稍后才完成。只允许当前图片的请求更新界面。
    let current = true;

    async function recognize(blob: Blob): Promise<void> {
      try {
        const image = await decodeImage(blob);

        const bytes = await canvasBytes(image);

        if (!current) {
          return;
        }

        const result = await window.deskHub.recognize(bytes);

        if (current) {
          setText(result);

          if (!result.trim()) {
            setError("没有检测到文字，请尝试更清晰的图片。");
          }
        }
      } catch (error) {
        if (current) {
          setError(describeError(error));
        }
      } finally {
        if (current) {
          setBusy(false);
        }
      }
    }

    void recognize(input.blob);

    return () => {
      current = false;
    };
  }, [
    input
  ]);

  async function copy(): Promise<void> {

    // 重试时清除上一次的提示，避免同时显示复制成功与失败。
    cancelCopy();
    const request = copyRequestRef.current;

    setCopied(false);
    setError("");

    try {
      await window.deskHub.copyText(text);

      if (request !== copyRequestRef.current) {
        return;
      }

      setCopied(true);
      copyTimeoutRef.current = window.setTimeout(() => {
        return setCopied(false);
      }, 1800);
    } catch (error) {
      if (request === copyRequestRef.current) {
        setError(describeError(error));
      }
    }
  }

  return {
    input,
    text,
    error,
    busy,
    copied,
    selectImage,
    editText,
    setError,
    copy
  };
}
