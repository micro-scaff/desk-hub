import type {
  CubismModel
} from "@framework/model/cubismmodel";

import createBatch from "./createBatch";
import linkProgram from "./linkProgram";
import type IRenderer from "./IRenderer";

/**
 * 为仅支持 WebGL 1 的设备提供单图集兼容绘制，模型和动作仍由 Cubism 计算。
 * @param gl 透明画布的 WebGL 1 上下文，纹理单元零已绑定图集。
 * @param model 当前宠物的官方模型。
 * @returns 批量绘制与程序、缓冲区清理方法。
 */
export default function createLegacyRenderer(gl: WebGLRenderingContext, model: CubismModel): IRenderer {
  const batch = createBatch(model);

  const program = linkProgram(gl);

  let vertices: WebGLBuffer | null = null;

  let indices: WebGLBuffer | null = null;

  const dispose = (): void => {
    gl.useProgram(null);
    gl.deleteBuffer(vertices);
    gl.deleteBuffer(indices);
    gl.deleteProgram(program);
  };

  try {
    vertices = gl.createBuffer();
    indices = gl.createBuffer();

    if (!vertices || !indices) {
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
    gl.uniform1i(gl.getUniformLocation(program, "atlas"), 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  } catch (error) {
    dispose();

    throw error;
  }

  return {
    draw: (colors, left) => {
      batch.update(colors, left);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.vertices);
      gl.drawElements(gl.TRIANGLES, batch.indices.length, gl.UNSIGNED_SHORT, 0);

      return true;
    },
    dispose
  };
}
