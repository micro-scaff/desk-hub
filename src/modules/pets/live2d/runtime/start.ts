import type IAvatarProps from "@/shared/avatar/IAvatarProps";

import loadCore from "../framework/loadCore";
import type open from "../framework/open";
import type IRenderer from "../renderer/IRenderer";
import acquire from "./acquire";
import schedule from "./schedule";

interface IView {
  refresh: () => void;
  dispose: () => void;
}

const loadLimit = 10_000;

/**
 * 为单个宠物建立 WebGL 会话。上下文丢失后暂停并保留动作，限时恢复资源。
 * @param canvas 当前视图的画布。
 * @param read 读取最新的输入，避免加载期间使用过期草稿。
 * @param loading 通知宿主正在等待上下文恢复。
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

  const deadline = performance.now() + loadLimit;

  let disposed = false;

  let ready: IAvatarProps | undefined;

  let renderer: IRenderer | undefined;

  let loop: ReturnType<typeof schedule> | undefined;

  let character: ReturnType<typeof open> | undefined;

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
    character?.dispose();
    character = undefined;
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
    const shaderDeadline = restoreTimeout === undefined ? deadline : performance.now() + loadLimit;

    window.clearTimeout(restoreTimeout);
    restoreTimeout = undefined;

    if (!character) {
      return;
    }

    try {
      const current = character;

      const pipeline = current.bind(gl);

      renderer = pipeline;
      window.clearTimeout(timeout);
      loop = schedule(canvas, read, (input, delta) => {
        if (gl.isContextLost()) {
          return false;
        }

        try {
          const colors = current.advance(input, delta);

          if (!pipeline.draw(colors, input.facing === "left")) {

            // 隐藏时暂停调度，回来后先尝试绘制，避免误判后台已完成的加载。
            if (performance.now() >= shaderDeadline) {
              fallback();
            }

            return false;
          }

          if (!gl.isContextLost() && (!ready || ready.parameters !== input.parameters || (input.preview && ready.onReady !== input.onReady))) {
            ready = input;
            input.onReady?.();
          }

          return true;
        } catch {
          if (!gl.isContextLost()) {
            fallback();
          }

          return false;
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
  timeout = window.setTimeout(fallback, loadLimit);
  void Promise.all([
    assets.promise,
    loadCore().then(() => {
      return import("../framework/open");
    })
  ]).then(([
    source,
    {
      default: create
    }
  ]) => {
    if (disposed) {
      return;
    }

    character = create(source);
    init();
  }).catch(fallback);

  return {
    refresh: () => {
      return loop?.refresh();
    },
    dispose
  };
}
