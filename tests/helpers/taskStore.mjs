import assert from "node:assert/strict";

import taskStore from "@/modules/tasks/services/taskStore";

/**
 * 所有 IPC 由测试主动完成，能精确重现读写乱序和导入时页面重挂载。
 * @param t 负责在测试结束后恢复全局环境的测试上下文。
 * @returns 受控的读写队列、订阅与模拟导入操作。
 */
export default function setup(t) {
  const reads = [];

  const writes = [];

  const imports = new Set();

  const original = Object.getOwnPropertyDescriptor(globalThis, "window");

  const deskHub = {
    readData(key) {
      assert.equal(key, "tasks");
      const request = Promise.withResolvers();

      reads.push(request);

      return request.promise;
    },
    writeData(key, data) {
      assert.equal(key, "tasks");
      const request = Promise.withResolvers();

      writes.push({
        ...request,
        data: structuredClone(data)
      });

      return request.promise;
    },
    onImported(callback) {
      imports.add(callback);

      return () => {
        imports.delete(callback);
      };
    }
  };

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      deskHub
    }
  });
  t.after(() => {
    if (original) {
      Object.defineProperty(globalThis, "window", original);
    } else {
      delete globalThis.window;
    }
  });

  function subscribe() {
    const seen = [];

    const off = taskStore.subscribe(() => {
      seen.push(taskStore.getSnapshot());
    });

    t.after(off);

    return {
      off,
      seen
    };
  }

  function imported(...keys) {
    for (const listener of imports) {
      listener(keys);
    }
  }

  return {
    reads,
    writes,
    imports,
    subscribe,
    imported
  };
}
