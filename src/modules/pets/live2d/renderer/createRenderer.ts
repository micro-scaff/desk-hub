import type {
  CubismUserModel
} from "@framework/model/cubismusermodel";

import createCubismRenderer from "./createCubismRenderer";
import createLegacyRenderer from "./createLegacyRenderer";
import type IRenderer from "./IRenderer";

function supportsCubismRenderer(gl: WebGLRenderingContext): gl is WebGL2RenderingContext {
  return "TEXTURE_MAX_LEVEL" in gl;
}

// 图集上传改编自 Cubism Web 5-r.6 Demo 的 lapptexturemanager.ts。
// Copyright(c) Live2D Inc. All rights reserved.
// https://www.live2d.com/eula/live2d-open-software-license-agreement_en.html
function upload(gl: WebGLRenderingContext, atlas: WebGLTexture, texture: HTMLImageElement): void {
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, atlas);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texture);

  // 随包图集宽高均为二的幂。限制小头像的采样范围，避免跨越相邻部件间的透明边距。
  if (supportsCubismRenderer(gl)) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 3);
  }

  gl.generateMipmap(gl.TEXTURE_2D);
}

/**
 * 为单只宠物上传图集并选择绘制路径，上下文恢复后需重新创建。
 * @param gl 宿主管理的预乘透明上下文。
 * @param instance 当前画布独占的 Cubism 角色。
 * @param texture 已解码的本地图集。
 * @returns 可检查首帧就绪并重复清理的会话。
 */
export default function createRenderer(gl: WebGLRenderingContext, instance: CubismUserModel, texture: HTMLImageElement): IRenderer {
  const atlas = gl.createTexture();

  if (!atlas) {
    throw new Error("无法创建宠物纹理");
  }

  let renderer: IRenderer;

  let disposed = false;

  const dispose = (): void => {
    if (disposed) {
      return;
    }

    disposed = true;
    renderer?.dispose();
    gl.deleteTexture(atlas);
  };

  try {
    gl.clearColor(0, 0, 0, 0);
    upload(gl, atlas, texture);
    renderer = supportsCubismRenderer(gl)
      ? createCubismRenderer(gl, instance, atlas)
      : createLegacyRenderer(gl, instance.getModel());

    if (gl.getError() !== gl.NO_ERROR) {
      throw new Error("宠物图集或网格上传失败");
    }
  } catch (error) {
    dispose();

    throw error;
  }

  let first = true;

  return {
    draw: (colors, left) => {
      if (disposed || !renderer.draw(colors, left)) {
        return false;
      }

      // 首帧验证实际提交，后续避免每帧与显卡同步。
      if (first && gl.getError() !== gl.NO_ERROR && !gl.isContextLost()) {
        throw new Error("宠物首帧绘制失败");
      }

      first = false;

      return true;
    },
    dispose
  };
}
