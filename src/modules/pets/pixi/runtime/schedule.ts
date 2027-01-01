/** 同一窗口共用刷新回调，单独维护每个角色的动作时钟和降载状态。 */
import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

interface ILoop {
  refresh: () => void;
  dispose: () => void;
}

const batch = {
  pending: new Set<FrameRequestCallback>(),
  running: new Set<FrameRequestCallback>(),
  frame: undefined as number | undefined
};

/**
 * 交换两轮队列，让绘制中提出的刷新留到下一帧，已取消的角色立即跳过。
 * @param now 本帧统一的动画时间戳，单位毫秒。
 * @returns {void} 无返回值。
 */
function paint(now: number): void {
  batch.frame = undefined;
  const previous = batch.running;

  batch.running = batch.pending;
  batch.pending = previous;

  for (const tick of batch.running) {
    try {
      tick(now);
    } catch (error) {

      // 单个角色绘制失败时，其余角色仍应收到这一帧。
      queueMicrotask(() => {
        throw error;
      });
    }
  }

  batch.running.clear();
}

/**
 * 同一轮内每个角色只登记一次，首个角色负责申请浏览器刷新。
 * @param tick 角色刷新入口。
 * @returns {void} 无返回值。
 */
function request(tick: FrameRequestCallback): void {
  batch.pending.add(tick);
  batch.frame ??= requestAnimationFrame(paint);
}

/**
 * 移除单个角色的当前和下一帧请求，无人等待时取消共享刷新。
 * @param tick 角色刷新入口。
 * @returns {void} 无返回值。
 */
function cancel(tick: FrameRequestCallback): void {
  batch.running.delete(tick);
  batch.pending.delete(tick);

  if (batch.frame !== undefined && batch.pending.size === 0) {
    cancelAnimationFrame(batch.frame);
    batch.frame = undefined;
  }
}

/**
 * 根据视图大小、可见性和绘制成本节流。静态模式只在尺寸或输入发生改变时重绘。
 * @param canvas 展示表面。
 * @param read 最新角色输入。
 * @param draw 按时间间隔和显示尺寸绘制，着色器尚未就绪时返回 false。
 * @returns 唤醒和清理方法。
 */
export default function schedule(canvas: HTMLCanvasElement, read: () => IAvatarProps, draw: (props: IAvatarProps, delta: number, size: number) => boolean): ILoop {
  let previous = 0;

  let size = 0;

  let load = 0;

  let settling = 0;

  let disposed = false;

  const slowDevice = navigator.hardwareConcurrency <= 2;

  /**
   * 按当前角色的动作和绘制耗时决定本轮是否提交画面。
   * @param now 本帧时间戳，单位毫秒。
   * @returns {void} 无返回值。
   */
  const tick = (now: number): void => {
    if (disposed || document.hidden || !size) {
      return;
    }

    const input = read();

    const still = input.paused || input.reduced;

    // 合成器逐帧移动容器，支撑脚也须逐帧抵消位移，收脚完成后再恢复节流。
    const moving = input.pose === "run" || settling > 0;

    const interval = input.pose === "idle" ? 48 : 31;

    const delay = slowDevice || load >= 8 ? 80 : (moving ? 0 : interval);

    const elapsed = now - previous;

    if (previous && elapsed < delay && !still) {
      request(tick);

      return;
    }

    const before = performance.now();

    const delta = previous && !still ? Math.min(0.12, elapsed / 1000) : 0;

    const rendered = draw(input, delta, size);

    // 静态预览也要等到第一帧确实提交后才能停止刷新。
    if (!rendered) {
      if (!disposed) {
        request(tick);
      }

      return;
    }

    settling = input.pose === "run" ? .4 : Math.max(0, settling - delta);
    load = Math.max(0, Math.min(18, load + (performance.now() - before > 15 || (previous && elapsed > delay + 48) ? 3 : -1)));
    previous = now;

    if (!still && !disposed) {
      request(tick);
    }
  };

  const measure = (): number => {
    const width = canvas.clientWidth;

    const ratio = Math.min(devicePixelRatio || 1, 2);

    return width ? Math.min(1024, Math.max(192, Math.round(width * ratio))) : 0;
  };

  /**
   * 输入或可见性变化时重置本角色的节流计时，隐藏时跳过尺寸读取。
   * @returns {void} 无返回值。
   */
  const refresh = (): void => {
    cancel(tick);
    previous = 0;
    size = !disposed && !document.hidden ? measure() : 0;

    if (size) {
      request(tick);
    }
  };

  const observer = new ResizeObserver(() => {
    if (!disposed && !document.hidden && size !== measure()) {
      refresh();
    }
  });

  observer.observe(canvas);
  document.addEventListener("visibilitychange", refresh);
  refresh();

  return {
    refresh,
    dispose: () => {
      disposed = true;
      observer.disconnect();
      document.removeEventListener("visibilitychange", refresh);
      cancel(tick);
    }
  };
}
