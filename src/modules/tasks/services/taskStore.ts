import {
  describeError
} from "@/shared/utils/image";

import type {
  ITask
} from "../types";
import {
  parseTasks
} from "../utils";
import type IState from "./ITaskSnapshot";
import type IStore from "./ITaskStore";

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

  /**
   * 订阅待办变更，首个订阅者触发存档读取和导入监听。
   * @param notify 每次发布新快照时调用的通知函数。
   * @returns 取消订阅的方法，最后一个订阅者离开时清除监听和缓存。
   */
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

    /**
     * 读取最近一次发布的待办状态。
     * @returns 当前快照，包含列表、读写状态和保存及删除操作。
     */
    getSnapshot(): IState {
      return snapshot;
    },

    /**
     * 停用待办时供日历读取，无需订阅或访问存档。
     * @returns 可重复使用的空闲快照，待办列表为空。
     */
    getDisabledSnapshot(): IState {
      return disabled;
    }
  };
}

/**
 * 待办页与日历共用的任务存储实例，负责订阅变更并协调读写顺序。
 */
export default createStore();
