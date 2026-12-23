import {
  useEffect,
  useRef,
  useState
} from "react";

import t from "@/i18";
import {
  describeError
} from "@/shared/utils/image";

import rotatePages from "../utils/rotatePages";
import {
  queueItems
} from "../services";
import type {
  IPdfOptions,
  TPdfAction,
  IQueueItem,
  TPdfInput
} from "../types";

interface IJob {
  input: TPdfInput;
  items: IQueueItem[];
  options: IPdfOptions;
  message: string;
  error: string;
  busy: boolean;
  add: (files: File[]) => Promise<void>;
  rotate: (id: string, pages: number[], step: number) => void;
  update: (items: IQueueItem[]) => void;
  edit: (values: Partial<IPdfOptions>) => void;
  run: (convert: TPdfAction) => Promise<void>;
  stop: () => void;
  setError: (error: string) => void;
  reset: () => void;
}

/** 各 PDF 页独立持有文件和选项，转换时锁定队列，取消后丢弃迟到的结果。 */
export default function usePdfJob(input: TPdfInput = "pdf", onChange?: () => void): IJob {
  const [
    items,
    setItems
  ] = useState<IQueueItem[]>([]);

  const [
    options,
    setOptions
  ] = useState({
    range: "",
    scan: false
  });

  const [
    message,
    setMessage
  ] = useState("");

  const [
    problem,
    setProblem
  ] = useState("");

  const [
    busy,
    setBusy
  ] = useState(false);

  const taskRef = useRef<AbortController | undefined>(undefined);

  const multiple = input !== "pdf";

  function reset(): void {
    setMessage("");
    setProblem("");
    onChange?.();
  }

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
    reset();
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
    setMessage(t("common:reading"));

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

      const added = await queueItems(files, input === "images", signal);

      signal.throwIfAborted();
      update(multiple ? [
        ...items,
        ...added
      ] : added);
    });
  }

  function run(convert: TPdfAction): Promise<void> {
    return perform(async signal => {
      const output = await convert({
        signal,
        progress: setMessage
      });

      signal.throwIfAborted();

      if (!output) {
        return;
      }

      const saved = await window.deskHub.saveFile(output.bytes, output.name);

      setMessage(saved ? "文件已保存" : "");
    });
  }

  return {
    input,
    items,
    options,
    message,
    error: problem,
    busy,
    add,
    update,
    rotate: (id, pages, step) => {
      setItems(previous => {
        return previous.map(item => {
          return item.id === id ? rotatePages(item, pages, step) : item;
        });
      });
      reset();
    },
    edit,
    run,
    stop,
    setError: setProblem,
    reset
  };
}
