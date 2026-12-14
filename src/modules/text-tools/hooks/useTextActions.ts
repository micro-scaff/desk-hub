import {
  useState
} from "react";

import {
  loadText
} from "../services";

interface ITextActions {
  busy: boolean;
  message: string;
  setMessage: (message: string) => void;
  act: (action: "save" | "copy" | File) => Promise<void>;
}

/** 输入仅在内存中保存。导出 UTF-8 时加字节顺序标记，方便 Windows 软件判断编码。 */
export default function useTextActions(title: string, output: string, setInput: (value: string) => void): ITextActions {
  const [
    message,
    setMessage
  ] = useState("");

  const [
    busy,
    setBusy
  ] = useState(false);

  async function act(action: "save" | "copy" | File): Promise<void> {
    setBusy(true);
    setMessage("");

    try {
      if (action === "copy") {
        await window.deskHub.copyText(output);
        setMessage("已复制结果");
      } else if (action === "save") {
        const bytes = new TextEncoder().encode([
          String.fromCodePoint(0xFE_FF),
          output
        ].join(""));

        if (await window.deskHub.saveFile(bytes, `${title}.txt`)) {
          setMessage("已保存文本");
        }
      } else {
        setInput(await loadText(action));
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "处理失败，请重试。");
    } finally {
      setBusy(false);
    }
  }

  return {
    busy,
    message,
    setMessage,
    act
  };
}
