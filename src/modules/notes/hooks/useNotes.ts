import {
  useEffect,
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

/** 编辑窗推送的数据优先，避免慢返回的初始快照覆盖最新输入。 */
export default function useNotes(): INotes {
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

  useEffect(() => {
    let current = true;

    const off = api.onNotes(next => {
      current = false;
      setItems(next);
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
