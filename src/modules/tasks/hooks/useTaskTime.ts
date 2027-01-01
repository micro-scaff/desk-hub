/** 仅在待办列表可见时维护用于展示的分钟时钟。 */
import {
  useEffect,
  useMemo,
  useState
} from "react";

/**
 * 按整分钟刷新待办列表的当前时间，设备休眠后在窗口聚焦时立即更新。
 * @param active 待办工具是否为当前页面。
 * @returns 供到期判断和相对时间显示使用的毫秒时间戳。
 */
export default function useTaskTime(active = true): number {
  const [
    sample,
    setSample
  ] = useState(Date.now);

  useEffect(() => {
    if (!active) {
      return;
    }

    let timer: number | undefined;

    /**
     * 隐藏时停表，重新显示时校准到当前分钟。
     * @returns {void} 无返回值。
     */
    function update(): void {
      window.clearTimeout(timer);

      if (document.hidden) {
        return;
      }

      const time = Date.now();

      setSample(time);
      timer = window.setTimeout(update, 60_000 - time % 60_000);
    }

    if (!document.hidden) {
      timer = window.setTimeout(update, 60_000 - Date.now() % 60_000);
    }

    document.addEventListener("visibilitychange", update);
    window.addEventListener("focus", update);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("focus", update);
    };
  }, [
    active
  ]);

  // 切回工具时直接使用当前时间，无需等待下一次分钟刷新或额外提交状态。
  return useMemo(() => {
    return active ? Date.now() : sample;
  }, [
    active,
    sample
  ]);
}
