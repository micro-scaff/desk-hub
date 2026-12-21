import {
  useEffect,
  useRef,
  useState
} from "react";

import {
  describeError
} from "@/shared/utils/image";

import {
  exportOffice,
  openDocument
} from "../services";
import type {
  IOfficeItem,
  IOfficeJob,
  IOfficeOptions,
  IOfficeTask,
  TOfficeSource,
  IOfficeOutput
} from "../types";

export default function useOfficeJob(source: TOfficeSource, output: IOfficeOutput): IOfficeJob {
  const [
    items,
    setItems
  ] = useState<IOfficeItem[]>([]);

  const [
    selected,
    setSelected
  ] = useState(0);

  const [
    options,
    setOptions
  ] = useState<IOfficeOptions>({
    format: "png",
    edge: 2400,
    long: false,
    folder: false
  });

  const [
    problem,
    setProblem
  ] = useState("");

  const [
    progress,
    setProgress
  ] = useState("");

  const [
    busy,
    setBusy
  ] = useState(false);

  const jobRef = useRef<AbortController | undefined>(undefined);

  function cancel(): void {
    jobRef.current?.abort();
  }

  useEffect(() => {
    return cancel;
  }, []);

  function reset(): void {
    setProblem("");
    setProgress("");
  }

  async function perform(work: (task: IOfficeTask) => Promise<void>): Promise<void> {
    if (jobRef.current) {
      return;
    }

    const controller = new AbortController();

    jobRef.current = controller;
    reset();
    setBusy(true);

    try {
      await work({
        signal: controller.signal,
        progress: setProgress
      });
    } catch (error) {
      if (!controller.signal.aborted) {
        setProblem(describeError(error));
      }

      setProgress("");
    } finally {
      if (controller.signal.aborted) {
        setProgress("已取消");
      }

      jobRef.current = undefined;
      setBusy(false);
    }
  }

  function add(files: File[]): Promise<void> {
    return perform(async task => {
      const issues: string[] = [];

      let added = 0;

      for (const [
        index,
        file
      ] of files.entries()) {
        task.signal.throwIfAborted();
        task.progress(`正在排版 ${index + 1} / ${files.length}`);

        try {
          // eslint-disable-next-line no-await-in-loop -- 一次只启动一个排版进程，保留同批中已成功转换的文档。
          const item = await openDocument(file, source, task.signal);

          task.signal.throwIfAborted();
          setItems(previous => {
            return [
              ...previous,
              item
            ];
          });

          if (added === 0) {
            setSelected(items.length);
          }

          added++;
        } catch (error) {
          task.signal.throwIfAborted();
          issues.push(`「${file.name}」${describeError(error)}`);
        }
      }

      task.progress(added ? `已添加 ${added} 份文档` : "");
      setProblem(issues.length > 1 ? `${issues.length} 份导入失败。${issues[0]}` : issues[0] ?? "");
    });
  }

  return {
    items,
    current: items[selected],
    busy,
    progress,
    error: problem,
    options,
    add,
    cancel,
    select: setSelected,
    edit(values) {
      reset();
      setOptions({
        ...options,
        ...values
      });
    },
    range(value) {
      reset();
      setItems(items.map((item, index) => {
        return index === selected ? {
          ...item,
          range: value
        } : item;
      }));
    },
    remove(all) {
      reset();
      const next = all ? [] : items.toSpliced(selected, 1);

      setItems(next);
      setSelected(Math.max(0, Math.min(next.length - 1, selected)));
    },
    save() {
      return perform(async task => {
        task.progress("正在准备导出…");
        const saved = await exportOffice(items, output, options, task);

        task.progress(saved ? "已保存" : "");
      });
    }
  };
}
