import {
  useEffect,
  useState
} from "react";

/** 与截止时间的分钟精度对齐，休眠后回到窗口时立即刷新。 */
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
