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

interface IStore {
  subscribe: (notify: () => void) => () => void;
  getSnapshot: () => IState;
  getDisabledSnapshot: () => IState;
}

/** 同一渲染进程的日历和待办只订阅一份任务列表。 */
function createStore(): IStore {
  function state(items: ITask[], busy: boolean, message = ""): IState {
    const source: IState = {
      items,
      busy,
      message,
      save(item) {
        return write(source, item, false);
      },
      remove(item) {
        return write(source, item, true);
      }
    };

    return source;
  }

  const disabled = state([], false);

  let snapshot = state([], true);

  const listeners = new Set<() => void>();

  let unsubscribe: (() => void) | undefined;

  let generation = 0;

  let writing = false;

  function publish(next: IState): void {
    snapshot = next;

    for (const notify of listeners) {
      notify();
    }
  }

  async function reload(): Promise<void> {
    generation++;

    // 导入或重新订阅发生在写入期间时，等写入完成后再读取最终存档。
    if (writing) {
      return;
    }

    const version = generation;

    if (!snapshot.busy || snapshot.message) {
      publish(state(snapshot.items, true));
    }

    try {
      const value = await window.deskHub.readData("tasks");

      if (generation === version) {
        publish(state(parseTasks(value), false));
      }
    } catch (error) {
      if (generation !== version) {
        return;
      }

      // 读失败时保留上次成功的数据并锁住写入，直到新存档校验通过。
      const failed = state(snapshot.items, true, describeError(error) || "待办读取失败，请重试。");

      failed.retry = () => {
        if (snapshot === failed) {
          void reload();
        }
      };

      publish(failed);
    }
  }

  async function write(source: IState, item: ITask, remove: boolean): Promise<boolean> {

    // 旧渲染闭包和同一事件中的连续点击都不能覆盖最新快照。
    if (source !== snapshot || source.busy) {
      return false;
    }

    const index = source.items.findIndex(task => {
      return task.id === item.id;
    });

    const next = [
      ...source.items
    ];

    if (remove) {
      if (index === -1) {
        return false;
      }

      next.splice(index, 1);
    } else if (index === -1) {
      next.unshift({
        ...item
      });
    } else {
      next[index] = {
        ...item
      };
    }

    const version = generation;

    writing = true;
    publish(state(source.items, true));
    let message = "";

    try {
      await window.deskHub.writeData("tasks", parseTasks(next));
    } catch (error) {
      message = describeError(error) || "待办保存失败，请重试。";
    } finally {
      writing = false;
    }

    if (generation !== version) {
      if (listeners.size > 0) {
        void reload();
      }

      return false;
    }

    publish(state(message ? source.items : next, false, message));

    return !message;
  }

  function subscribe(notify: () => void): () => void {
    listeners.add(notify);

    if (listeners.size === 1) {
      unsubscribe = window.deskHub.onImported(keys => {
        if (keys.includes("tasks")) {
          void reload();
        }
      });
      void reload();
    }

    return () => {
      if (!listeners.delete(notify) || listeners.size > 0) {
        return;
      }

      unsubscribe?.();
      unsubscribe = undefined;
      generation++;
      snapshot = state([], true);
    };
  }

  return {
    subscribe,
    getSnapshot(): IState {
      return snapshot;
    },
    getDisabledSnapshot(): IState {
      return disabled;
    }
  };
}

export default createStore();
