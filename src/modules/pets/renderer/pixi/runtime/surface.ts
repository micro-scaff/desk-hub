/** 将共享 WebGL 上下文的结果提交到各只桌宠的透明画布。 */
interface ISurface {
  gl: WebGLRenderingContext;
  present: () => void;
  clear: () => void;
  release: () => void;
}

const options: WebGLContextAttributes = {
  alpha: true,
  premultipliedAlpha: true,
  antialias: false,
  depth: false,
  stencil: true,
  powerPreference: "low-power"
};

const desktop = {
  sheet: undefined as OffscreenCanvas | undefined,
  users: 0
};

/**
 * 同一桌面窗口共用一份 WebGL 上下文，逐只把成品帧交给各自的透明合成表面。
 * @param canvas 当前角色的展示节点。
 * @param grouped 是否属于桌面的多宠物图层。
 * @returns 上下文、提交当前帧的方法以及视图释放方法。
 */
export default function surface(canvas: HTMLCanvasElement, grouped: boolean): ISurface {
  const output = grouped && typeof OffscreenCanvas !== "undefined" ? canvas.getContext("bitmaprenderer") : null;

  // 桌面角色按原画的 256 单位画幅采样。输出只做合成缩放，无需在每次调节大小时重建帧缓冲。
  const size = Math.round(256 * Math.min(2, Math.max(1, devicePixelRatio || 1)));

  const sheet = output ? desktop.sheet ?? new OffscreenCanvas(size, size) : undefined;

  const target = sheet ?? canvas;

  const gl = target.getContext("webgl2", options) ?? target.getContext("webgl", options);

  if (!gl) {
    throw new Error("WebGL 不可用");
  }

  if (sheet) {
    desktop.sheet = sheet;
    desktop.users++;
  }

  function clear(): void {
    output?.transferFromImageBitmap(null);
  }

  return {
    gl,
    clear,
    present() {
      if (output && sheet) {
        output.transferFromImageBitmap(sheet.transferToImageBitmap());
      }
    },
    release() {
      if (sheet) {
        clear();
        desktop.users--;

        if (desktop.users) {
          return;
        }

        desktop.sheet = undefined;
      }

      // 独立画布预留一次合成时间，开发模式下复用的节点仍能正常工作。
      window.setTimeout(() => {
        if ((sheet || !canvas.isConnected) && !gl.isContextLost()) {
          gl.getExtension("WEBGL_lose_context")?.loseContext();
        }
      }, 50);
    }
  };
}
