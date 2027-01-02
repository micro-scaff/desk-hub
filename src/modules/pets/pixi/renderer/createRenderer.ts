/** 复用图形设备，按当前姿态绘制宠物网格并管理本视图资源。 */
import {
  Container
} from "pixi.js";

// 使用 Pixi 提供的静态同步函数，遵循应用对动态代码执行的限制。
import "pixi.js/unsafe-eval";

import device from "./device";
import createMesh from "./createMesh";

interface IRenderer {
  draw: (size: number, reordered: boolean) => void;
  dispose: () => void;
}

/**
 * 在宿主提供的透明窗口上初始化独立的 Pixi 网格。
 * @param gl 宿主已探测且负责恢复的 WebGL 上下文。
 * @param texture 供同一物种的视图共享的本地图集。
 * @param vertices 由动作控制器原位更新的顶点。
 * @param indices 各部件按绘制顺序合并的索引。
 * @returns 绘制当前姿态和释放本视图资源的接口。
 */
export default async function createRenderer(
    gl: WebGLRenderingContext,
    texture: HTMLImageElement,
    vertices: Float32Array<ArrayBuffer>,
    indices: Uint16Array<ArrayBuffer>
): Promise<IRenderer> {

  // 确认程序可分配后再让 Pixi 编译，避免分配失败时遗留未附加的着色器。
  const probe = gl.createProgram();

  if (!probe) {
    throw new Error("无法创建宠物着色程序");
  }

  gl.deleteProgram(probe);

  const stage = new Container();

  const {
    mesh, shader
  } = createMesh(texture, vertices, indices);

  const buffer = mesh.geometry.getBuffer("aPosition");

  stage.addChild(mesh);
  const {
    shared, release
  } = device(gl);

  const {
    renderer
  } = shared;

  let disposed = false;

  const dispose = (): void => {
    if (disposed) {
      return;
    }

    disposed = true;
    const {
      geometry
    } = mesh;

    // 先解除本视图的图集绑定，保留其他视图共享的着色器源码。
    shader.destroy();
    stage.destroy({
      children: true,
      texture: true,
      textureSource: true
    });
    geometry.destroy(true);

    release();
  };

  try {
    await shared.ready;
    const {
      program
    } = renderer.shader._getProgramData(shader.glProgram);

    shared.programs.add(program);
    renderer.texture.bind(mesh.texture, 0);

    // 限制小头像的采样范围，防止相邻部件在高层级纹理中混色。
    if ("TEXTURE_MAX_LEVEL" in gl) {
      const context = gl as WebGL2RenderingContext;

      context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MAX_LEVEL, 3);
    }

    if (!gl.getProgramParameter(program, gl.LINK_STATUS) || gl.getError() !== gl.NO_ERROR) {
      throw new Error("宠物图集或着色程序初始化失败");
    }
  } catch (error) {
    dispose();

    throw error;
  }

  let first = true;

  /**
   * 每帧提交顶点，只有发生图层换序时才同步三角形索引。
   * @param size 目标画布的边长，单位为像素。
   * @param reordered 是否需要上传新的索引顺序。
   * @returns {void} 无返回值。
   */
  const draw = (size: number, reordered: boolean): void => {
    if (disposed) {
      return;
    }

    if (renderer.width !== size || renderer.height !== size) {
      renderer.resize(size, size);
    }

    buffer.update();

    if (reordered) {
      mesh.geometry.indexBuffer.update();
    }

    renderer.render(stage);

    if (first && gl.getError() !== gl.NO_ERROR && !gl.isContextLost()) {
      throw new Error("宠物首帧绘制失败");
    }

    first = false;
  };

  return {
    draw,
    dispose
  };
}
