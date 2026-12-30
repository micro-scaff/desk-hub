import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";

import useImageExport from "@/shared/hooks/useImageExport";

import renderScan from "../services/renderScan";
import type {
  TScanFormat
} from "../types";
import scanSettings from "../utils/scanSettings";
import exportScans from "../utils/exportScans";
import type useScanQueue from "./useScanQueue";

interface IScanExport extends ReturnType<typeof useImageExport> {
  format: TScanFormat;
  setFormat: (format: TScanFormat) => void;
  progress: string;
  cancel: () => void;
}

/**
 * 根据各页保存的扫描设置依次导出，导出期间锁定编辑并支持取消。
 * @param props 本次导出的扫描队列与页面参数。
 * @param props.queue 决定导出顺序的图片队列。
 * @param props.template 尚未单独调整的页面采用的设置。
 * @param props.pages 按图片编号保存的各页设置。
 * @param lock 导出开始时锁定队列，结束时解锁。
 * @returns 输出格式、进度、保存状态及取消操作。
 */
export default function useScanExport(
    {
      queue, template, pages
    }: ReturnType<typeof useScanQueue>,
    lock: (value: boolean) => void
): IScanExport {
  const {
    items
  } = queue;

  const [
    format,
    setFormat
  ] = useState<TScanFormat>("png");

  const [
    progress,
    setProgress
  ] = useState("");

  const taskRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      taskRef.current?.abort();
    };
  }, []);

  const write = useCallback(async () => {
    const task = new AbortController();

    const {
      signal
    } = task;

    taskRef.current = task;
    lock(true);

    try {
      const bytes = await exportScans({
        count: items.length,
        format,
        signal,
        render: async index => {
          const item = items[index];

          const settings = scanSettings(pages[item.id] ?? template);

          setProgress(`正在导出 ${index + 1} / ${items.length} 页`);

          return renderScan(item.blob, settings, signal);
        }
      });

      signal.throwIfAborted();
      setProgress("");
      const extension = items.length > 1 && format !== "pdf" ? "zip" : format;

      return await window.deskHub.saveFile(bytes, `扫描件.${extension}`);
    } catch (error) {
      if (signal.aborted) {
        return false;
      }

      throw error;
    } finally {
      taskRef.current = null;
      setProgress("");
      lock(false);
    }
  }, [
    items,
    template,
    pages,
    format,
    lock
  ]);

  const output = useImageExport(write);

  return {
    ...output,
    format,
    setFormat,
    progress,
    cancel: () => {
      taskRef.current?.abort();
    }
  };
}
