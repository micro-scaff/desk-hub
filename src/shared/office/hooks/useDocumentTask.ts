import {
  useEffect,
  useRef,
  useState
} from "react";

import t from "@/i18";
import {
  describeError
} from "@/shared/utils/image";

import type {
  IDocumentTask,
  IOfficeTask
} from "../types";

/**
 * 串行执行文档导入和导出，统一报告进度，任务取消或卸载时中止处理。
 * @returns 当前任务状态及开始、取消、重置方法。
 */
export default function useDocumentTask(): IDocumentTask {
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

  return {
    busy,
    progress,
    error: problem,
    perform,
    cancel,
    reset,
    setError: setProblem
  };
}
