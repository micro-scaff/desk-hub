import {
  useEffect,
  useRef,
  useState
} from "react";

import t from "@/i18";
import {
  describeError
} from "@/shared/utils/image";

import {
  exportOffice,
  importDocuments
} from "../services";
import type {
  IOfficeItem,
  IOfficeJob,
  IOfficeOptions,
  IOfficeTask,
  TOfficeSource,
  IOfficeOutput
} from "../types";

/**
 * 管理文档队列、每份文档的选页、导出选项和取消操作。
 * @param source 输入文件类型。
 * @param output 目标格式的输出策略。
 * @returns 文档工作区状态和操作。
 */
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
      setProblem(controller.signal.aborted ? "" : describeError(error));
      setProgress("");
    } finally {
      if (controller.signal.aborted) {
        setProgress(t("common:jobCancelled"));
      }

      jobRef.current = undefined;
      setBusy(false);
    }
  }

  function add(files: File[]): Promise<void> {
    return perform(async task => {
      const error = await importDocuments(files, source, task, (item, first) => {
        setItems(previous => {
          return [
            ...previous,
            item
          ];
        });

        if (first) {
          setSelected(items.length);
        }
      });

      setProblem(error);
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
        task.progress(t("common:preparingExport"));
        const saved = await exportOffice(items, output, options, task);

        task.progress(saved ? t("common:saved") : "");
      });
    }
  };
}
