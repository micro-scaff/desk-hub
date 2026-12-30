import type {
  MocModel,
  ModelInstance
} from "mochi2d";

import createBatch from "./createBatch";
import linkProgram from "./linkProgram";

interface IRenderer {
  draw: (instance: ModelInstance, colors: Float32Array, left: boolean) => void;
  dispose: () => void;
}

function upload(gl: WebGLRenderingContext, texture: HTMLImageElement): void {

  // 文件和网格都以左上为原点，保持原始行序。
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  // 随包图集宽高均为二的幂。限制小头像的采样范围，避免跨越相邻部件间的透明边距。
  if ("TEXTURE_MAX_LEVEL" in gl) {
    const context = gl as WebGL2RenderingContext;

    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MAX_LEVEL, 3);
  }

  gl.generateMipmap(gl.TEXTURE_2D);
}

/**
 * 创建单图集的 Live2D 渲染会话，上下文恢复后需重新创建。
 * @param gl 由宿主管理大小及丢失事件的预乘透明上下文。
 * @param model 已验证的猫狗模型。
 * @param texture 已解码的本地图集。
 * @returns 按姿态、分区颜色和朝向绘制的接口及可重复调用的清理方法。
 */
export default function createRenderer(gl: WebGLRenderingContext, model: MocModel, texture: HTMLImageElement): IRenderer {
  const batch = createBatch(model);

  const program = linkProgram(gl);

  let vertices: WebGLBuffer | null = null;

  let indices: WebGLBuffer | null = null;

  let atlas: WebGLTexture | null = null;

  let disposed = false;

  const dispose = (): void => {
    if (disposed) {
      return;
    }

    disposed = true;
    gl.useProgram(null);
    gl.deleteTexture(atlas);
    gl.deleteBuffer(vertices);
    gl.deleteBuffer(indices);
    gl.deleteProgram(program);
  };

  try {
    vertices = gl.createBuffer();
    indices = gl.createBuffer();
    atlas = gl.createTexture();

    if (!vertices || !indices || !atlas) {
      throw new Error("无法创建宠物绘制资源");
    }

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, batch.vertices.byteLength, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, batch.indices, gl.STATIC_DRAW);

    const bind = (name: string, size: number, offset: number): void => {
      const index = gl.getAttribLocation(program, name);

      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, size, gl.FLOAT, false, 32, offset);
    };

    bind("position", 2, 0);
    bind("uv", 2, 8);
    bind("tint", 4, 16);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, atlas);
    upload(gl, texture);
    gl.uniform1i(gl.getUniformLocation(program, "atlas"), 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    if (gl.getError() !== gl.NO_ERROR) {
      throw new Error("宠物图集或网格上传失败");
    }
  } catch (error) {
    dispose();

    throw error;
  }

  let first = true;

  const draw: IRenderer["draw"] = (instance, colors, left) => {
    if (disposed) {
      return;
    }

    batch.update(instance, colors, left);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.vertices);
    gl.drawElements(gl.TRIANGLES, batch.indices.length, gl.UNSIGNED_SHORT, 0);

    // 首帧验证实际提交，后续避免每帧与显卡同步。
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
