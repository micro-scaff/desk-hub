import {
  useSyncExternalStore
} from "react";

import {
  chinaToday
} from "../utils";

function subscribeToDate(refresh: () => void): () => void {
  const timer = window.setInterval(refresh, 60_000);

  // 设备休眠跨过午夜时，恢复焦点后立即刷新日期。
  window.addEventListener("focus", refresh);

  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", refresh);
  };
}

function inactiveDate(): () => void {
  return () => {

    // 页面隐藏时未注册计时器和焦点监听器，无需清理。
  };
}

export function useToday(active: boolean): string {
  return useSyncExternalStore(active ? subscribeToDate : inactiveDate, chinaToday);
}
