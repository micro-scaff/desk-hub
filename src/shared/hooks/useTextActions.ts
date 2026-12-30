import {
  useEffect,
  useState
} from "react";

import loadText from "../utils/text/loadText";

interface ITextActions {
  busy: boolean;
  message: string;
  error: string;
  resetStatus: () => void;
  update: (value: string) => void;
  clear: () => void;
  undo?: () => void;
  importFiles: (files: FileList | null) => void;
  act: (action: "save" | "copy" | File) => Promise<void>;
}

/**
 * 输入仅在内存中保存。导出 UTF-8 时加字节顺序标记，方便 Windows 软件判断编码。
 * @param title 用于导出命名的工具标题。
 * @param output 处理后的结果文本。
 * @param input 当前原文。
 * @param setInput 更新输入文本的回调。
 * @returns 文本导入、复制、导出和反馈状态。
 */
export default function useTextActions(title: string, output: string, input: string, setInput: (value: string) => void): ITextActions {
  const [
    message,
    setMessage
  ] = useState("");

  const [
    problem,
    setProblem
  ] = useState("");

  const [
    previous,
    setPrevious
  ] = useState("");

  const [
    busy,
    setBusy
  ] = useState(false);

  useEffect(() => {
    if (!message) {
      return;
    }

    const timer = window.setTimeout(() => {
      setMessage("");
    }, 3000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    message
  ]);

  function resetStatus(): void {
    setMessage("");
    setProblem("");
  }

  // 仅保留清空或导入前的一份原文，继续手动编辑后由文本框接管撤销。
  function update(value: string): void {
    resetStatus();
    setPrevious("");
    setInput(value);
  }

  function replace(value: string): void {
    resetStatus();
    setPrevious(input);
    setInput(value);
  }

  async function act(action: "save" | "copy" | File): Promise<void> {
    setBusy(true);
    resetStatus();

    try {
      if (action === "copy") {
        await window.deskHub.copyText(output);
        window.deskHub.toolCompleted();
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
        replace(await loadText(action));
        setMessage(`已导入 ${action.name}`);
      }
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "处理失败，请重试。");
    } finally {
      setBusy(false);
    }
  }

  function importFiles(files: FileList | null): void {
    const file = files?.item(0);

    if (!file || busy) {
      return;
    }

    const supported = (/\.(?:txt|csv|tsv)$/i).test(file.name) || (/^text\/(?:plain|csv|tab-separated-values)$/i).test(file.type);

    if (files?.length !== 1 || !supported) {
      setMessage("");
      setProblem("请一次导入一个 TXT、CSV 或 TSV 文本文件。");

      return;
    }

    void act(file);
  }

  return {
    importFiles,
    busy,
    message,
    error: problem,
    resetStatus,
    update,
    clear: () => {
      replace("");
    },
    undo: previous ? () => {
      update(previous);
    } : undefined,
    act
  };
}
