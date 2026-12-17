import {
  useEffect,
  useState
} from "react";

import {
  describeError
} from "@/shared/utils/image";

import type {
  ITask
} from "../types";
import {
  parseTasks
} from "../utils";

interface IState {
  items: ITask[];
  busy: boolean;
  message: string;
  retry?: () => void;
  save: (item: ITask) => Promise<boolean>;
  remove: (item: ITask) => Promise<boolean>;
}

export default function useTasks(): IState {
  const [
    items,
    setItems
  ] = useState<ITask[]>([]);

  const [
    busy,
    setBusy
  ] = useState(true);

  const [
    message,
    setMessage
  ] = useState("");

  const [
    attempt,
    setAttempt
  ] = useState(0);

  useEffect(() => {
    let current = true;

    window.deskHub.
        readData("tasks").
        then(data => {
          if (!current) {
            return;
          }

          setItems(parseTasks(data));
          setBusy(false);
        }).
        catch(error => {
          if (current) {
            setMessage(describeError(error));
          }
        });

    return () => {
      current = false;
    };
  }, [
    attempt
  ]);

  // 读失败时保持禁写，只有读回并校验原始存档后才允许保存。
  function retry(): void {
    setMessage("");
    setAttempt(attempt + 1);
  }

  async function write(next: ITask[]): Promise<boolean> {
    if (busy) {
      return false;
    }

    setBusy(true);
    setMessage("");

    try {
      await window.deskHub.writeData("tasks", parseTasks(next));
      setItems(next);

      return true;
    } catch (error) {
      setMessage(describeError(error));

      return false;
    } finally {
      setBusy(false);
    }
  }

  function save(next: ITask): Promise<boolean> {
    const index = items.findIndex(item => {
      return item.id === next.id;
    });

    const updated = [
      ...items
    ];

    if (index === -1) {
      updated.unshift(next);
    } else {
      updated[index] = next;
    }

    return write(updated);
  }

  function remove(item: ITask): Promise<boolean> {
    return write(items.filter(task => {
      return task.id !== item.id;
    }));
  }

  return {
    items,
    busy,
    message,
    retry: busy && message ? retry : undefined,
    save,
    remove
  };
}
