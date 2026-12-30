import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

import actor from "../../animation/actor";
import type createRenderer from "../renderer/createRenderer";
import createRig from "../../model/rig/createRig";
import acquire from "./acquire";
import surface from "./surface";
import schedule from "./schedule";

interface IView {
  refresh: () => void;
  dispose: () => void;
}

/**
 * 按视图管理 Pixi 会话。上下文恢复时只重建显卡资源，沿用原有动作时钟与骨骼。
 * @param canvas 当前视图的透明画布。
 * @param read 获取本帧输入及最新外观草稿。
 * @param loading 通知宿主等待上下文恢复。
 * @param fail 清理当前会话后请求宿主降级。
 * @param grouped 是否共享桌面渲染器。
 * @returns 当前会话的刷新和释放方法。
 */
export default function start(canvas: HTMLCanvasElement, read: () => IAvatarProps, loading: () => void, fail: () => void, grouped = false): IView {
  const {
    gl, present, clear, release
  } = surface(canvas, grouped);

  const {
    kind
  } = read();

  const assets = acquire(kind);

  const character = actor();

  const source = Promise.all([
    assets.promise,
    import("../renderer/createRenderer")
  ]);

  let characterRig: ReturnType<typeof createRig> | undefined;

  let disposed = false;

  let revision = 0;

  let pending = Promise.resolve();

  let renderer: Awaited<ReturnType<typeof createRenderer>> | undefined;

  let loop: ReturnType<typeof schedule> | undefined;

  let timeout: number | undefined;

  let restoreTimeout: number | undefined;

  function stop(): void {
    revision++;
    loop?.dispose();
    loop = undefined;
    renderer?.dispose();
    renderer = undefined;
  }

  function dispose(): void {
    if (disposed) {
      return;
    }

    disposed = true;
    window.clearTimeout(timeout);
    window.clearTimeout(restoreTimeout);
    gl.canvas.removeEventListener("webglcontextlost", lost);
    gl.canvas.removeEventListener("webglcontextrestored", init);
    stop();
    assets.release();

    release();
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
    clear();
    stop();
    loading();
    window.clearTimeout(restoreTimeout);
    restoreTimeout = window.setTimeout(fallback, 2000);
  }

  async function mount(version: number): Promise<void> {
    const [
      files,
      {
        default: create
      }
    ] = await source;

    if (version !== revision || gl.isContextLost()) {
      return;
    }

    characterRig ??= createRig(kind, files.atlas);
    const rig = characterRig;

    const pipeline = await create(gl, files.texture, rig.vertices, rig.indices);

    if (version !== revision || gl.isContextLost()) {
      pipeline.dispose();

      return;
    }

    renderer = pipeline;
    window.clearTimeout(timeout);
    timeout = undefined;
    let ready: IAvatarProps | undefined;

    loop = schedule(canvas, read, (input, delta, size) => {
      if (gl.isContextLost()) {
        return false;
      }

      try {
        rig.update(character.advance(input, delta), input.parameters, input.facing === "left");

        pipeline.draw(gl.canvas === canvas ? size : gl.canvas.width);

        if (!gl.isContextLost()) {
          present();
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
  }

  function init(): void {

    // 恢复事件不重置正在进行的图集加载期限，两个超时互相独立。
    window.clearTimeout(restoreTimeout);
    timeout ??= window.setTimeout(fallback, 10_000);
    const version = ++revision;

    // 同一画布的初始化串行执行，过期会话销毁后再让新会话绑定。
    pending = pending.then(() => {
      return mount(version);
    }).catch(() => {
      if (version === revision && !gl.isContextLost()) {
        fallback();
      }
    });
  }

  gl.canvas.addEventListener("webglcontextlost", lost);
  gl.canvas.addEventListener("webglcontextrestored", init);
  init();

  return {
    refresh: () => {
      return loop?.refresh();
    },
    dispose
  };
}
