// 投影和绘制改编自 Cubism Web 5-r.6 Demo 的 lapplive2dmanager.ts 和 lappmodel.ts。
// Copyright(c) Live2D Inc. All rights reserved.
// https://www.live2d.com/eula/live2d-open-software-license-agreement_en.html
import {
  CubismMatrix44
} from "@framework/math/cubismmatrix44";
import type {
  CubismUserModel
} from "@framework/model/cubismusermodel";
import {
  CubismWebGLOffscreenManager
} from "@framework/rendering/cubismoffscreenmanager";
import {
  CubismShaderManager_WebGL as ShaderManager
} from "@framework/rendering/cubismshader_webgl";

import type IRenderer from "./IRenderer";

function project(instance: CubismUserModel, width: number, height: number, left: boolean): CubismMatrix44 {
  const projection = new CubismMatrix44();

  const model = instance.getModel();

  const matrix = instance.getModelMatrix();

  const direction = left ? -1 : 1;

  if (model.getCanvasHeight() / model.getCanvasWidth() < height / width) {
    matrix.setWidth(2);
    projection.scale(direction, width / height);
  } else {
    matrix.setHeight(2);
    projection.scale(direction * height / width, 1);
  }

  projection.multiplyByMatrix(matrix);

  return projection;
}

/**
 * 将 Demo 的 WebGL 2 绘制流程绑定到宿主提供的透明画布，每个上下文独立加载着色器。
 * @param gl WebGL 2 上下文。
 * @param instance 当前宠物的模型与布局。
 * @param atlas 已上传的预乘透明图集。
 * @returns 等待着色器就绪的绘制方法和当前上下文的清理方法。
 */
export default function createCubismRenderer(gl: WebGL2RenderingContext, instance: CubismUserModel, atlas: WebGLTexture): IRenderer {
  const shaderPath = new URL("cubism/Framework/Shaders/WebGL/", document.baseURI).href;

  const shaders = ShaderManager.getInstance();

  const offscreen = CubismWebGLOffscreenManager.getInstance();

  const framebuffer = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer;

  const model = instance.getModel();

  const palette = model.getOverrideMultiplyAndScreenColor();

  const dispose = (): void => {
    instance.deleteRenderer();
    shaders.removeContext(gl);
    offscreen.removeContext(gl);
  };

  try {
    instance.createRenderer(gl.drawingBufferWidth, gl.drawingBufferHeight);
    const renderer = instance.getRenderer();

    renderer.startUp(gl);
    renderer.bindTexture(0, atlas);
    renderer.setIsPremultipliedAlpha(true);
    renderer.loadShaders(shaderPath);
    palette.setMultiplyColorEnabled(true);
  } catch (error) {
    dispose();

    throw error;
  }

  const shader = shaders.getShader(gl);

  const renderer = instance.getRenderer();

  const viewport = [
    0,
    0,
    0,
    0
  ];

  let facing: boolean | undefined;

  let previous: Float32Array | undefined;

  return {
    draw: (colors, left) => {
      if (shader._isShaderLoading) {
        return false;
      }

      if (!shader._isShaderLoaded) {
        throw new Error("宠物着色器加载失败");
      }

      if (previous !== colors) {
        for (let i = 0; i < model.getDrawableCount(); i++) {
          const offset = i * 4;

          palette.setDrawableMultiplyColorByRGBA(i, colors[offset], colors[offset + 1], colors[offset + 2], colors[offset + 3]);
        }

        previous = colors;
      }

      const width = gl.drawingBufferWidth;

      const height = gl.drawingBufferHeight;

      if (facing !== left || viewport[2] !== width || viewport[3] !== height) {
        viewport[2] = width;
        viewport[3] = height;
        facing = left;
        renderer.setMvpMatrix(project(instance, width, height, left));
      }

      offscreen.beginFrameProcess(gl);

      try {
        renderer.setRenderState(framebuffer, viewport);
        gl.clear(gl.COLOR_BUFFER_BIT);
        renderer.drawModel(shaderPath);
      } finally {
        offscreen.endFrameProcess(gl);
        offscreen.releaseStaleRenderTextures(gl);
      }

      return true;
    },
    dispose
  };
}
