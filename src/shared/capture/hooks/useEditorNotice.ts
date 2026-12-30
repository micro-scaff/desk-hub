import {
  useEffect,
  useState
} from "react";

interface IEditorNotice {
  notice: string;
  setNotice: (message: string) => void;
}

/**
 * 统一管理编辑器的短提示，切换图片或提示内容时清理旧定时器。
 * @returns 当前提示内容及更新方法。
 */
export default function useEditorNotice(): IEditorNotice {
  const [
    notice,
    setNotice
  ] = useState("");

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timeout = setTimeout(() => {
      return setNotice("");
    }, 2600);

    return () => {
      return clearTimeout(timeout);
    };
  }, [
    notice
  ]);

  return {
    notice,
    setNotice
  };
}
