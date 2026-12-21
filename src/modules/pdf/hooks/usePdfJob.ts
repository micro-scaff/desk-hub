import {
  useEffect,
  useRef,
  useState
} from "react";

import {
  describeError
} from "@/shared/utils/image";

import {
  convertFiles,
  queueItems
} from "../services";
import type {
  IPdfOptions,
  IQueueItem,
  TPdfMode
} from "../types";
import {
  options as defaults
} from "../utils";

interface IJob {
  items: IQueueItem[];
  options: IPdfOptions;
  message: string;
  error: string;
  text: string;
  busy: boolean;
  enabled: boolean;
  add: (files: File[]) => Promise<void>;
  update: (items: IQueueItem[]) => void;
  edit: (values: Partial<IPdfOptions>) => void;
  run: () => Promise<void>;
  stop: () => void;
  setError: (error: string) => void;
  setText: (value: string) => void;
}

/** 各 PDF 页独立持有文件和选项，转换时锁定队列，取消后丢弃迟到的结果。 */
export default function usePdfJob(mode: TPdfMode): IJob {
  const [
    items,
    setItems
  ] = useState<IQueueItem[]>([]);

  const [
    options,
    setOptions
  ] = useState(defaults);

  const [
    message,
    setMessage
  ] = useState("");

  const [
    problem,
    setProblem
  ] = useState("");

  const [
    text,
    setText
  ] = useState("");

  const [
    busy,
    setBusy
  ] = useState(false);

  const taskRef = useRef<AbortController | undefined>(undefined);

  const images = mode === "images-pdf";

  const multiple = images || mode === "pdf-merge";

  const ready = mode === "pdf-merge" ? items.length > 1 : items.length > 0;

  function stop(): void {
    taskRef.current?.abort();
  }

  useEffect(() => {
    return stop;
  }, []);

  function edit(values: Partial<IPdfOptions>): void {
    setOptions(current => {
      return {
        ...current,
        ...values
      };
    });
    setMessage("");
    setProblem("");
    setText("");
  }

  function update(next: IQueueItem[]): void {
    setItems(next);
    edit({
      range: ""
    });
  }

  async function perform(work: (signal: AbortSignal) => Promise<void>): Promise<void> {
    if (taskRef.current) {
      return;
    }

    const task = new AbortController();

    taskRef.current = task;
    setBusy(true);
    setProblem("");
    setMessage("正在读取…");

    try {
      await work(task.signal);
    } catch (error) {
      setMessage("");

      if (!task.signal.aborted) {
        setProblem(describeError(error));
      }
    } finally {
      taskRef.current = undefined;
      setBusy(false);
    }
  }

  function add(files: File[]): Promise<void> {
    return perform(async signal => {
      if (!multiple && files.length > 1) {
        throw new Error("请一次选择一份 PDF。");
      }

      const added = await queueItems(files, images, signal);

      signal.throwIfAborted();
      update(multiple ? [
        ...items,
        ...added
      ] : added);
    });
  }

  function run(): Promise<void> {
    return perform(async signal => {
      const output = await convertFiles(mode, items, options, {
        signal,
        progress: setMessage
      });

      signal.throwIfAborted();

      if (typeof output === "string") {
        setText(output);
        setMessage("已提取文字");

        return;
      }

      const saved = await window.deskHub.saveFile(output.bytes, output.name);

      setMessage(saved ? "文件已保存" : "");
    });
  }

  return {
    items,
    options,
    message,
    error: problem,
    text,
    busy,
    enabled: ready && !busy && (mode !== "pdf-watermark" || Boolean(options.mark)),
    add,
    update,
    edit,
    run,
    stop,
    setError: setProblem,
    setText
  };
}
