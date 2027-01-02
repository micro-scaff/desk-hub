/** 跟踪 Pixi 渲染设备的共享与资源释放。 */
import {
  WebGLRenderer
} from "pixi.js";
import "pixi.js/unsafe-eval";

interface IDevice {
  users: number;
  renderer: WebGLRenderer;
  ready: Promise<void>;
  programs: Set<WebGLProgram>;
}

interface ILease {
  shared: IDevice;
  release: () => void;
}

const devices = new WeakMap<WebGLRenderingContext, IDevice>();

/**
 * 每个 WebGL 上下文只初始化一次 Pixi，保留程序直到最后一个角色离开。
 * @param gl 当前窗口的渲染上下文。
 * @returns 共用的渲染器及本次引用的回收入口。
 */
export default function device(gl: WebGLRenderingContext): ILease {
  let current = devices.get(gl);

  if (!current) {
    const renderer = new WebGLRenderer();

    const {
      canvas
    } = gl;

    const ready = renderer.init({
      canvas,

      // Pixi 的类型只标注 WebGL 2，运行时按实际上下文识别版本。
      context: gl as WebGL2RenderingContext,
      width: canvas.width,
      height: canvas.height,
      resolution: 1,
      backgroundAlpha: 0,
      skipExtensionImports: true,
      gcActive: false
    }).then(() => {
      renderer.scheduler.destroy();
    });

    current = {
      renderer,
      ready,
      users: 0,
      programs: new Set()
    };
    devices.set(gl, current);
  }

  const shared = current;

  shared.users++;

  return {
    shared,
    release() {
      shared.users--;

      if (shared.users) {
        return;
      }

      devices.delete(gl);

      for (const program of shared.programs) {
        gl.deleteProgram(program);
      }

      const {
        renderer
      } = shared;

      if (renderer.context) {
        renderer.context.extensions.loseContext = undefined;
      }

      renderer.destroy();
    }
  };
}
