import type IAvatarProps from "@/shared/avatar/IAvatarProps";

interface ILoop {
  refresh: () => void;
  dispose: () => void;
}

/**
 * 根据视图大小、可见性和绘制成本节流。静态模式只在尺寸或输入发生改变时重绘。
 * @param canvas 展示表面。
 * @param read 最新角色输入。
 * @param draw 完成给定时间间隔的绘制。
 * @returns 唤醒和清理方法。
 */
export default function schedule(canvas: HTMLCanvasElement, read: () => IAvatarProps, draw: (props: IAvatarProps, delta: number) => void): ILoop {
  let frame = 0;

  let previous = 0;

  let size = 0;

  let load = 0;

  let disposed = false;

  const slowDevice = navigator.hardwareConcurrency <= 2;

  const tick = (now: number): void => {
    frame = 0;

    if (disposed || document.hidden || !size) {
      return;
    }

    const input = read();

    const still = input.paused || input.reduced;

    const delay = slowDevice || load >= 8 ? 80 : (input.pose === "idle" ? 48 : 31);

    const elapsed = now - previous;

    if (previous && elapsed < delay && !still) {
      frame = requestAnimationFrame(tick);

      return;
    }

    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = size;
      canvas.height = size;
    }

    const before = performance.now();

    draw(input, previous && !still ? Math.min(0.12, elapsed / 1000) : 0);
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
