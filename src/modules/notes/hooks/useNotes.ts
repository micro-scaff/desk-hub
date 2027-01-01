/** 管理便签列表订阅与操作状态，隐藏期间保留最近一次推送。 */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";

import {
  describeError
} from "@/shared/utils/image";

import type {
  INote
} from "../types";
import {
  validNotes
} from "../utils";

interface INotes {
  items: INote[];
  ready: boolean;
  busy: boolean;
  message: string;
  retry: () => void;
  run: (job: () => Promise<void>) => Promise<void>;
}

/**
 * 订阅编辑窗口推送的便签变更，避免迟到的初始读取结果覆盖新内容。
 * @param active 便签列表是否在当前工具页显示。
 * @returns 便签列表、加载及错误状态、重试方法和操作执行器。
 */
export default function useNotes(active = true): INotes {
  const [
    items,
    setItems
  ] = useState<INote[]>();

  const [
    message,
    setMessage
  ] = useState("");

  const [
    attempt,
    setAttempt
  ] = useState(0);

  const [
    busy,
    setBusy
  ] = useState(false);

  const api = window.deskHub;

  const visibleRef = useRef(active);

  const pendingRef = useRef<INote[]>(undefined);

  useLayoutEffect(() => {

    /**
     * 恢复展示时一次提交最新完整列表，编辑窗口仍逐次保存和接收结果。
     * @returns {void} 无返回值。
     */
    function refresh(): void {
      visibleRef.current = active && !document.hidden;

      if (visibleRef.current && pendingRef.current) {
        setItems(pendingRef.current);
        pendingRef.current = undefined;
      }
    }

    refresh();
    document.addEventListener("visibilitychange", refresh);

    return () => {
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [
    active
  ]);

  useEffect(() => {
    let current = true;

    const off = api.onNotes(next => {
      current = false;

      if (visibleRef.current) {
        setItems(next);
      } else {
        pendingRef.current = next;
      }

      setMessage("");
    });

    api.
        readData("notes").
        then(value => {
          if (!current) {
            return;
          }

          if (value !== null && !validNotes(value)) {
            throw new Error("无法读取便签存档。");
          }

          setItems(value ?? []);
        }).
        catch(error => {
          if (current) {
            setMessage(describeError(error));
          }
        });

    return () => {
      current = false;
      off();
    };
  }, [
    api,
    attempt
  ]);

  async function run(job: () => Promise<void>): Promise<void> {
    if (busy || !items) {
      return;
    }

    setMessage("");
    setBusy(true);

    try {
      await job();
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      setBusy(false);
    }
  }

  return {
    items: items ?? [],
    ready: Boolean(items),
    busy,
    message,
    run,
    retry: () => {
      setMessage("");
      setAttempt(attempt + 1);
    }
  };
}
