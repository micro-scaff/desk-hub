import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";

import t from "@/i18";

import type {
  IDraft,
  IRecording
} from "../types";
import type IEdits from "./IEdits";
import initialDraft from "./initialDraft";

/**
 * 管理一次录后编辑。串行写入草稿，并在退出前等待最新版本写入。
 * @param item 选中的录制历史。
 * @returns 草稿编辑、撤销、保存和工作状态。
 */
export default function useEdits(item: IRecording): IEdits {
  const [
    draft,
    setDraft
  ] = useState(() => {
    return initialDraft(item);
  });

  const [
    busy,
    setBusy
  ] = useState("");

  const [
    failure,
    setFailure
  ] = useState("");

  const [
    message,
    setMessage
  ] = useState("");

  const [
    saved,
    setSaved
  ] = useState(true);

  const historyRef = useRef<IDraft[]>([]);

  const groupRef = useRef({
    name: "",
    time: 0
  });

  const savingRef = useRef(Promise.resolve());

  const desiredRef = useRef(draft);

  const storedRef = useRef(draft);

  function change(next: Partial<IDraft>, name = ""): void {
    if (!name || groupRef.current.name !== name || performance.now() - groupRef.current.time > 800) {
      historyRef.current = [
        ...historyRef.current.slice(-29),
        desiredRef.current
      ];
    }

    groupRef.current = {
      name,
      time: performance.now()
    };
    desiredRef.current = {
      ...desiredRef.current,
      ...next
    };
    setSaved(false);
    setDraft(desiredRef.current);
    setMessage("");
  }

  function undo(): void {
    const previous = historyRef.current.pop();

    if (previous) {
      groupRef.current.name = "";
      desiredRef.current = previous;
      setDraft(previous);
      setSaved(false);
      setFailure("");
    }
  }

  const flush = useCallback((): Promise<void> => {
    const snapshot = desiredRef.current;

    savingRef.current = savingRef.current.catch(() => {
      return undefined;
    }).then(async () => {
      if (storedRef.current !== snapshot) {
        await window.deskHub.recorder.saveDraft(item.id, snapshot);
        storedRef.current = snapshot;
      }

      if (snapshot === desiredRef.current) {
        setSaved(true);
      }
    });

    return savingRef.current;
  }, [
    item.id
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void flush().catch(() => {
        setFailure(t("recorder:editSaveFailed"));
      });
    }, 350);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    draft,
    flush
  ]);

  useEffect(() => {
    return () => {
      void flush().catch(() => {
        return undefined;
      });
    };
  }, [
    flush
  ]);

  async function run(label: string, task: () => Promise<void>): Promise<void> {
    setBusy(label);
    setFailure("");
    setMessage("");

    try {
      await task();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy("");
    }
  }

  return {
    item,
    draft,
    change,
    undo,
    canUndo: historyRef.current.length > 0,
    saved,
    flush,
    busy,
    run,
    error: failure,
    report: setFailure,
    message,
    notify: setMessage
  };
}
