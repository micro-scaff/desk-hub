import {
  useSyncExternalStore
} from "react";

import {
  chinaToday
} from "../utils";

function subscribeToDate(refresh: () => void): () => void {
  let timer: number;

  // 按整分钟刷新，避免按打开页面的秒数计时，让新的一天延迟近一分钟才生效。
  function schedule(): void {
    timer = window.setTimeout(() => {
      schedule();
      refresh();
    }, 60_000 - Date.now() % 60_000);
  }

  schedule();

  // 设备休眠跨过午夜时，恢复焦点后立即刷新日期。
  window.addEventListener("focus", refresh);

  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("focus", refresh);
  };
}

function inactiveDate(): () => void {
  return () => {

    // 页面隐藏时未注册计时器和焦点监听器，无需清理。
  };
}

/**
 * 按北京时间在整分钟和窗口重新聚焦时刷新日期。
 * @param active 是否启用定时刷新和焦点监听。
 * @returns 格式为 YYYY-MM-DD 的当天日期。
 */
export function useToday(active: boolean): string {
  return useSyncExternalStore(active ? subscribeToDate : inactiveDate, chinaToday);
}
