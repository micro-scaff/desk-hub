import {
  CubismFramework
} from "@framework/live2dcubismframework";

import actor from "../motion/actor";
import createRenderer from "../renderer/createRenderer";
import type IRenderer from "../renderer/IRenderer";
import type readBundle from "../runtime/readBundle";

const framework = {
  users: 0
};

interface ISession {
  advance: ReturnType<typeof actor>["advance"];
  bind: (gl: WebGLRenderingContext) => IRenderer;
  dispose: () => void;
}

function release(): void {
  if (--framework.users !== 0) {
    return;
  }

  CubismFramework.dispose();
  CubismFramework.cleanUp();
}

/**
 * 按 Demo 的 LAppDelegate 生命周期启动框架，每个窗口仅在最后一只宠物卸载时释放。
 * @param source 同物种共用的离线文件和已解码图集。
 * @returns 独立模型、绑定图形上下文及归还模型的方法。
 */
export default function open(source: ReturnType<typeof readBundle> & { texture: HTMLImageElement }): ISession {
  if (framework.users === 0) {
    CubismFramework.startUp();
    CubismFramework.initialize();
  }

  framework.users++;

  try {
    const character = actor(source);

    let disposed = false;

    return {
      advance: character.advance,
      bind: gl => {
        return createRenderer(gl, character.instance, source.texture);
      },
      dispose: () => {
        if (disposed) {
          return;
        }

        disposed = true;
        character.dispose();
        release();
      }
    };
  } catch (error) {
    release();

    throw error;
  }
}
