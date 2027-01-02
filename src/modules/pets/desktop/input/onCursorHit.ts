/** 每次全局指针采样只查询一次桌面命中目标，不缓存跨采样的位置。 */
import bridge from "../../ipc/bridge";

type TListener = (x: number, y: number, held: boolean, body: Element | null, button: boolean) => void;

const listeners = new Set<TListener>();

const cursor = {
  unsubscribe: undefined as (() => void) | undefined
};

/**
 * 在同一次采样内共享抓取状态和命中结果。坐标不变时宠物也可能经过指针。
 * @param x 浮层内的水平坐标。
 * @param y 浮层内的垂直坐标。
 * @returns {void} 无返回值。
 */
function sample(x: number, y: number): void {
  const held = Boolean(document.querySelector("[data-pet-grab]"));

  const target = held ? null : document.elementFromPoint(x, y);

  const body = target?.closest("[data-pet-body]") ?? null;

  const button = !body && Boolean(target?.closest("button:enabled"));

  for (const listener of listeners) {
    listener(x, y, held, body, button);
  }
}

/**
 * 依注册顺序通知浮层穿透、手势和悬停逻辑，最后一位订阅者退出时解绑。
 * @param listener 接收指针位置、抓取状态、命中宠物和按钮状态的回调。
 * @returns 移除当前订阅的方法。
 */
export default function onCursorHit(listener: TListener): () => void {
  listeners.add(listener);
  cursor.unsubscribe ??= bridge.pets.onCursor(sample);

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0) {
      cursor.unsubscribe?.();
      cursor.unsubscribe = undefined;
    }
  };
}
