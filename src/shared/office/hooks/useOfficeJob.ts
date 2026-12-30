import {
  useState
} from "react";

import t from "@/i18";

import {
  exportOffice,
  importDocuments
} from "../services";
import type {
  IOfficeItem,
  IOfficeJob,
  IOfficeOptions,
  TOfficeSource,
  IOfficeOutput
} from "../types";
import useDocumentTask from "./useDocumentTask";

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

  const task = useDocumentTask();

  const {
    perform, setError, reset
  } = task;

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

      setError(error);
    });
  }

  return {
    source,
    images: output.kind === "images",
    items,
    current: items[selected],
    ...task,
    options,
    add,
    select(index) {
      reset();
      setSelected(index);
    },
    reorder(order) {
      reset();
      const byId = new Map(items.map(item => {
        return [
          item.id,
          item
        ] as const;
      }));

      const next = order.flatMap(id => {
        return byId.get(id) ?? [];
      });

      const index = next.indexOf(items[selected]);

      setItems(next);
      setSelected(index === -1 ? Math.max(0, Math.min(next.length - 1, selected)) : index);
    },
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
