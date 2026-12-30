import {
  useSyncExternalStore
} from "react";

import taskStore from "../services/taskStore";

function inactive(): () => void {
  return () => {

    // 停用待办时，日历不读取任务数据，也不监听导入。
  };
}

/**
 * 订阅当前进程中日历与待办列表共享的任务数据。
 * @param enabled 是否读取任务存档并订阅后续变更，默认启用。
 * @returns 含待办列表、忙碌状态和写入操作的快照，停用时返回空列表快照。
 */
export default function useTasks(enabled = true): ReturnType<typeof taskStore.getSnapshot> {
  return useSyncExternalStore(
      enabled ? taskStore.subscribe : inactive,
      enabled ? taskStore.getSnapshot : taskStore.getDisabledSnapshot
  );
}
