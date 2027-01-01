/**
 * 局内分段动作返回、超时或切换游戏后立刻失效。
 */
import {
  useEffect,
  useRef
} from "react";

/**
 * 在当前回合内排队执行动作。
 * @returns 接收延迟毫秒数和动作回调的函数。
 */
export default function useDelays(): (ms: number, task: () => void) => void {
  const pendingRef = useRef(new Set<number>());

  useEffect(() => {
    const pending = pendingRef.current;

    return () => {
      for (const timer of pending) {
        window.clearTimeout(timer);
      }

      pending.clear();
    };
  }, []);

  return (ms, task) => {
    const timer = window.setTimeout(() => {
      pendingRef.current.delete(timer);
      task();
    }, ms);

    pendingRef.current.add(timer);
  };
}
