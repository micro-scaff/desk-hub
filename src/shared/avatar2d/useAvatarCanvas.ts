/** 管理二维形象的帧调度、渲染故障和可见性。 */
import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  RefObject
} from "react";

import type IAvatarProps from "@/shared/avatar/IAvatarProps";

interface ICanvasSession<K extends string> {
  paint: (props: IAvatarProps<K>, delta: number, size: number) => void;
}

type TMount<K extends string> = (canvas: HTMLCanvasElement) => ICanvasSession<K>;

/**
 * 管理卡通画布的尺寸、时钟和可见性。暂停时仅响应显式更新。
 * @param props 当前实例的显示和动作输入，附加控制值变动时可更新 refreshKey 刷新静态帧。
 * @param mount 初始化卡通绘制会话的方法。
 * @returns 供渲染组件挂载的画布引用。
 */
export default function useAvatarCanvas<K extends string>(props: IAvatarProps<K> & { refreshKey?: unknown }, mount: TMount<K>): RefObject<HTMLCanvasElement | null> {
  const ref = useRef<HTMLCanvasElement>(null);

  const latestRef = useRef(props);

  const wakeRef = useRef<() => void>(undefined);

  useLayoutEffect(() => {
    const last = latestRef.current;

    latestRef.current = props;

    // 快速切回同一套参数时，新草稿仍需收到两种尺寸的就绪通知。
    if ((props.preview && last.onReady !== props.onReady) || last.parameters !== props.parameters || last.kind !== props.kind || last.stage !== props.stage
      || last.preview !== props.preview || last.facing !== props.facing || last.paused !== props.paused || last.reduced !== props.reduced
      || last.pose !== props.pose || last.petting !== props.petting || last.gait !== props.gait || last.refreshKey !== props.refreshKey) {
      wakeRef.current?.();
    }
  }, [
    props
  ]);

  useLayoutEffect(() => {
    const canvas = ref.current;

    if (!canvas) {
      return;
    }

    let frame = 0;

    let previous = 0;

    let failed = false;

    let size = 0;

    let ready: IAvatarProps<K> | undefined;

    let slowFrames = 0;

    let settling = 0;

    let session: ICanvasSession<K>;

    const fail = (message: string): void => {
      if (failed) {
        return;
      }

      failed = true;
      cancelAnimationFrame(frame);
      latestRef.current.onError?.(message);
    };

    try {
      session = mount(canvas);
    } catch (error) {
      fail(error instanceof Error ? error.message : "无法创建宠物画布");

      return;
    }

    const draw = (now: number): void => {
      frame = 0;

      if (failed || document.hidden || !size) {
        return;
      }

      const input = latestRef.current;

      const still = input.reduced || input.paused;

      // 运动时与合成器同步采样，按有效动作时间保留收脚过渡。
      const moving = input.pose === "run" || settling > 0;

      const interval = input.pose === "idle" ? 60 : 33;

      const delay = slowFrames > 10 ? 75 : (moving ? 0 : interval);

      if (!still && now - previous < delay && previous) {
        frame = requestAnimationFrame(draw);

        return;
      }

      const delta = previous && !still ? Math.min(0.1, (now - previous) / 1000) : 0;

      previous = now;

      try {
        const before = performance.now();

        session.paint(input, delta, size);
        settling = input.pose === "run" ? .4 : Math.max(0, settling - delta);
        slowFrames = Math.min(20, Math.max(0, slowFrames + (performance.now() - before > 25 ? 2 : -1)));

        if (!ready || ready.parameters !== input.parameters || ready.kind !== input.kind
          || (input.preview && ready.onReady !== input.onReady)) {
          ready = input;
          input.onReady?.();
        }
      } catch (error) {
        fail(error instanceof Error ? error.message : "宠物渲染失败");

        return;
      }

      if (!still && !failed) {
        frame = requestAnimationFrame(draw);
      }
    };

    const refresh = (): void => {
      cancelAnimationFrame(frame);
      const ratio = Math.min(window.devicePixelRatio || 1, 2);

      size = Math.min(1024, Math.round(canvas.clientWidth * ratio));
      previous = 0;

      if (!failed && !document.hidden && size) {
        frame = requestAnimationFrame(draw);
      }
    };

    const observer = new ResizeObserver(refresh);

    const lost = (): void => {
      fail("二维画布上下文已丢失");
    };

    observer.observe(canvas);
    canvas.addEventListener("contextlost", lost);
    document.addEventListener("visibilitychange", refresh);
    wakeRef.current = refresh;
    refresh();

    return () => {
      failed = true;
      wakeRef.current = undefined;
      observer.disconnect();
      canvas.removeEventListener("contextlost", lost);
      document.removeEventListener("visibilitychange", refresh);
      cancelAnimationFrame(frame);
    };
  }, [
    mount
  ]);

  return ref;
}
