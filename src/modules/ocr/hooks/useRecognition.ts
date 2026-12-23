import {
  useEffect,
  useRef,
  useState
} from "react";

import nextTurns from "@/shared/utils/image/nextTurns";
import {
  canvasBytes,
  decodeImage,
  describeError
} from "@/shared/utils/image";
import type {
  IImageInput
} from "@/shared/utils/image";

import useOcrClipboard from "./useOcrClipboard";

interface IRecognition {
  input?: IImageInput;
  text: string;
  error: string;
  busy: boolean;
  copied: boolean;
  edited: boolean;
  rotate: (step: number) => void;
  selectImage: (image: IImageInput) => void;
  editText: (value: string) => void;
  setError: (message: string) => void;
  copy: () => Promise<void>;
}

/**
 * 管理图片方向、识别任务及用户编辑的文字。
 * @param incoming 其他工具传入的图片
 * @returns 当前输入、识别结果及操作
 */
export function useRecognition(incoming?: IImageInput): IRecognition {

  // 由截图转入的图像已经计入本轮操作，旋转和重新识别同一张图也不重复通知。
  const completedRef = useRef(new WeakSet(incoming ? [
    incoming.blob
  ] : []));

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
    edited,
    setEdited
  ] = useState(false);

  const {
    copied, cancelCopy, copy
  } = useOcrClipboard(text, setError);

  function editText(value: string): void {
    setEdited(true);
    cancelCopy();
    setText(value);
    setError("");
  }

  function selectImage(next: IImageInput): void {
    setInput(next);
    setBusy(true);
    setError("");
    cancelCopy();

    if (input?.blob !== next.blob || !edited) {
      setText("");
      setEdited(false);
    }
  }

  useEffect(() => {
    if (!input || !busy) {
      return;
    }

    // 已发往子进程的识别任务可能稍后才完成。只允许当前图片的请求更新界面。
    let current = true;

    async function recognize(blob: Blob): Promise<void> {
      try {
        const image = await decodeImage(blob, input?.turns);

        const bytes = await canvasBytes(image);

        if (!current) {
          return;
        }

        const result = await window.deskHub.recognize(bytes);

        if (current) {
          if (result.trim()) {
            if (!completedRef.current.has(blob)) {
              completedRef.current.add(blob);
              window.deskHub.toolCompleted();
            }

            setText(result);
            setEdited(false);
          } else {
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

    const timer = window.setTimeout(() => {
      void recognize(input.blob);
    }, 140);

    return () => {
      window.clearTimeout(timer);
      current = false;
    };
  }, [
    input,
    busy
  ]);

  return {
    input,
    text,
    error,
    busy,
    copied,
    edited,
    rotate: step => {
      if (!input) {
        return;
      }

      const next = {
        ...input,
        turns: nextTurns(input.turns, step)
      };

      if (edited && !busy) {
        setInput(next);
      } else {
        selectImage(next);
      }
    },
    selectImage,
    editText,
    setError,
    copy
  };
}
