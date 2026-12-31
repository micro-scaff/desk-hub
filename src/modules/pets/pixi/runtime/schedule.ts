import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

interface ILoop {
  refresh: () => void;
  dispose: () => void;
}

/**
 * 根据视图大小、可见性和绘制成本节流。静态模式只在尺寸或输入发生改变时重绘。
 * @param canvas 展示表面。
 * @param read 最新角色输入。
 * @param draw 按时间间隔和显示尺寸绘制，着色器尚未就绪时返回 false。
 * @returns 唤醒和清理方法。
 */
export default function schedule(canvas: HTMLCanvasElement, read: () => IAvatarProps, draw: (props: IAvatarProps, delta: number, size: number) => boolean): ILoop {
  let frame = 0;

  let previous = 0;

  let size = 0;

  let load = 0;

  let settling = 0;

  let disposed = false;

  const slowDevice = navigator.hardwareConcurrency <= 2;

  const tick = (now: number): void => {
    frame = 0;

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
      frame = requestAnimationFrame(tick);

      return;
    }

    const before = performance.now();

    const delta = previous && !still ? Math.min(0.12, elapsed / 1000) : 0;

    const rendered = draw(input, delta, size);

    // 静态预览也要等到第一帧确实提交后才能停止刷新。
    if (!rendered) {
      if (!disposed) {
        frame = requestAnimationFrame(tick);
      }

      return;
    }

    settling = input.pose === "run" ? .4 : Math.max(0, settling - delta);
    load = Math.max(0, Math.min(18, load + (performance.now() - before > 15 || (previous && elapsed > delay + 48) ? 3 : -1)));
    previous = now;

    if (!still && !disposed) {
      frame = requestAnimationFrame(tick);
    }
  };

  const measure = (): number => {
    const width = canvas.clientWidth;

    const ratio = Math.min(devicePixelRatio || 1, 2);

    return width ? Math.min(1024, Math.max(192, Math.round(width * ratio))) : 0;
  };

  const refresh = (): void => {
    cancelAnimationFrame(frame);
    previous = 0;
    size = measure();

    if (!disposed && !document.hidden && size) {
      frame = requestAnimationFrame(tick);
    }
  };

  const observer = new ResizeObserver(() => {
    if (size !== measure()) {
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
      cancelAnimationFrame(frame);
    }
  };
}
