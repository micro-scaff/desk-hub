import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  RefObject
} from "react";

import type IAvatarProps from "@/shared/avatar/IAvatarProps";
import poseFrame from "@/shared/avatar/poseFrame";

interface ICanvasSession {
  paint: (props: IAvatarProps, motion: ReturnType<typeof poseFrame>, size: number) => void;
}

type TMount = (canvas: HTMLCanvasElement) => ICanvasSession;

/**
 * 管理卡通画布的尺寸、时钟和可见性。暂停时仅响应显式更新。
 * @param props 当前实例的显示和动作输入。
 * @param mount 初始化卡通绘制会话的方法。
 * @returns 供渲染组件挂载的画布引用。
 */
export default function useAvatarCanvas(props: IAvatarProps, mount: TMount): RefObject<HTMLCanvasElement | null> {
  const ref = useRef<HTMLCanvasElement>(null);

  const latestRef = useRef(props);

  const wakeRef = useRef<() => void>(undefined);

  useLayoutEffect(() => {
    const last = latestRef.current;

    latestRef.current = props;

    // 快速切回同一套参数时，新草稿仍需收到两种尺寸的就绪通知。
    if ((props.preview && last.onReady !== props.onReady) || last.parameters !== props.parameters || last.kind !== props.kind || last.stage !== props.stage
      || last.preview !== props.preview || last.facing !== props.facing || last.paused !== props.paused || last.reduced !== props.reduced
      || last.pose !== props.pose || last.petting !== props.petting || last.gait !== props.gait) {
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

    let elapsed = 0;

    let failed = false;

    let size = 0;

    let ready: IAvatarProps | undefined;

    let slowFrames = 0;

    let state: ReturnType<typeof poseFrame> | undefined;

    let session: ICanvasSession;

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

      const delay = slowFrames > 10 ? 75 : (input.pose === "idle" ? 60 : 33);

      if (!still && now - previous < delay && previous) {
        frame = requestAnimationFrame(draw);

        return;
      }

      const delta = previous && !still ? Math.min(0.1, (now - previous) / 1000) : 0;

      previous = now;
      elapsed += delta;

      try {
        const before = performance.now();

        // 悬停保留路线相位，减少动态时则直接取当前动作的首帧。
        const phase = input.reduced ? 0 : input.gait?.phase();

        state = poseFrame(input.pose, input.reduced ? 0 : elapsed, still ? undefined : state, delta || 0.04, phase, input.petting, input.gait?.period);
        session.paint(input, state, size);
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
