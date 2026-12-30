import type IAvatarProps from "@/shared/avatar/IAvatarProps";

import actor from "../motion/actor";
import createRenderer from "../renderer/createRenderer";
import acquire from "./acquire";
import schedule from "./schedule";

interface IView {
  refresh: () => void;
  dispose: () => void;
}

/**
 * 为单个宠物建立 WebGL 会话。上下文丢失后暂停并保留动作，限时恢复资源。
 * @param canvas 当前视图的画布。
 * @param read 读取最新的输入，避免加载期间使用过期草稿。
 * @param loading 暂时展示静态占位图。
 * @param fail 释放后请求宿主降级。
 * @returns 会话刷新和释放函数。
 */
export default function start(canvas: HTMLCanvasElement, read: () => IAvatarProps, loading: () => void, fail: () => void): IView {
  const options: WebGLContextAttributes = {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    powerPreference: "low-power"
  };

  const gl = canvas.getContext("webgl2", options) ?? canvas.getContext("webgl", options);

  if (!gl) {
    throw new Error("WebGL 不可用");
  }

  const assets = acquire(read().kind);

  let disposed = false;

  let ready: IAvatarProps | undefined;

  let renderer: ReturnType<typeof createRenderer> | undefined;

  let loop: ReturnType<typeof schedule> | undefined;

  let character: ReturnType<typeof actor> | undefined;

  let source: Awaited<typeof assets.promise> | undefined;

  let timeout: number | undefined;

  let restoreTimeout: number | undefined;

  const stop = (): void => {
    loop?.dispose();
    loop = undefined;
    renderer?.dispose();
    renderer = undefined;
    ready = undefined;
  };

  function dispose(): void {
    if (disposed) {
      return;
    }

    disposed = true;
    window.clearTimeout(timeout);
    window.clearTimeout(restoreTimeout);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", init);
    stop();
    assets.release();

    // React 开发模式可能紧接着重新挂载同一张画布。
    queueMicrotask(() => {
      if (!canvas.isConnected && !gl?.isContextLost()) {
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
      }
    });
  }

  function fallback(): void {
    if (disposed) {
      return;
    }

    dispose();
    fail();
  }

  function lost(event: Event): void {
    event.preventDefault();
    stop();
    loading();
    window.clearTimeout(restoreTimeout);
    restoreTimeout = window.setTimeout(fallback, 2000);
  }

  function init(): void {
    if (disposed || renderer || !gl || gl.isContextLost()) {
      return;
    }

    // 上下文可能比离线模型先恢复。加载仍遵循自己的超时期限。
    window.clearTimeout(restoreTimeout);

    if (!source) {
      return;
    }

    try {
      character ??= actor(source);
      const current = character;

      const pipeline = createRenderer(gl, source.model, source.texture);

      renderer = pipeline;
      window.clearTimeout(timeout);
      loop = schedule(canvas, read, (input, delta) => {
        if (gl.isContextLost()) {
          return;
        }

        try {
          const colors = current.advance(input, delta);

          pipeline.draw(current.instance, colors, input.facing === "left");

          if (!gl.isContextLost() && (!ready || ready.parameters !== input.parameters || (input.preview && ready.onReady !== input.onReady))) {
            ready = input;
            input.onReady?.();
          }
        } catch {
          if (!gl.isContextLost()) {
            fallback();
          }
        }
      });
    } catch {
      if (!gl.isContextLost()) {
        fallback();
      }
    }
  }

  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", init);
  timeout = window.setTimeout(fallback, 10_000);
  void assets.promise.then(result => {
    source = result;
    init();
  }, fallback);

  return {
    refresh: () => {
      return loop?.refresh();
    },
    dispose
  };
}
