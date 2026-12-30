import {
  useEffect,
  useState
} from "react";

/**
 * 按整分钟刷新待办列表的当前时间，设备休眠后在窗口聚焦时立即更新。
 * @returns 供到期判断和相对时间显示使用的毫秒时间戳。
 */
export default function useTaskTime(): number {
  const [
    now,
    setNow
  ] = useState(Date.now);

  useEffect(() => {
    let timer: number;

    function update(): void {
      const time = Date.now();

      setNow(time);
      window.clearTimeout(timer);
      timer = window.setTimeout(update, 60_000 - time % 60_000);
    }

    timer = window.setTimeout(update, 60_000 - Date.now() % 60_000);
    window.addEventListener("focus", update);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", update);
    };
  }, []);

  return now;
}
