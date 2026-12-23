import {
  useLayoutEffect,
  useRef,
  useState
} from "react";

import {
  describeError
} from "@/shared/utils/image";

interface IClipboard {
  copied: boolean;
  cancelCopy: () => void;
  copy: () => Promise<void>;
}

/**
 * 复制当前识别结果，编辑或更换图片后忽略旧任务的状态。
 * @param text 当前文字
 * @param setError 报告复制错误
 * @returns 复制操作及反馈
 */
export default function useOcrClipboard(text: string, setError: (message: string) => void): IClipboard {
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

  useLayoutEffect(() => {
    return cancelCopy;
  }, []);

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
    copied,
    copy,
    cancelCopy: () => {
      cancelCopy();
      setCopied(false);
    }
  };
}
