import {
  useSyncExternalStore
} from "react";

import taskStore from "../services/taskStore";

function inactive(): () => void {
  return () => {

    // 停用待办时，日历不读取任务数据，也不监听导入。
  };
}

export default function useTasks(enabled = true): ReturnType<typeof taskStore.getSnapshot> {
  return useSyncExternalStore(
      enabled ? taskStore.subscribe : inactive,
      enabled ? taskStore.getSnapshot : taskStore.getDisabledSnapshot
  );
}
